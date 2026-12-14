// Meowdoku lab: solving, generating and transforming boards.
// Rules: one cat per colour, at most one cat per row and per column,
// and no two cats touch, not even diagonally.

function copyGrid(grid) {
  var out = [];
  for (var r = 0; r < grid.length; r++) {
    out.push(grid[r].slice());
  }
  return out;
}

function catsClash(a, b) {
  if (a[0] === b[0]) {
    return true;
  }
  if (a[1] === b[1]) {
    return true;
  }
  if (Math.abs(a[0] - b[0]) <= 1 && Math.abs(a[1] - b[1]) <= 1) {
    return true;
  }
  return false;
}

// Count solutions, stopping at `limit`. Returns {count, solutions, capped}.
// Keeps at most 300 solutions so they can be stepped through.
function solveBoard(grid, colourCount, limit) {
  var size = grid.length;
  var cellsByColour = [];
  for (var c = 0; c < colourCount; c++) {
    cellsByColour.push([]);
  }
  for (var r = 0; r < size; r++) {
    for (var col = 0; col < size; col++) {
      var v = grid[r][col];
      if (v >= 0 && v < colourCount) {
        cellsByColour[v].push([r, col]);
      }
    }
  }
  for (var k = 0; k < colourCount; k++) {
    if (cellsByColour[k].length === 0) {
      return { count: 0, solutions: [], capped: false };
    }
  }

  // try the colours with the fewest squares first
  var order = [];
  for (var i = 0; i < colourCount; i++) {
    order.push(i);
  }
  order.sort(function (a, b) {
    return cellsByColour[a].length - cellsByColour[b].length;
  });

  var rowUsed = [];
  var colUsed = [];
  var occupied = [];
  for (var x = 0; x < size; x++) {
    rowUsed.push(false);
    colUsed.push(false);
    var line = [];
    for (var y = 0; y < size; y++) {
      line.push(false);
    }
    occupied.push(line);
  }

  var pick = [];
  for (var p = 0; p < colourCount; p++) {
    pick.push(null);
  }
  var result = { count: 0, solutions: [], capped: false };

  function isFree(row, column) {
    if (rowUsed[row] || colUsed[column]) {
      return false;
    }
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        var rr = row + dr;
        var cc = column + dc;
        if (rr >= 0 && rr < size && cc >= 0 && cc < size) {
          if (occupied[rr][cc]) {
            return false;
          }
        }
      }
    }
    return true;
  }

  function search(depth) {
    if (result.count >= limit) {
      result.capped = true;
      return;
    }
    if (depth === colourCount) {
      result.count++;
      if (result.solutions.length < 300) {
        var sol = [];
        for (var s = 0; s < colourCount; s++) {
          sol.push([pick[s][0], pick[s][1]]);
        }
        result.solutions.push(sol);
      }
      return;
    }
    var colour = order[depth];
    var cells = cellsByColour[colour];
    for (var n = 0; n < cells.length; n++) {
      var row = cells[n][0];
      var column = cells[n][1];
      if (!isFree(row, column)) {
        continue;
      }
      rowUsed[row] = true;
      colUsed[column] = true;
      occupied[row][column] = true;
      pick[colour] = [row, column];
      search(depth + 1);
      rowUsed[row] = false;
      colUsed[column] = false;
      occupied[row][column] = false;
      if (result.count >= limit) {
        result.capped = true;
        return;
      }
    }
  }

  search(0);
  return result;
}

// Small seeded random number generator, so the same seed gives the same board.
function makeRandom(seed) {
  var state = seed >>> 0;
  return function () {
    state = (state + 0x6D2B79F5) | 0;
    var t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, random) {
  for (var i = list.length - 1; i > 0; i--) {
    var j = Math.floor(random() * (i + 1));
    var tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

// A random legal placement of `cats` cats on a size x size board, or null.
function randomPlacement(size, cats, random) {
  var rows = [];
  for (var r = 0; r < size; r++) {
    rows.push(r);
  }
  shuffle(rows, random);
  var useRows = rows.slice(0, cats);
  useRows.sort(function (a, b) {
    return a - b;
  });
  var placed = [];
  var colUsed = [];
  for (var c = 0; c < size; c++) {
    colUsed.push(false);
  }

  function place(index) {
    if (index === cats) {
      return true;
    }
    var columns = [];
    for (var c2 = 0; c2 < size; c2++) {
      columns.push(c2);
    }
    shuffle(columns, random);
    for (var n = 0; n < columns.length; n++) {
      var column = columns[n];
      if (colUsed[column]) {
        continue;
      }
      var cell = [useRows[index], column];
      var ok = true;
      for (var q = 0; q < placed.length; q++) {
        if (catsClash(cell, placed[q])) {
          ok = false;
          break;
        }
      }
      if (!ok) {
        continue;
      }
      colUsed[column] = true;
      placed.push(cell);
      if (place(index + 1)) {
        return true;
      }
      placed.pop();
      colUsed[column] = false;
    }
    return false;
  }

  if (place(0)) {
    return placed;
  }
  return null;
}

// Grow colour regions outward from seed cells (seed i gets colour i) until the board is full.
function growRegions(size, seeds, random) {
  var grid = [];
  for (var r = 0; r < size; r++) {
    var row = [];
    for (var c = 0; c < size; c++) {
      row.push(-1);
    }
    grid.push(row);
  }
  var remaining = size * size;
  for (var i = 0; i < seeds.length; i++) {
    grid[seeds[i][0]][seeds[i][1]] = i;
    remaining--;
  }
  var steps = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  while (remaining > 0) {
    var frontier = [];
    for (var rr = 0; rr < size; rr++) {
      for (var cc = 0; cc < size; cc++) {
        if (grid[rr][cc] >= 0) {
          continue;
        }
        var colouredNeighbours = [];
        for (var s = 0; s < steps.length; s++) {
          var nr = rr + steps[s][0];
          var nc = cc + steps[s][1];
          if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc] >= 0) {
            colouredNeighbours.push([nr, nc]);
          }
        }
        if (colouredNeighbours.length > 0) {
          frontier.push({ cell: [rr, cc], from: colouredNeighbours });
        }
      }
    }
    var chosen = frontier[Math.floor(random() * frontier.length)];
    var source = chosen.from[Math.floor(random() * chosen.from.length)];
    grid[chosen.cell[0]][chosen.cell[1]] = grid[source[0]][source[1]];
    remaining--;
  }
  return grid;
}

function randomBoard(size, colours, seed) {
  var random = makeRandom(seed);
  var all = [];
  for (var r = 0; r < size; r++) {
    for (var c = 0; c < size; c++) {
      all.push([r, c]);
    }
  }
  shuffle(all, random);
  var count = Math.min(colours, all.length);
  return growRegions(size, all.slice(0, count), random);
}

// Keep generating random boards around a random legal placement until one is unique.
function findUniqueBoard(size, cats, seed, timeLimitMs) {
  var random = makeRandom(seed);
  var start = performance.now();
  var tries = 0;
  while (performance.now() - start < timeLimitMs) {
    tries++;
    var placement = randomPlacement(size, cats, random);
    if (placement === null) {
      return { failure: "none", tries: tries };
    }
    var grid = growRegions(size, placement, random);
    if (solveBoard(grid, cats, 2).count === 1) {
      return { grid: grid, tries: tries };
    }
  }
  return { failure: "time", tries: tries };
}

// Striped board: one band of columns per colour, widths as equal as possible.
function stripedBoard(size, colours) {
  var base = Math.floor(size / colours);
  var extra = size - base * colours;
  var widths = [];
  for (var i = 0; i < colours; i++) {
    widths.push(base);
  }
  var middle = Math.floor((colours - extra) / 2);
  for (var e = 0; e < extra; e++) {
    widths[middle + e]++;
  }
  var row = [];
  for (var band = 0; band < colours; band++) {
    for (var w = 0; w < widths[band]; w++) {
      row.push(band);
    }
  }
  var grid = [];
  for (var r = 0; r < size; r++) {
    grid.push(row.slice());
  }
  return grid;
}

// Rotate a board (and its cats) a quarter turn clockwise, `times` times.
// A cell (r, c) moves to (c, size - 1 - r) on each turn.
function rotateBoard(grid, cats, times) {
  var g = copyGrid(grid);
  var s = [];
  for (var i = 0; i < cats.length; i++) {
    s.push([cats[i][0], cats[i][1]]);
  }
  for (var t = 0; t < times; t++) {
    var size = g.length;
    var turned = [];
    for (var r = 0; r < size; r++) {
      var row = [];
      for (var c = 0; c < size; c++) {
        row.push(g[size - 1 - c][r]);
      }
      turned.push(row);
    }
    g = turned;
    for (var k = 0; k < s.length; k++) {
      var oldRow = s[k][0];
      var oldCol = s[k][1];
      s[k] = [oldCol, size - 1 - oldRow];
    }
  }
  return { grid: g, cats: s };
}

// The induction step, always at the bottom-right corner (which must hold no cat):
// add a row and a column, copy neighbour colours into them, give the new corner a new colour.
function growBottomRight(grid, cats, colours) {
  var size = grid.length;
  var bigger = [];
  for (var r = 0; r <= size; r++) {
    var row = [];
    for (var c = 0; c <= size; c++) {
      if (r < size && c < size) {
        row.push(grid[r][c]);
      } else if (r === size && c === size) {
        row.push(colours);
      } else if (r === size) {
        row.push(grid[size - 1][c]);
      } else {
        row.push(grid[r][size - 1]);
      }
    }
    bigger.push(row);
  }
  var newCats = [];
  for (var i = 0; i < cats.length; i++) {
    newCats.push([cats[i][0], cats[i][1]]);
  }
  newCats.push([size, size]);
  return { grid: bigger, cats: newCats };
}

// Quarter turns clockwise needed to bring a corner to the bottom-right.
function turnsToBottomRight(corner, size) {
  var last = size - 1;
  if (corner[0] === last && corner[1] === last) {
    return 0;
  }
  if (corner[0] === 0 && corner[1] === last) {
    return 1;
  }
  if (corner[0] === 0 && corner[1] === 0) {
    return 2;
  }
  return 3;
}

function freeCorners(size, cats) {
  var last = size - 1;
  var corners = [[0, 0], [0, last], [last, 0], [last, last]];
  var free = [];
  for (var i = 0; i < corners.length; i++) {
    var taken = false;
    for (var k = 0; k < cats.length; k++) {
      if (cats[k][0] === corners[i][0] && cats[k][1] === corners[i][1]) {
        taken = true;
      }
    }
    if (!taken) {
      free.push(corners[i]);
    }
  }
  return free;
}
