// Meowdoku lab: pixel-art cat sprites, drawn as SVG rectangles.
// The sprite is CAT_SPRITE (16 x 15 pixels) coloured with one of CAT_COATS.

var SPRITE_WIDTH = 16;
var SPRITE_HEIGHT = 15;
var spriteCache = {};

function pixelColour(coat, symbol, x, y) {
  if (symbol === "P" || symbol === "N") {
    return CAT_SHARED[symbol];
  }
  var colour = coat[symbol];
  var isFur = symbol === "F" || symbol === "S";
  if (coat.patch === "calico" && isFur) {
    if (x <= 6 && y <= 7) {
      return "#8a5329";
    }
    if (x >= 10 && y >= 9 && y <= 12) {
      return "#e89a46";
    }
  }
  if (coat.patch === "tuxedo" && isFur) {
    if (y >= 9 && x >= 4 && x <= 11) {
      return "#ffffff";
    }
  }
  return colour;
}

// SVG markup for one cat, in a 16 x 15 box with its top-left at (0, 0).
// Runs of same-coloured pixels in a row are merged into one rectangle.
function catSpriteMarkup(coatName) {
  if (spriteCache[coatName]) {
    return spriteCache[coatName];
  }
  var coat = CAT_COATS[coatName];
  var parts = [];
  for (var y = 0; y < SPRITE_HEIGHT; y++) {
    var line = CAT_SPRITE[y];
    var x = 0;
    while (x < SPRITE_WIDTH) {
      var symbol = line.charAt(x);
      if (symbol === ".") {
        x++;
        continue;
      }
      var colour = pixelColour(coat, symbol, x, y);
      var end = x + 1;
      while (end < SPRITE_WIDTH) {
        var nextSymbol = line.charAt(end);
        if (nextSymbol === ".") {
          break;
        }
        if (pixelColour(coat, nextSymbol, end, y) !== colour) {
          break;
        }
        end++;
      }
      // a hair of overlap hides seams between rectangles when scaled
      parts.push('<rect x="' + x + '" y="' + y + '" width="' + (end - x + 0.04) + '" height="1.04" fill="' + colour + '"/>');
      x = end;
    }
  }
  var markup = '<g shape-rendering="crispEdges">' + parts.join("") + "</g>";
  spriteCache[coatName] = markup;
  return markup;
}

// Which coat a cat wears: one coat for everyone, or a different coat per colour ("mixed").
function coatForColour(choice, colourIndex) {
  if (choice !== "mixed") {
    return choice;
  }
  return COAT_ORDER[colourIndex % COAT_ORDER.length];
}
