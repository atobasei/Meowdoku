// Meowdoku lab: drawing a board into an SVG element.
// The board always fills a 100 x 100 viewBox, so it can spin around (50, 50).
//
// view = {
//   grid:     rows of colour indices (-1 = a square that does not exist)
//   cats:     [[row, col, clashes?], ...]
//   ghosts:   faded cats, [[row, col], ...]
//   marks:    X marks, [[row, col], ...]
//   hiRows, hiCols: highlighted rows and columns
//   rings:    circled squares
//   dashed:   squares with a dashed outline (new squares)
// }

var BOARD_PAD = 2.5;
// cats drawn last time, so only newly placed cats get the pop-in animation
var previouslyDrawnCats = {};

function cellSize(size) {
  return (100 - 2 * BOARD_PAD) / size;
}

function drawBoard(svg, view, settings) {
  var grid = view.grid;
  var size = grid.length;
  var cell = cellSize(size);
  var colours = settings.colours;
  var parts = [];

  parts.push('<g id="spin">');
  parts.push('<rect x="' + (BOARD_PAD - 1.2) + '" y="' + (BOARD_PAD - 1.2) + '" width="' + (size * cell + 2.4) + '" height="' + (size * cell + 2.4) + '" rx="3" fill="var(--frame)"/>');

  // squares
  for (var r = 0; r < size; r++) {
    for (var c = 0; c < size; c++) {
      var value = grid[r][c];
      var fill = "var(--line)";
      if (value >= 0) {
        fill = colours[value % colours.length];
      }
      var x = BOARD_PAD + c * cell + 0.25;
      var y = BOARD_PAD + r * cell + 0.25;
      parts.push('<rect class="cell" data-r="' + r + '" data-c="' + c + '" x="' + x + '" y="' + y + '" width="' + (cell - 0.5) + '" height="' + (cell - 0.5) + '" rx="' + (cell * 0.08) + '" fill="' + fill + '"/>');
    }
  }

  // thicker lines where the colour changes
  var path = "";
  for (var r2 = 0; r2 < size; r2++) {
    for (var c2 = 0; c2 < size; c2++) {
      var left = BOARD_PAD + c2 * cell;
      var top = BOARD_PAD + r2 * cell;
      if (c2 < size - 1 && grid[r2][c2] !== grid[r2][c2 + 1]) {
        path += "M" + (left + cell) + "," + top + "V" + (top + cell);
      }
      if (r2 < size - 1 && grid[r2][c2] !== grid[r2 + 1][c2]) {
        path += "M" + left + "," + (top + cell) + "H" + (left + cell);
      }
    }
  }
  parts.push('<path d="' + path + '" stroke="var(--frame)" stroke-width="' + Math.max(0.5, cell * 0.06) + '" stroke-linecap="round" fill="none" pointer-events="none"/>');

  var i;
  var list = view.hiRows || [];
  for (i = 0; i < list.length; i++) {
    parts.push('<rect x="' + BOARD_PAD + '" y="' + (BOARD_PAD + list[i] * cell) + '" width="' + (size * cell) + '" height="' + cell + '" fill="var(--acc)" fill-opacity=".22" pointer-events="none"/>');
  }
  list = view.hiCols || [];
  for (i = 0; i < list.length; i++) {
    parts.push('<rect x="' + (BOARD_PAD + list[i] * cell) + '" y="' + BOARD_PAD + '" width="' + cell + '" height="' + (size * cell) + '" fill="var(--acc)" fill-opacity=".22" pointer-events="none"/>');
  }
  list = view.dashed || [];
  for (i = 0; i < list.length; i++) {
    parts.push('<rect x="' + (BOARD_PAD + list[i][1] * cell + 0.25) + '" y="' + (BOARD_PAD + list[i][0] * cell + 0.25) + '" width="' + (cell - 0.5) + '" height="' + (cell - 0.5) + '" rx="' + (cell * 0.08) + '" fill="none" stroke="#fff" stroke-width="' + (cell * 0.06) + '" stroke-dasharray="' + (cell * 0.12) + '" pointer-events="none"/>');
  }
  list = view.marks || [];
  for (i = 0; i < list.length; i++) {
    var mx = BOARD_PAD + list[i][1] * cell + cell / 2;
    var my = BOARD_PAD + list[i][0] * cell + cell / 2;
    var d = cell * 0.16;
    parts.push('<path d="M' + (mx - d) + "," + (my - d) + "L" + (mx + d) + "," + (my + d) + "M" + (mx + d) + "," + (my - d) + "L" + (mx - d) + "," + (my + d) + '" stroke="#1d1b22" stroke-opacity=".55" stroke-width="' + (cell * 0.07) + '" stroke-linecap="round" pointer-events="none"/>');
  }
  list = view.rings || [];
  for (i = 0; i < list.length; i++) {
    var rx = BOARD_PAD + list[i][1] * cell + cell / 2;
    var ry = BOARD_PAD + list[i][0] * cell + cell / 2;
    parts.push('<circle cx="' + rx + '" cy="' + ry + '" r="' + (cell * 0.4) + '" fill="none" stroke="var(--acc)" stroke-width="' + (cell * 0.07) + '" pointer-events="none"/>');
  }

  // cats: the sprite is 16 wide, scaled to about 80% of a square
  var scale = (cell * 0.8) / SPRITE_WIDTH;
  list = view.ghosts || [];
  for (i = 0; i < list.length; i++) {
    parts.push(catAt(list[i], grid, cell, scale, settings, 0.3, false));
  }
  list = view.cats || [];
  var drawnNow = {};
  for (i = 0; i < list.length; i++) {
    var key = size + ":" + list[i][0] + "," + list[i][1];
    drawnNow[key] = true;
    var isNew = !previouslyDrawnCats[key];
    parts.push(catAt(list[i], grid, cell, scale, settings, 1, isNew));
    if (list[i][2]) {
      var bx = BOARD_PAD + list[i][1] * cell + cell / 2;
      var by = BOARD_PAD + list[i][0] * cell + cell / 2;
      parts.push('<circle cx="' + bx + '" cy="' + by + '" r="' + (cell * 0.45) + '" fill="none" stroke="var(--acc)" stroke-width="' + (cell * 0.06) + '" stroke-dasharray="' + (cell * 0.1) + '" pointer-events="none"/>');
    }
  }
  previouslyDrawnCats = drawnNow;
  parts.push("</g>");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.innerHTML = parts.join("");
}

function catAt(spot, grid, cell, scale, settings, opacity, pop) {
  var row = spot[0];
  var col = spot[1];
  var colour = grid[row][col];
  if (colour < 0) {
    colour = row;
  }
  var coat = coatForColour(settings.coat, colour);
  var x = BOARD_PAD + col * cell + (cell - SPRITE_WIDTH * scale) / 2;
  var y = BOARD_PAD + row * cell + (cell - SPRITE_HEIGHT * scale) / 2;
  var popClass = "";
  if (pop) {
    popClass = ' class="pop"';
  }
  return '<g transform="translate(' + x + "," + y + ") scale(" + scale + ')" opacity="' + opacity + '" pointer-events="none"><g' + popClass + ">" + catSpriteMarkup(coat) + "</g></g>";
}

// Spin the drawn board around its centre by `degrees`, then call `done`.
function spinBoard(svg, degrees, durationMs, done) {
  var group = svg.querySelector("#spin");
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!group || reduced || degrees === 0) {
    done();
    return;
  }
  var start = null;
  function frame(now) {
    if (start === null) {
      start = now;
    }
    var t = Math.min(1, (now - start) / durationMs);
    // ease in and out
    var eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    group.setAttribute("transform", "rotate(" + (degrees * eased) + " 50 50)");
    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      done();
    }
  }
  requestAnimationFrame(frame);
}
