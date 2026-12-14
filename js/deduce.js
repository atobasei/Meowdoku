// Meowdoku lab: human-style deduction, one step at a time.
// Rules, tried simplest first:
//   single     a colour with one open square gets its cat there
//   row        (square boards only) a row or column with one open square gets a cat
//   confine    j colours that fit inside j rows (or columns) own them; X every other colour there
//   wipeout    X a square whose cat would leave another colour with no open square
//   lookahead  X a square whose cat, after the rules above, leads to a dead end

var COLOUR_LETTERS = "ABCDEFGHIJKLMN";

// A deduction state: which squares are still open, and which cats are placed.
function makeDeductionState(grid, colours, cats, marks) {
  var size = grid.length;
  var state = { grid: grid, size: size, colours: colours, open: [], cats: [] };
  for (var r = 0; r < size; r++) {
    var row = [];
    for (var c = 0; c < size; c++) {
      row.push(true);
    }
    state.open.push(row);
  }
  for (var m = 0; m < marks.length; m++) {
    state.open[marks[m][0]][marks[m][1]] = false;
  }
  for (var i = 0; i < cats.length; i++) {
    placeCat(state, [cats[i][0], cats[i][1]]);
  }
  return state;
}

function copyDeductionState(state) {
  var copy = { grid: state.grid, size: state.size, colours: state.colours, open: [], cats: [] };
  for (var r = 0; r < state.size; r++) {
    copy.open.push(state.open[r].slice());
  }
  for (var i = 0; i < state.cats.length; i++) {
    copy.cats.push(state.cats[i].slice());
  }
  return copy;
}

function placeCat(state, cell) {
  var colour = state.grid[cell[0]][cell[1]];
  state.cats.push(cell);
  for (var r = 0; r < state.size; r++) {
    for (var c = 0; c < state.size; c++) {
      if (catsClash(cell, [r, c]) || state.grid[r][c] === colour) {
        state.open[r][c] = false;
      }
    }
  }
}

function colourHasCat(state, colour) {
  for (var i = 0; i < state.cats.length; i++) {
    var cell = state.cats[i];
    if (state.grid[cell[0]][cell[1]] === colour) {
      return true;
    }
  }
  return false;
}

function openCellsOfColour(state, colour) {
  var cells = [];
  for (var r = 0; r < state.size; r++) {
    for (var c = 0; c < state.size; c++) {
      if (state.open[r][c] && state.grid[r][c] === colour) {
        cells.push([r, c]);
      }
    }
  }
  return cells;
}

function isStuck(state) {
  for (var colour = 0; colour < state.colours; colour++) {
    if (!colourHasCat(state, colour) && openCellsOfColour(state, colour).length === 0) {
      return true;
    }
  }
  return false;
}

function isSolved(state) {
  return state.cats.length === state.colours;
}

// All groups of `size` items chosen from `items`, in order.
function choose(items, size) {
  var groups = [];
  function build(start, current) {
    if (current.length === size) {
      groups.push(current.slice());
      return;
    }
    for (var i = start; i < items.length; i++) {
      current.push(items[i]);
      build(i + 1, current);
      current.pop();
    }
  }
  build(0, []);
  return groups;
}

// Apply one deduction. Returns {rule, text, cell, mark} or null when nothing applies.
function deduceStep(state, allowLookahead) {
  var colour;
  // single
  for (colour = 0; colour < state.colours; colour++) {
    if (colourHasCat(state, colour)) {
      continue;
    }
    var cells = openCellsOfColour(state, colour);
    if (cells.length === 1) {
      placeCat(state, cells[0]);
      return { rule: "single", cell: cells[0], text: "Colour " + COLOUR_LETTERS[colour] + " has one open square left, so its cat goes there." };
    }
  }
  // row and column counting, square boards only
  if (state.size === state.colours) {
    for (var axis = 0; axis < 2; axis++) {
      for (var line = 0; line < state.size; line++) {
        var hasCat = false;
        for (var i = 0; i < state.cats.length; i++) {
          if (state.cats[i][axis] === line) {
            hasCat = true;
          }
        }
        if (hasCat) {
          continue;
        }
        var openInLine = [];
        for (var j = 0; j < state.size; j++) {
          var r = axis === 0 ? line : j;
          var c = axis === 0 ? j : line;
          if (state.open[r][c]) {
            openInLine.push([r, c]);
          }
        }
        if (openInLine.length === 1) {
          placeCat(state, openInLine[0]);
          var lineName = axis === 0 ? "row" : "column";
          return { rule: "row", cell: openInLine[0], text: "Every " + lineName + " needs a cat and this one had one open square. This only works when rows equal cats." };
        }
      }
    }
  }
  // confinement
  var waiting = [];
  for (colour = 0; colour < state.colours; colour++) {
    if (!colourHasCat(state, colour)) {
      waiting.push(colour);
    }
  }
  for (var axis2 = 0; axis2 < 2; axis2++) {
    for (var groupSize = 1; groupSize < waiting.length; groupSize++) {
      var groups = choose(waiting, groupSize);
      for (var g = 0; g < groups.length; g++) {
        var group = groups[g];
        var lines = {};
        var lineCount = 0;
        for (var k = 0; k < group.length; k++) {
          var groupCells = openCellsOfColour(state, group[k]);
          for (var q = 0; q < groupCells.length; q++) {
            var key = groupCells[q][axis2];
            if (!lines[key]) {
              lines[key] = true;
              lineCount++;
            }
          }
        }
        if (lineCount !== groupSize) {
          continue;
        }
        var crossed = [];
        for (var rr = 0; rr < state.size; rr++) {
          for (var cc = 0; cc < state.size; cc++) {
            if (!state.open[rr][cc]) {
              continue;
            }
            var lineIndex = axis2 === 0 ? rr : cc;
            if (lines[lineIndex] && group.indexOf(state.grid[rr][cc]) === -1) {
              crossed.push([rr, cc]);
            }
          }
        }
        if (crossed.length > 0) {
          for (var x = 0; x < crossed.length; x++) {
            state.open[crossed[x][0]][crossed[x][1]] = false;
          }
          var names = "";
          for (var n = 0; n < group.length; n++) {
            names += COLOUR_LETTERS[group[n]];
          }
          var which = axis2 === 0 ? "rows" : "columns";
          return { rule: "confine", marks: crossed, text: "Colours " + names + " fit inside " + groupSize + " " + which + ", so those " + which + " are theirs: " + crossed.length + " squares crossed out." };
        }
      }
    }
  }
  // wipeout
  for (var r2 = 0; r2 < state.size; r2++) {
    for (var c2 = 0; c2 < state.size; c2++) {
      if (!state.open[r2][c2]) {
        continue;
      }
      var own = state.grid[r2][c2];
      for (colour = 0; colour < state.colours; colour++) {
        if (colour === own || colourHasCat(state, colour)) {
          continue;
        }
        var others = openCellsOfColour(state, colour);
        var survivors = 0;
        for (var o = 0; o < others.length; o++) {
          if (!catsClash([r2, c2], others[o])) {
            survivors++;
          }
        }
        if (survivors === 0) {
          state.open[r2][c2] = false;
          return { rule: "wipeout", marks: [[r2, c2]], text: "A cat here would leave colour " + COLOUR_LETTERS[colour] + " with no open square, so it gets an X." };
        }
      }
    }
  }
  // lookahead
  if (allowLookahead) {
    for (var r3 = 0; r3 < state.size; r3++) {
      for (var c3 = 0; c3 < state.size; c3++) {
        if (!state.open[r3][c3]) {
          continue;
        }
        var trial = copyDeductionState(state);
        placeCat(trial, [r3, c3]);
        var guard = 0;
        while (!isSolved(trial) && !isStuck(trial) && guard < 200) {
          if (deduceStep(trial, false) === null) {
            break;
          }
          guard++;
        }
        if (isStuck(trial)) {
          state.open[r3][c3] = false;
          return { rule: "lookahead", marks: [[r3, c3]], text: "Lookahead: if a cat sat here, the simple rules run into a colour with nowhere to go. So it gets an X." };
        }
      }
    }
  }
  return null;
}
