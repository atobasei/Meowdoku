// Meowdoku lab: fixed data used across the app.
// Board grids are rows of colour indices (0 = first colour).
// Solutions are lists of [row, column] cells, one per colour, in colour order.

var MAX_SOLUTIONS_COUNTED = 5000;

// Number of ways to seat n non-touching cats, at most one per row and column,
// on an (n+k) x (n+k) board, ignoring colours. Index is n - 1.
// Computed exactly by dynamic programming (research/algo.js).
var FREE_COUNTS = {
  0: [1, 0, 0, 2, 14, 90, 646, 5242, 47622, 479306],
  1: [4, 10, 32, 160, 1040, 7912, 68384, 661672, 7083920, 83108920],
  2: [9, 54, 330, 2358, 19674, 186414, 1967058, 22825710, 288591762, 3946417326],
  3: [16, 168, 1632, 16568, 181952, 2169888, 27995392, 388861408, 5788099392, 91930878368],
  4: [25, 400, 5600, 77050, 1091270, 16191850, 253215350, 4179537850, 72775132550, 1334933030410]
};

// Most solutions reached by the best striped colouring (one band of columns per colour).
// Stripes matched the true maximum in every board small enough to search exhaustively.
var STRIPE_COUNTS = {
  0: [1, 0, 0, 2, 14, 90, 646, 5242, 47622, 479306],
  1: [4, 8, 24, 84, 432, 2592, 18864, 157632, 1493712],
  2: [9, 42, 168, 888, 5160, 34080, 267360, 2384880],
  3: [16, 112, 800, 4880, 35520, 277440, 2486400],
  4: [25, 260, 2280, 21960, 178920, 1658160]
};

var EXAMPLE_BOARDS = {
  // 3 cats, 4x4, unique (smallest with one spare row)
  base4: {
    grid: [[0, 0, 0, 0], [0, 0, 1, 0], [0, 0, 0, 0], [0, 2, 0, 0]],
    solution: [[0, 0], [1, 2], [3, 1]]
  },
  // 4 cats, 6x6, unique (smallest with two spare rows)
  base6: {
    grid: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 1, 0, 0], [0, 0, 0, 0, 0, 0], [0, 2, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 3]],
    solution: [[0, 0], [1, 3], [3, 1], [5, 5]]
  },
  // 4 cats, 5x5, two solutions: colour C's cat can sit in row 2 or row 4
  wander: {
    grid: [[0, 2, 2, 1, 1], [2, 2, 2, 1, 3], [2, 2, 2, 1, 1], [2, 2, 2, 1, 1], [2, 2, 2, 2, 2]]
  },
  // unique boards with a spare row and no single-square colours
  noSingles4: { grid: [[0, 0, 0, 0], [0, 0, 1, 0], [0, 1, 1, 0], [0, 2, 2, 0]] },
  noSingles5: { grid: [[0, 0, 1, 1, 2], [2, 0, 1, 2, 2], [2, 2, 2, 2, 3], [3, 3, 3, 2, 3], [3, 3, 3, 3, 3]] },
  noSingles6: { grid: [[0, 0, 1, 1, 1, 1], [1, 0, 1, 2, 1, 1], [1, 0, 1, 2, 2, 1], [1, 1, 1, 4, 1, 1], [1, 3, 3, 4, 1, 1], [1, 1, 3, 4, 1, 1]] }
};

// Region colour palettes. Each needs at least 12 colours.
var PALETTES = {
  pastel: { name: "Pastel", colors: ["#ffb0a3", "#ffd77e", "#b9e39f", "#93d5ea", "#c5b4f7", "#f7b2d6", "#a7e5cd", "#b2c6ff", "#e9c19a", "#d6e98f", "#f4a9b8", "#a0e0e8", "#e2b8f0", "#c8d6a0"] },
  garden: { name: "Garden", colors: ["#e98f7e", "#f2c14e", "#8cc084", "#5fb3c9", "#a78bd1", "#e88fb4", "#6fbfa5", "#f0a35e", "#b5cf6b", "#7c9ee0", "#d58bd1", "#c9a27e", "#9ed1c4", "#e3b6a0"] },
  sunset: { name: "Sunset", colors: ["#ff8a65", "#ffb74d", "#ffd54f", "#f06292", "#ba68c8", "#9575cd", "#e57373", "#ffab91", "#f8bbd0", "#d1c4e9", "#ffe082", "#bcaaa4", "#ff7043", "#ce93d8"] },
  ocean: { name: "Ocean", colors: ["#4fc3f7", "#4db6ac", "#9ccc65", "#7986cb", "#ffd166", "#80deea", "#f4a261", "#b39ddb", "#26a69a", "#90caf9", "#e9c46a", "#a5d6a7", "#ef8fa3", "#c5cae9"] },
  bold: { name: "Bold", colors: ["#e6194b", "#3cb44b", "#ffe119", "#4363d8", "#f58231", "#911eb4", "#46f0f0", "#f032e6", "#bcf60c", "#fabebe", "#008080", "#e6beff", "#9a6324", "#aaffc3"] }
};

// Pixel-art cat face, 16 x 15. Characters:
// . empty  O outline  F fur  S stripe  P pink (ears, cheeks)  E eye  H eye shine  N nose  W muzzle
var CAT_SPRITE = [
  ".OO..........OO.",
  ".OPO........OPO.",
  ".OPPO......OPPO.",
  ".OPPFOOOOOOFPPO.",
  "OFFFFSFSSFSFFFFO",
  "OFFFFSFSSFSFFFFO",
  "OFFFFFFSSFFFFFFO",
  "OFFFFFFFFFFFFFFO",
  "OSSFHEFFFFHEFSSO",
  "OFFFEEFFFFEEFFFO",
  "OSSPFFFNNFFFPSSO",
  "OFFFFFWWWWFFFFFO",
  ".OFFFFFFFFFFFFO.",
  "..OOFFFFFFFFOO..",
  "....OOOOOOOO...."
];

// Coat colours. "patch" (optional) gives a fur colour for some pixels, by position.
var CAT_COATS = {
  orange: { name: "Orange tabby", O: "#3a2418", F: "#eaa04c", S: "#b5642a", W: "#f8dcb0", E: "#1d1820", H: "#ffffff" },
  grey: { name: "Grey tabby", O: "#252a27", F: "#9ea69c", S: "#3e4540", W: "#d3d9cf", E: "#1d1820", H: "#ffffff" },
  calico: { name: "Calico", O: "#2e2420", F: "#f7f3ee", S: "#f7f3ee", W: "#ffffff", E: "#1d1820", H: "#ffffff", patch: "calico" },
  white: { name: "White", O: "#4a4744", F: "#f4f1ec", S: "#c9c3bb", W: "#ffffff", E: "#1d1820", H: "#ffffff" },
  black: { name: "Black", O: "#0e0d10", F: "#2a2830", S: "#1d1b22", W: "#3a3842", E: "#f3cf3f", H: "#fff6c8" },
  tuxedo: { name: "Tuxedo", O: "#0e0d10", F: "#26242b", S: "#26242b", W: "#ffffff", E: "#9fd36b", H: "#f2ffe0", patch: "tuxedo" }
};
var CAT_SHARED = { P: "#f5a9b0", N: "#e57f8f" };
var COAT_ORDER = ["orange", "grey", "calico", "white", "black", "tuxedo"];
