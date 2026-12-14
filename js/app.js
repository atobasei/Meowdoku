// Meowdoku lab: chapters, playground and settings.

var boardSvg = document.getElementById("board");

function byId(id) {
  return document.getElementById(id);
}

// ---------------------------------------------------------------- settings

var settings = { palette: "pastel", custom: PALETTES.pastel.colors.slice(), coat: "mixed", colours: [] };

function loadSettings() {
  var saved = null;
  try {
    saved = JSON.parse(localStorage.getItem("meowdoku-settings"));
  } catch (error) {
    saved = null;
  }
  if (saved) {
    if (saved.palette && (PALETTES[saved.palette] || saved.palette === "custom")) {
      settings.palette = saved.palette;
    }
    if (saved.custom && saved.custom.length >= 14) {
      settings.custom = saved.custom;
    }
    if (saved.coat && (CAT_COATS[saved.coat] || saved.coat === "mixed")) {
      settings.coat = saved.coat;
    }
  }
  updateColours();
  return saved !== null;
}

function saveSettings() {
  try {
    localStorage.setItem("meowdoku-settings", JSON.stringify({ palette: settings.palette, custom: settings.custom, coat: settings.coat }));
  } catch (error) {
    // storage can be unavailable; the choice still applies for this visit
  }
}

function updateColours() {
  if (settings.palette === "custom") {
    settings.colours = settings.custom;
  } else {
    settings.colours = PALETTES[settings.palette].colors;
  }
}

function openSetup() {
  renderSetup();
  byId("setup").classList.remove("hide");
  byId("closeSetup").focus();
}

function closeSetup() {
  byId("setup").classList.add("hide");
  saveSettings();
  render();
  refreshBrushes();
}

function renderSetup() {
  var paletteParts = [];
  var keys = Object.keys(PALETTES);
  keys.push("custom");
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    var colours;
    var name;
    if (key === "custom") {
      colours = settings.custom;
      name = "Custom";
    } else {
      colours = PALETTES[key].colors;
      name = PALETTES[key].name;
    }
    var chips = "";
    for (var c = 0; c < 6; c++) {
      chips += '<i style="background:' + colours[c] + '"></i>';
    }
    var cls = "choice";
    if (settings.palette === key) {
      cls += " on";
    }
    paletteParts.push('<button class="' + cls + '" data-palette="' + key + '"><span>' + name + '</span><span class="chips">' + chips + "</span></button>");
  }
  byId("paletteChoices").innerHTML = paletteParts.join("");

  var coatParts = [];
  var coats = COAT_ORDER.slice();
  coats.unshift("mixed");
  for (var j = 0; j < coats.length; j++) {
    var coat = coats[j];
    var label;
    var art;
    if (coat === "mixed") {
      label = "Mixed, one coat per colour";
      art = '<svg class="wide" viewBox="0 0 26 8"><g transform="scale(.5)">' + catSpriteMarkup("orange") + '</g><g transform="translate(9 0) scale(.5)">' + catSpriteMarkup("grey") + '</g><g transform="translate(18 0) scale(.5)">' + catSpriteMarkup("calico") + "</g></svg>";
    } else {
      label = CAT_COATS[coat].name;
      art = '<svg viewBox="0 0 16 15">' + catSpriteMarkup(coat) + "</svg>";
    }
    var coatCls = "choice";
    if (settings.coat === coat) {
      coatCls += " on";
    }
    coatParts.push('<button class="' + coatCls + '" data-coat="' + coat + '">' + art + "<span>" + label + "</span></button>");
  }
  byId("coatChoices").innerHTML = coatParts.join("");

  var customBox = byId("customColours");
  if (settings.palette === "custom") {
    customBox.classList.remove("hide");
    var inputs = "";
    for (var k = 0; k < 10; k++) {
      inputs += '<input type="color" id="custom' + k + '" data-index="' + k + '" value="' + settings.custom[k] + '" aria-label="Colour ' + (k + 1) + '">';
    }
    customBox.innerHTML = inputs;
    var colourInputs = customBox.querySelectorAll("input");
    for (var n = 0; n < colourInputs.length; n++) {
      colourInputs[n].addEventListener("input", onCustomColour);
    }
  } else {
    customBox.classList.add("hide");
  }

  var paletteButtons = byId("paletteChoices").querySelectorAll("button");
  for (var p = 0; p < paletteButtons.length; p++) {
    paletteButtons[p].addEventListener("click", onPickPalette);
  }
  var coatButtons = byId("coatChoices").querySelectorAll("button");
  for (var q = 0; q < coatButtons.length; q++) {
    coatButtons[q].addEventListener("click", onPickCoat);
  }

  drawBoard(byId("setupPreview"), {
    grid: EXAMPLE_BOARDS.noSingles5.grid,
    cats: [[0, 0], [1, 2], [3, 3], [4, 1]]
  }, settings);
}

function onPickPalette(event) {
  settings.palette = event.currentTarget.dataset.palette;
  updateColours();
  renderSetup();
  render();
}

function onPickCoat(event) {
  settings.coat = event.currentTarget.dataset.coat;
  renderSetup();
  render();
}

function onCustomColour(event) {
  var index = Number(event.target.dataset.index);
  settings.custom[index] = event.target.value;
  updateColours();
  drawBoard(byId("setupPreview"), {
    grid: EXAMPLE_BOARDS.noSingles5.grid,
    cats: [[0, 0], [1, 2], [3, 3], [4, 1]]
  }, settings);
  render();
}

// ---------------------------------------------------------------- shared board view

var view = emptyView([[0]]);

function emptyView(grid) {
  return { grid: grid, cats: [], ghosts: [], marks: [], hiRows: [], hiCols: [], rings: [], dashed: [] };
}

function render() {
  drawBoard(boardSvg, view, settings);
}

function setText(id, text) {
  byId(id).textContent = text;
}

function setStatus(items) {
  var parts = [];
  for (var i = 0; i < items.length; i++) {
    parts.push('<div class="stat"><strong>' + items[i][0] + "</strong><span>" + items[i][1] + "</span></div>");
  }
  byId("status").innerHTML = parts.join("");
}

// buttons: [{text, primary, selected, onClick}]
function setSteps(buttons) {
  var box = byId("steps");
  box.innerHTML = "";
  for (var i = 0; i < buttons.length; i++) {
    var button = document.createElement("button");
    button.textContent = buttons[i].text;
    if (buttons[i].primary) {
      button.classList.add("go");
    }
    if (buttons[i].selected) {
      button.classList.add("on");
    }
    button.addEventListener("click", buttons[i].onClick);
    box.appendChild(button);
  }
}

// a row of buttons where exactly one is selected
function setChoiceSteps(options) {
  var buttons = [];
  for (var i = 0; i < options.length; i++) {
    buttons.push({ text: options[i].text, selected: i === 0, onClick: makeChoiceHandler(options[i].onClick) });
  }
  setSteps(buttons);
}

function makeChoiceHandler(action) {
  return function (event) {
    var all = byId("steps").querySelectorAll("button");
    for (var i = 0; i < all.length; i++) {
      all[i].classList.remove("on");
    }
    event.currentTarget.classList.add("on");
    action();
  };
}

var solutionList = [];
var solutionIndex = 0;

function setSolutionNav(solutions, capped) {
  solutionList = solutions;
  solutionIndex = 0;
  var nav = byId("solutionNav");
  if (solutions.length < 2) {
    nav.innerHTML = "";
    return;
  }
  nav.innerHTML = '<button id="previousSolution">Previous solution</button><button id="nextSolution">Next solution</button><span id="solutionCount" style="font-weight:700"></span>';
  byId("previousSolution").addEventListener("click", function () {
    solutionIndex = (solutionIndex - 1 + solutionList.length) % solutionList.length;
    showSolution(capped);
  });
  byId("nextSolution").addEventListener("click", function () {
    solutionIndex = (solutionIndex + 1) % solutionList.length;
    showSolution(capped);
  });
  showSolution(capped);
}

function showSolution(capped) {
  var solution = solutionList[solutionIndex];
  view.cats = [];
  for (var i = 0; i < solution.length; i++) {
    view.cats.push([solution[i][0], solution[i][1]]);
  }
  var shown = solutionList.length + " solutions";
  if (capped || solutionList.length >= 300) {
    shown = "the first " + solutionList.length + " solutions";
  }
  setText("solutionCount", (solutionIndex + 1) + " of " + shown);
  render();
}

function solutionLabel(result) {
  if (result.capped) {
    return ["more than " + MAX_SOLUTIONS_COUNTED.toLocaleString("en-US"), "solutions (counting stops there)"];
  }
  if (result.count === 1) {
    return [1, "solution"];
  }
  return [result.count.toLocaleString("en-US"), "solutions"];
}

function copyCells(cells) {
  var out = [];
  for (var i = 0; i < cells.length; i++) {
    out.push([cells[i][0], cells[i][1]]);
  }
  return out;
}

// ---------------------------------------------------------------- chapters

var animationTimer = null;

function stopAnimation() {
  if (animationTimer !== null) {
    clearInterval(animationTimer);
    animationTimer = null;
  }
}

function resetChapter(grid) {
  stopAnimation();
  view = emptyView(copyGrid(grid));
  byId("solutionNav").innerHTML = "";
  setText("note", "");
  byId("play").classList.add("hide");
  setSteps([]);
}

function chapterRules() {
  var found = findUniqueBoard(5, 5, 11, 800);
  var grid = found.grid;
  if (!grid) {
    grid = randomBoard(5, 5, 3);
  }
  resetChapter(grid);
  var result = solveBoard(grid, 5, 3);
  var solution = result.solutions[0];
  setText("title", "Exactly one solution, so every row gets a cat");
  byId("caption").innerHTML = "A 5×5 board has 5 colours and 5 cats. Five cats, five rows, and no row can hold two, so <b>every row holds exactly one cat</b>, and so does every column. That is why a row with a single open square is an instant cat.";
  setStatus([[5, "cats"], [5, "rows"], solutionLabel(result)]);
  var revealed = 0;
  setSteps([
    {
      text: "Reveal a cat", primary: true, onClick: function () {
        if (revealed < solution.length) {
          view.cats.push(solution[revealed]);
          view.hiRows = [solution[revealed][0]];
          view.hiCols = [solution[revealed][1]];
          revealed++;
          render();
        }
      }
    },
    {
      text: "Reset", onClick: function () {
        revealed = 0;
        view.cats = [];
        view.hiRows = [];
        view.hiCols = [];
        render();
      }
    }
  ]);
  render();
}

function chapterPigeonhole() {
  resetChapter([[0]]);
  setText("title", "Fewer rows than cats means zero solutions");
  byId("caption").innerHTML = "Give n cats only n−k rows. Seat one cat per row and you run out of rows with <b>k cats still standing</b>. Rotate the board and the same holds for columns, so an n×(n+1) board fails too. The grey rows do not exist; the faded cats have nowhere to go.";
  byId("steps").innerHTML = '<div style="width:100%;display:grid;gap:6px"><div class="slider"><label for="pigeonCats">Cats</label><input type="range" id="pigeonCats" min="2" max="9" value="5"><output id="pigeonCatsOut">5</output></div><div class="slider"><label for="pigeonMissing">Missing rows</label><input type="range" id="pigeonMissing" min="1" max="3" value="1"><output id="pigeonMissingOut">1</output></div></div>';

  function update() {
    var cats = Number(byId("pigeonCats").value);
    var missing = Number(byId("pigeonMissing").value);
    if (missing >= cats) {
      missing = cats - 1;
      byId("pigeonMissing").value = missing;
    }
    setText("pigeonCatsOut", cats);
    setText("pigeonMissingOut", missing);
    var rows = cats - missing;
    var grid = [];
    for (var r = 0; r < cats; r++) {
      var line = [];
      for (var c = 0; c < cats; c++) {
        if (r < rows) {
          line.push(c);
        } else {
          line.push(-1);
        }
      }
      grid.push(line);
    }
    view = emptyView(grid);
    // odd columns first, then even: cats in neighbouring rows never touch
    var order = [];
    for (var odd = 1; odd < cats; odd += 2) {
      order.push(odd);
    }
    for (var even = 0; even < cats; even += 2) {
      order.push(even);
    }
    for (var row = 0; row < cats; row++) {
      if (row < rows) {
        view.cats.push([row, order[row]]);
      } else {
        view.ghosts.push([row, order[row]]);
        view.hiRows.push(row);
      }
    }
    render();
    setStatus([[cats, "cats"], [rows, "rows"], [0, "solutions"]]);
    var plural = " cat is";
    if (missing > 1) {
      plural = " cats are";
    }
    setText("note", rows + " rows can seat at most " + rows + " cats. " + missing + plural + " left with no legal row, so the board has no solution, whatever the colours.");
  }

  byId("pigeonCats").addEventListener("input", update);
  byId("pigeonMissing").addEventListener("input", update);
  update();
}

function chapterExtraRow() {
  var grid = EXAMPLE_BOARDS.wander.grid;
  resetChapter(grid);
  var result = solveBoard(grid, 4, 10);
  setText("title", "An extra row lets one cat wander");
  byId("caption").innerHTML = "4 cats on a 5×5 board. Three cats are pinned, but <b>one colour's cat can sit in either of two rows</b>. A player who reaches this point has to guess, which breaks the spirit of the game.";
  setStatus([[4, "cats"], [5, "rows"], solutionLabel(result)]);
  setSolutionNav(result.solutions, result.capped);
}

function chapterUniqueAnyway() {
  var board = EXAMPLE_BOARDS.base4;
  resetChapter(board.grid);
  setText("title", "3 cats, 4 rows, still one solution");
  byId("caption").innerHTML = "The two single-square colours force their cats. Those cats block their rows, columns and neighbours, and the big colour is left with <b>exactly one legal square</b>: the top-left corner. One row and one column stay empty forever.";
  setStatus([[3, "cats"], [4, "rows"], solutionLabel(solveBoard(board.grid, 3, 5))]);
  var stage = 0;

  function show() {
    view.marks = [];
    view.cats = [];
    if (stage >= 1) {
      view.cats.push([1, 2]);
    }
    if (stage >= 2) {
      view.cats.push([3, 1]);
    }
    if (stage === 3) {
      for (var r = 0; r < 4; r++) {
        for (var c = 0; c < 4; c++) {
          if (board.grid[r][c] !== 0) {
            continue;
          }
          var blocked = false;
          for (var i = 0; i < view.cats.length; i++) {
            if (catsClash(view.cats[i], [r, c])) {
              blocked = true;
            }
          }
          if (blocked) {
            view.marks.push([r, c]);
          }
        }
      }
    }
    if (stage === 4) {
      view.cats.push([0, 0]);
    }
    render();
  }

  setSteps([
    {
      text: "Step", primary: true, onClick: function () {
        stage = (stage + 1) % 5;
        show();
      }
    },
    {
      text: "Show solution", onClick: function () {
        stage = 4;
        show();
      }
    }
  ]);
  show();
}

// The induction: each step picks a free corner, spins the board so that corner
// sits at the bottom-right, then grows a new row, column and single-square colour.
var induction = null;

var CORNER_NAMES = { "0,0": "top-left", "0,1": "top-right", "1,0": "bottom-left", "1,1": "bottom-right" };

function cornerName(corner, size) {
  var key = (corner[0] === 0 ? "0" : "1") + "," + (corner[1] === 0 ? "0" : "1");
  return CORNER_NAMES[key];
}

function chapterInduction() {
  var base = "one";

  function start() {
    stopAnimation();
    var board = EXAMPLE_BOARDS.base4;
    if (base === "two") {
      board = EXAMPLE_BOARDS.base6;
    }
    induction = { grid: copyGrid(board.grid), cats: copyCells(board.solution), colours: board.solution.length, phase: "ready", corner: null, busy: false };
    view = emptyView(copyGrid(induction.grid));
    view.cats = copyCells(induction.cats);
    render();
    showInductionStatus();
    setText("note", "Base case: a unique board. Press Next step or Play.");
  }

  resetChapter(EXAMPLE_BOARDS.base4.grid);
  setText("title", "Growing a unique board one ring at a time");
  byId("caption").innerHTML = "Claim: if one board with k spare rows has exactly one solution, so does a board with one more cat and the same k. Each step <b>picks a corner with no cat, spins it to the bottom-right</b>, then adds a row, a column and a single-square colour. The old cats lose only an empty corner, so their one arrangement survives and nothing new appears.";
  setSteps([
    { text: "Next step", primary: true, onClick: inductionNext },
    {
      text: "Play", onClick: function () {
        stopAnimation();
        animationTimer = setInterval(function () {
          if (induction.grid.length >= 11 && induction.phase === "forced") {
            stopAnimation();
            return;
          }
          inductionNext();
        }, 1300);
      }
    },
    { text: "Stop", onClick: stopAnimation },
    { text: "Reset", onClick: start },
    {
      text: "One spare row", selected: true, onClick: function (event) {
        base = "one";
        markBaseButtons(event.currentTarget);
        start();
      }
    },
    {
      text: "Two spare rows", onClick: function (event) {
        base = "two";
        markBaseButtons(event.currentTarget);
        start();
      }
    }
  ]);
  start();
}

function markBaseButtons(chosen) {
  var buttons = byId("steps").querySelectorAll("button");
  for (var i = 4; i < buttons.length; i++) {
    buttons[i].classList.remove("on");
  }
  chosen.classList.add("on");
}

function showInductionStatus() {
  var size = induction.grid.length;
  var result = solveBoard(induction.grid, induction.colours, 3);
  setStatus([[induction.colours, "cats"], [size + "×" + size, "board"], solutionLabel(result)]);
}

function inductionNext() {
  if (induction === null || induction.busy) {
    return;
  }
  var size = induction.grid.length;
  if (induction.phase === "ready" || induction.phase === "forced") {
    if (size >= 11) {
      setText("note", "That is enough board for one screen. Reset to start over.");
      return;
    }
    // pick a free corner at random
    var free = freeCorners(size, induction.cats);
    induction.corner = free[Math.floor(Math.random() * free.length)];
    view = emptyView(copyGrid(induction.grid));
    view.cats = copyCells(induction.cats);
    view.rings = [induction.corner];
    render();
    setText("note", "Pick a corner with no cat: the " + cornerName(induction.corner, size) + " one. At most two corners can hold cats, so there is always a free one.");
    induction.phase = "picked";
    return;
  }
  if (induction.phase === "picked") {
    var turns = turnsToBottomRight(induction.corner, size);
    if (turns === 0) {
      setText("note", "That corner is already at the bottom-right, so no spin is needed.");
      induction.phase = "spun";
      return;
    }
    var degrees = 90 * turns;
    if (turns === 3) {
      degrees = -90;
    }
    induction.busy = true;
    setText("note", "Spin the board so the chosen corner sits at the bottom-right. Rotating changes nothing about the puzzle.");
    spinBoard(boardSvg, degrees, 900, function () {
      var turned = rotateBoard(induction.grid, induction.cats, turns);
      induction.grid = turned.grid;
      induction.cats = turned.cats;
      induction.corner = [size - 1, size - 1];
      view = emptyView(copyGrid(induction.grid));
      view.cats = copyCells(induction.cats);
      view.rings = [induction.corner];
      render();
      induction.busy = false;
      induction.phase = "spun";
    });
    return;
  }
  if (induction.phase === "spun") {
    var grown = growBottomRight(induction.grid, induction.cats, induction.colours);
    induction.grid = grown.grid;
    induction.cats = grown.cats;
    induction.colours++;
    view = emptyView(copyGrid(induction.grid));
    view.cats = copyCells(induction.cats.slice(0, induction.cats.length - 1));
    for (var i = 0; i <= size; i++) {
      view.dashed.push([size, i]);
      if (i < size) {
        view.dashed.push([i, size]);
      }
    }
    render();
    showInductionStatus();
    setText("note", "Add a row and a column. The corner square gets a brand-new colour; every other new square copies the colour next to it, so regions stay connected.");
    induction.phase = "grown";
    return;
  }
  if (induction.phase === "grown") {
    view.cats = copyCells(induction.cats);
    view.dashed = [];
    view.hiRows = [size - 1];
    view.hiCols = [size - 1];
    view.rings = [[size - 2, size - 2]];
    render();
    setText("note", "The new single-square colour forces its cat into the corner. It claims the whole new row and column, and touches only the old corner (circled), which never held a cat.");
    induction.phase = "forced";
  }
}

function chapterTwoExtra() {
  var board = EXAMPLE_BOARDS.base6;
  resetChapter(board.grid);
  view.cats = copyCells(board.solution);
  setText("title", "4 cats on 6×6 is the smallest with two spare rows");
  byId("caption").innerHTML = "Three single-square colours pin three cats, and their blocked rows, columns and neighbours leave the big colour one legal square. A SAT search over every possible solution shows <b>3 cats on 5×5 can never be unique</b>, so this really is the smallest.";
  setStatus([[4, "cats"], ["6×6", "board"], solutionLabel(solveBoard(board.grid, 4, 3))]);
  render();
}

function chapterLimit() {
  function show(boardName) {
    var board = EXAMPLE_BOARDS[boardName];
    view = emptyView(copyGrid(board.grid));
    view.cats = copyCells(board.solution);
    var size = board.grid.length;
    var rowHasCat = [];
    var colHasCat = [];
    for (var i = 0; i < size; i++) {
      rowHasCat.push(false);
      colHasCat.push(false);
    }
    for (var k = 0; k < board.solution.length; k++) {
      rowHasCat[board.solution[k][0]] = true;
      colHasCat[board.solution[k][1]] = true;
    }
    for (var j = 0; j < size; j++) {
      if (!rowHasCat[j]) {
        view.hiRows.push(j);
      }
      if (!colHasCat[j]) {
        view.hiCols.push(j);
      }
    }
    for (var a = 0; a < view.hiRows.length; a++) {
      for (var b = 0; b < view.hiCols.length; b++) {
        view.rings.push([view.hiRows[a], view.hiCols[b]]);
      }
    }
    var spare = view.hiRows.length;
    setStatus([[spare, "spare rows"], [spare * spare, "squares to guard"], [4, "most one spare row can guard"]]);
    render();
  }

  resetChapter(EXAMPLE_BOARDS.base6.grid);
  setText("title", "Every spare square needs a diagonal guard");
  byId("caption").innerHTML = "Circled squares sit in a spare row and a spare column. If no cat touches one, its colour's cat could hop there and the solution is no longer unique. Only diagonal cats can touch it, and the rows above and below hold one cat each, so <b>a spare row can guard at most 4 squares</b>. That caps spare rows at 4, and a closer look rules out 4 as well.";
  setChoiceSteps([
    { text: "2 spare rows", onClick: function () { show("base6"); } },
    { text: "1 spare row", onClick: function () { show("base4"); } }
  ]);
  show("base6");
}

function chapterNoSingles() {
  function show(boardName) {
    var grid = EXAMPLE_BOARDS[boardName].grid;
    var colours = 0;
    var sizes = [];
    for (var r = 0; r < grid.length; r++) {
      for (var c = 0; c < grid.length; c++) {
        if (grid[r][c] + 1 > colours) {
          colours = grid[r][c] + 1;
        }
      }
    }
    for (var k = 0; k < colours; k++) {
      sizes.push(0);
    }
    for (var r2 = 0; r2 < grid.length; r2++) {
      for (var c2 = 0; c2 < grid.length; c2++) {
        sizes[grid[r2][c2]]++;
      }
    }
    var smallest = Math.min.apply(null, sizes);
    var result = solveBoard(grid, colours, 3);
    view = emptyView(copyGrid(grid));
    view.cats = copyCells(result.solutions[0]);
    setStatus([[colours, "cats"], [grid.length + "×" + grid.length, "board"], solutionLabel(result), [smallest, "smallest region"]]);
    render();
    playground.grid = copyGrid(grid);
    playground.colours = colours;
  }

  resetChapter(EXAMPLE_BOARDS.noSingles5.grid);
  setText("title", "Unique with a spare row, and no colour is a single square");
  byId("caption").innerHTML = "These were found by SAT search with every region at least 2 or 3 squares. A <b>spare row does not stop real puzzles</b>, but it takes away the row-counting trick, so some need a short lookahead. Open the Playground and press Deduce to watch which rules fire.";
  setChoiceSteps([
    { text: "4 cats on 5×5", onClick: function () { show("noSingles5"); } },
    { text: "3 cats on 4×4", onClick: function () { show("noSingles4"); } },
    { text: "5 cats on 6×6", onClick: function () { show("noSingles6"); } }
  ]);
  show("noSingles5");
}

// ---------------------------------------------------------------- playground

var playground = { grid: copyGrid(EXAMPLE_BOARDS.noSingles5.grid), colours: 4, cats: [], marks: [], undo: [] };
var paintMode = false;
var brush = 0;

function chapterPlayground() {
  resetChapter(playground.grid);
  byId("play").classList.remove("hide");
  setText("title", "Build, break and solve your own boards");
  byId("caption").innerHTML = "Drag the sliders, generate boards, or switch to <b>Paint colours</b> and draw regions square by square. Tap a square to cycle between empty, X and cat. The chart below shows where this board sits among all boards of its shape.";
  byId("sizeSlider").value = playground.grid.length;
  byId("catSlider").value = playground.colours;
  setText("sizeOut", playground.grid.length);
  setText("catOut", playground.colours);
  refreshBrushes();
  playgroundRefresh();
}

function pushUndo() {
  playground.undo.push({ grid: copyGrid(playground.grid), colours: playground.colours, cats: copyCells(playground.cats), marks: copyCells(playground.marks) });
  if (playground.undo.length > 100) {
    playground.undo.shift();
  }
}

function playgroundRefresh() {
  var size = playground.grid.length;
  var colours = playground.colours;
  var spare = size - colours;
  view = emptyView(playground.grid);
  view.marks = playground.marks;

  if (colours > size) {
    view.cats = copyCells(playground.cats);
    render();
    setStatus([[colours, "cats"], [size, "rows"], [0, "solutions"]]);
    setText("note", "Pigeonhole: " + colours + " cats cannot share " + size + " rows.");
    drawMiniChart(null);
    drawZones();
    return;
  }

  var result = solveBoard(playground.grid, colours, MAX_SOLUTIONS_COUNTED);

  // mark cats that clash with another cat
  var clashing = [];
  for (var i = 0; i < playground.cats.length; i++) {
    clashing.push(false);
  }
  for (var a = 0; a < playground.cats.length; a++) {
    for (var b = a + 1; b < playground.cats.length; b++) {
      var catA = playground.cats[a];
      var catB = playground.cats[b];
      var sameColour = playground.grid[catA[0]][catA[1]] === playground.grid[catB[0]][catB[1]];
      if (catsClash(catA, catB) || sameColour) {
        clashing[a] = true;
        clashing[b] = true;
      }
    }
  }
  var anyClash = false;
  for (var c = 0; c < playground.cats.length; c++) {
    view.cats.push([playground.cats[c][0], playground.cats[c][1], clashing[c]]);
    if (clashing[c]) {
      anyClash = true;
    }
  }
  render();
  setStatus([[colours, "cats"], [size + "×" + size, "board"], solutionLabel(result), [Math.max(spare, 0), "spare rows"]]);
  if (playground.cats.length === colours && !anyClash) {
    setText("note", "Solved: every colour has its cat and none of them touch.");
  } else if (anyClash) {
    setText("note", "Two cats clash: same row, column or colour, or touching.");
  }
  drawMiniChart({ colours: colours, spare: spare, result: result });
  drawZones();
}

function drawMiniChart(info) {
  var svg = byId("miniChart");
  if (info === null || info.spare < 0 || info.spare > 4) {
    svg.innerHTML = "";
    setText("miniTitle", "Where this board sits");
    var why = "No solutions with fewer rows than cats.";
    if (info !== null && info.spare > 4) {
      why = "Counts are charted for up to 4 spare rows.";
    }
    byId("miniLegend").textContent = why;
    return;
  }
  var xs = [];
  for (var n = 1; n <= 10; n++) {
    xs.push(n);
  }
  var free = FREE_COUNTS[info.spare].slice(0, 10);
  var stripes = STRIPE_COUNTS[info.spare].slice(0, 10);
  var highlight = null;
  if (info.colours <= 10) {
    var value = info.result.count;
    var label = "this board: " + value.toLocaleString("en-US");
    if (info.result.capped) {
      label = "this board: more than " + MAX_SOLUTIONS_COUNTED.toLocaleString("en-US");
    }
    highlight = { index: info.colours - 1, value: value, label: label };
  }
  setText("miniTitle", "Where this board sits among boards with " + info.spare + " spare row" + (info.spare === 1 ? "" : "s"));
  drawLineChart(svg, {
    xs: xs,
    xLabel: "cats",
    series: [
      { name: "no colours", values: free, color: "var(--acc2)" },
      { name: "best stripes", values: stripes, color: "var(--soft)", dashed: true }
    ],
    highlight: highlight
  });
  byId("miniLegend").innerHTML = '<span><i style="border-color:var(--acc2)"></i>no colours</span><span><i class="d" style="border-color:var(--soft)"></i>best stripes</span><span><i style="border-color:var(--acc)"></i>this board</span>';
}

function newPlaygroundBoard() {
  var size = Number(byId("sizeSlider").value);
  var colours = Number(byId("catSlider").value);
  var seed = Number(byId("seedSlider").value);
  setText("sizeOut", size);
  setText("catOut", colours);
  setText("seedOut", seed);
  pushUndo();
  playground.grid = randomBoard(size, Math.min(colours, size * size), seed);
  playground.colours = colours;
  playground.cats = [];
  playground.marks = [];
  byId("solutionNav").innerHTML = "";
  setText("note", "");
  refreshBrushes();
  playgroundRefresh();
}

function refreshBrushes() {
  var parts = [];
  var count = Math.min(playground.colours, settings.colours.length);
  if (brush >= count) {
    brush = 0;
  }
  for (var i = 0; i < count; i++) {
    var cls = "";
    if (i === brush) {
      cls = "on";
    }
    parts.push('<button data-index="' + i + '" style="background:' + settings.colours[i] + '" aria-label="Colour ' + (i + 1) + '" class="' + cls + '"></button>');
  }
  byId("brushes").innerHTML = parts.join("");
  var buttons = byId("brushes").querySelectorAll("button");
  for (var b = 0; b < buttons.length; b++) {
    buttons[b].addEventListener("click", function (event) {
      brush = Number(event.currentTarget.dataset.index);
      refreshBrushes();
    });
  }
}

function setPlaygroundSize(colours, spare) {
  var size = colours + spare;
  openChapter("playground");
  byId("sizeSlider").value = size;
  byId("catSlider").value = colours;
  newPlaygroundBoard();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function wirePlayground() {
  byId("sizeSlider").addEventListener("input", newPlaygroundBoard);
  byId("catSlider").addEventListener("input", newPlaygroundBoard);
  byId("seedSlider").addEventListener("input", newPlaygroundBoard);
  byId("randomButton").addEventListener("click", function () {
    byId("seedSlider").value = 1 + Math.floor(Math.random() * 200);
    newPlaygroundBoard();
  });
  byId("uniqueButton").addEventListener("click", function () {
    var size = Number(byId("sizeSlider").value);
    var colours = Number(byId("catSlider").value);
    if (colours > size) {
      setText("note", "More cats than rows: there is nothing to find.");
      return;
    }
    if (size - colours >= 4) {
      setText("note", "With 4 or more spare rows no unique board exists, so there is nothing to find.");
      return;
    }
    setText("note", "Searching…");
    setTimeout(function () {
      var found = findUniqueBoard(size, colours, Number(byId("seedSlider").value) * 7919 + Math.floor(Math.random() * 1000), 1800);
      if (found.grid) {
        pushUndo();
        playground.grid = found.grid;
        playground.colours = colours;
        playground.cats = [];
        playground.marks = [];
        playgroundRefresh();
        setText("note", "Found after " + found.tries + " random boards.");
      } else if (found.failure === "none") {
        setText("note", "No legal cat arrangement exists at this size.");
      } else {
        setText("note", "No unique board in " + found.tries + " random tries. With spare rows they are rare; the Induction chapter builds them on purpose.");
      }
    }, 30);
  });
  byId("stripesButton").addEventListener("click", function () {
    var size = Number(byId("sizeSlider").value);
    var colours = Number(byId("catSlider").value);
    if (colours > size) {
      return;
    }
    pushUndo();
    playground.grid = stripedBoard(size, colours);
    playground.colours = colours;
    playground.cats = [];
    playground.marks = [];
    playgroundRefresh();
    var result = solveBoard(playground.grid, colours, MAX_SOLUTIONS_COUNTED);
    setSolutionNav(result.solutions, result.capped);
  });
  byId("placeMode").addEventListener("click", function () {
    paintMode = false;
    byId("placeMode").classList.add("on");
    byId("paintMode").classList.remove("on");
    byId("brushes").classList.add("hide");
  });
  byId("paintMode").addEventListener("click", function () {
    paintMode = true;
    byId("paintMode").classList.add("on");
    byId("placeMode").classList.remove("on");
    byId("brushes").classList.remove("hide");
    refreshBrushes();
  });
  byId("clearButton").addEventListener("click", function () {
    pushUndo();
    playground.cats = [];
    playground.marks = [];
    byId("solutionNav").innerHTML = "";
    playgroundRefresh();
  });
  byId("undoButton").addEventListener("click", function () {
    var last = playground.undo.pop();
    if (!last) {
      return;
    }
    playground.grid = last.grid;
    playground.colours = last.colours;
    playground.cats = last.cats;
    playground.marks = last.marks;
    playgroundRefresh();
  });
  byId("deduceButton").addEventListener("click", function () {
    if (playground.colours > playground.grid.length) {
      return;
    }
    var state = makeDeductionState(playground.grid, playground.colours, playground.cats, playground.marks);
    if (isSolved(state)) {
      setText("note", "Already solved.");
      return;
    }
    if (isStuck(state)) {
      setText("note", "Some colour has no open squares: there is no solution from here.");
      return;
    }
    var step = deduceStep(state, true);
    if (step === null) {
      if (playground.grid.length > playground.colours) {
        setText("note", "No rule fires. With spare rows the row-counting rule is gone, so this board needs deeper reasoning (or has several solutions).");
      } else {
        setText("note", "No rule fires here. Try a harder deduction by hand.");
      }
      return;
    }
    pushUndo();
    if (step.cell) {
      playground.cats.push(step.cell);
    }
    if (step.marks) {
      for (var i = 0; i < step.marks.length; i++) {
        playground.marks.push(step.marks[i]);
      }
    }
    playgroundRefresh();
    setText("note", step.text);
  });

  var painting = false;
  boardSvg.addEventListener("pointerdown", function (event) {
    if (byId("play").classList.contains("hide")) {
      return;
    }
    var target = event.target.closest ? event.target.closest("rect.cell") : null;
    if (!target) {
      return;
    }
    var row = Number(target.dataset.r);
    var col = Number(target.dataset.c);
    pushUndo();
    if (paintMode) {
      painting = true;
      playground.grid[row][col] = brush;
      playgroundRefresh();
      return;
    }
    var catIndex = -1;
    var markIndex = -1;
    for (var i = 0; i < playground.cats.length; i++) {
      if (playground.cats[i][0] === row && playground.cats[i][1] === col) {
        catIndex = i;
      }
    }
    for (var j = 0; j < playground.marks.length; j++) {
      if (playground.marks[j][0] === row && playground.marks[j][1] === col) {
        markIndex = j;
      }
    }
    if (catIndex >= 0) {
      playground.cats.splice(catIndex, 1);
    } else if (markIndex >= 0) {
      playground.marks.splice(markIndex, 1);
      playground.cats.push([row, col]);
    } else {
      playground.marks.push([row, col]);
    }
    playgroundRefresh();
  });
  boardSvg.addEventListener("pointermove", function (event) {
    if (!painting) {
      return;
    }
    var element = document.elementFromPoint(event.clientX, event.clientY);
    if (!element || !element.dataset || element.dataset.r === undefined) {
      return;
    }
    var row = Number(element.dataset.r);
    var col = Number(element.dataset.c);
    if (playground.grid[row][col] !== brush) {
      playground.grid[row][col] = brush;
      playgroundRefresh();
    }
  });
  window.addEventListener("pointerup", function () {
    painting = false;
  });
}

// ---------------------------------------------------------------- big charts and zone map

function drawBigCharts() {
  var spare = Number(byId("kSlider").value);
  setText("kOut", spare);
  var xs = [];
  for (var n = 1; n <= 10; n++) {
    xs.push(n);
  }
  drawLineChart(byId("chartByCats"), {
    xs: xs,
    xLabel: "number of cats n (board is n + " + spare + " on a side)",
    series: [
      { name: "no colours", values: FREE_COUNTS[spare], color: "var(--acc)" },
      { name: "best stripes", values: STRIPE_COUNTS[spare], color: "var(--acc2)", dashed: true }
    ]
  });

  var cats = Number(byId("nSlider").value);
  setText("nOut", cats);
  var ks = [0, 1, 2, 3, 4];
  var rook = [];
  var free = [];
  var stripes = [];
  for (var i = 0; i < ks.length; i++) {
    var size = cats + ks[i];
    var waysToChoose = 1;
    for (var j = 0; j < cats; j++) {
      waysToChoose = waysToChoose * (size - j) / (j + 1);
    }
    var factorial = 1;
    for (var f = 2; f <= cats; f++) {
      factorial = factorial * f;
    }
    rook.push(waysToChoose * waysToChoose * factorial);
    free.push(FREE_COUNTS[ks[i]][cats - 1]);
    var stripeValue = STRIPE_COUNTS[ks[i]][cats - 1];
    if (stripeValue === undefined) {
      stripeValue = null;
    }
    stripes.push(stripeValue);
  }
  drawLineChart(byId("chartByRows"), {
    xs: ks,
    xLabel: "spare rows k",
    series: [
      { name: "touching allowed", values: rook, color: "var(--soft)", dashed: true },
      { name: "no colours", values: free, color: "var(--acc)" },
      { name: "best stripes", values: stripes, color: "var(--acc2)", dashed: true }
    ]
  });
}

function drawZones() {
  var selected = null;
  if (!byId("play").classList.contains("hide")) {
    selected = { n: playground.colours, k: playground.grid.length - playground.colours };
  }
  drawZoneMap(byId("zoneMap"), setPlaygroundSize, selected);
}

// ---------------------------------------------------------------- navigation

var CHAPTERS = [
  { id: "rules", title: "The one rule", open: chapterRules },
  { id: "pigeonhole", title: "Too few rows", open: chapterPigeonhole },
  { id: "extra-row", title: "One row too many", open: chapterExtraRow },
  { id: "unique-anyway", title: "Unique anyway", open: chapterUniqueAnyway },
  { id: "induction", title: "Induction", open: chapterInduction },
  { id: "two-extra", title: "Two extra rows", open: chapterTwoExtra },
  { id: "limit", title: "The spare-row limit", open: chapterLimit },
  { id: "no-singles", title: "No single squares", open: chapterNoSingles },
  { id: "playground", title: "Playground", open: chapterPlayground }
];

function openChapter(id) {
  var chapter = CHAPTERS[0];
  for (var i = 0; i < CHAPTERS.length; i++) {
    if (CHAPTERS[i].id === id) {
      chapter = CHAPTERS[i];
    }
  }
  for (var j = 0; j < CHAPTERS.length; j++) {
    byId("chapter-" + CHAPTERS[j].id).classList.toggle("on", CHAPTERS[j] === chapter);
  }
  chapter.open();
  drawZones();
  if (location.hash !== "#" + chapter.id) {
    history.replaceState(null, "", "#" + chapter.id);
  }
}

function currentChapterIndex() {
  for (var i = 0; i < CHAPTERS.length; i++) {
    if (byId("chapter-" + CHAPTERS[i].id).classList.contains("on")) {
      return i;
    }
  }
  return 0;
}

function start() {
  var nav = byId("chapters");
  for (var i = 0; i < CHAPTERS.length; i++) {
    var button = document.createElement("button");
    button.id = "chapter-" + CHAPTERS[i].id;
    button.textContent = CHAPTERS[i].title;
    button.dataset.chapter = CHAPTERS[i].id;
    button.addEventListener("click", function (event) {
      openChapter(event.currentTarget.dataset.chapter);
    });
    nav.appendChild(button);
  }
  window.addEventListener("hashchange", function () {
    openChapter(location.hash.slice(1));
  });
  document.addEventListener("keydown", function (event) {
    if (event.target.tagName === "INPUT" || !byId("setup").classList.contains("hide")) {
      if (event.key === "Escape") {
        closeSetup();
      }
      return;
    }
    var index = currentChapterIndex();
    if (event.key === "ArrowRight" && index < CHAPTERS.length - 1) {
      openChapter(CHAPTERS[index + 1].id);
    }
    if (event.key === "ArrowLeft" && index > 0) {
      openChapter(CHAPTERS[index - 1].id);
    }
  });

  byId("openSetup").addEventListener("click", openSetup);
  byId("closeSetup").addEventListener("click", closeSetup);
  byId("kSlider").addEventListener("input", drawBigCharts);
  byId("nSlider").addEventListener("input", drawBigCharts);
  var chartWatcher = new ResizeObserver(function () {
    drawBigCharts();
  });
  chartWatcher.observe(byId("chartByCats"));

  wirePlayground();
  var hadSettings = loadSettings();
  openChapter(location.hash.slice(1) || "rules");
  if (!hadSettings) {
    openSetup();
  }
}

start();
