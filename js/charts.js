// Meowdoku lab: charts. All charts use a logarithmic y axis,
// because solution counts grow by factors of ten.

function compactNumber(value) {
  if (value === null || value === undefined) {
    return "";
  }
  return value.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 });
}

function superscript(power) {
  var digits = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  var text = String(power);
  var out = "";
  for (var i = 0; i < text.length; i++) {
    out += digits.charAt(Number(text.charAt(i)));
  }
  return out;
}

// options: { xs, xLabel, series: [{name, values, color, dashed}], highlight: {index, value, label} }
// A value of 0 cannot sit on a log axis; it is written as "0" along the bottom instead.
function drawLineChart(svg, options) {
  var width = svg.clientWidth || 600;
  var height = svg.clientHeight || 320;
  var left = 52;
  var right = 16;
  var top = 14;
  var bottom = 46;

  var low = Infinity;
  var high = 0;
  var s;
  var i;
  for (s = 0; s < options.series.length; s++) {
    var values = options.series[s].values;
    for (i = 0; i < values.length; i++) {
      if (values[i] > 0) {
        low = Math.min(low, values[i]);
        high = Math.max(high, values[i]);
      }
    }
  }
  if (options.highlight && options.highlight.value > 0) {
    low = Math.min(low, options.highlight.value);
    high = Math.max(high, options.highlight.value);
  }
  if (high === 0) {
    low = 1;
    high = 10;
  }
  var lowPower = Math.floor(Math.log10(low));
  var highPower = Math.max(lowPower + 1, Math.ceil(Math.log10(high)));

  function xAt(index) {
    if (options.xs.length === 1) {
      return (left + width - right) / 2;
    }
    return left + (width - left - right) * index / (options.xs.length - 1);
  }
  function yAt(value) {
    var fraction = (Math.log10(value) - lowPower) / (highPower - lowPower);
    return top + (height - top - bottom) * (1 - fraction);
  }

  var parts = [];
  var step = Math.max(1, Math.ceil((highPower - lowPower) / 6));
  for (var power = lowPower; power <= highPower; power += step) {
    var y = yAt(Math.pow(10, power));
    var label = "10" + superscript(power);
    if (power === 0) {
      label = "1";
    }
    if (power === 1) {
      label = "10";
    }
    parts.push('<line x1="' + left + '" x2="' + (width - right) + '" y1="' + y + '" y2="' + y + '" stroke="var(--line)"/>');
    parts.push('<text x="' + (left - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="13" fill="var(--soft)">' + label + "</text>");
  }
  for (i = 0; i < options.xs.length; i++) {
    parts.push('<text x="' + xAt(i) + '" y="' + (height - bottom + 20) + '" text-anchor="middle" font-size="13" fill="var(--soft)">' + options.xs[i] + "</text>");
  }
  parts.push('<text x="' + ((left + width - right) / 2) + '" y="' + (height - 8) + '" text-anchor="middle" font-size="13" fill="var(--soft)">' + options.xLabel + "</text>");

  for (s = 0; s < options.series.length; s++) {
    var series = options.series[s];
    var d = "";
    var penDown = false;
    for (i = 0; i < series.values.length; i++) {
      var v = series.values[i];
      if (v > 0) {
        if (penDown) {
          d += "L";
        } else {
          d += "M";
        }
        d += xAt(i) + "," + yAt(v);
        penDown = true;
      } else {
        penDown = false;
      }
    }
    var dash = "";
    if (series.dashed) {
      dash = ' stroke-dasharray="6 5"';
    }
    parts.push('<path d="' + d + '" fill="none" stroke="' + series.color + '" stroke-width="2.5"' + dash + ' stroke-linejoin="round"/>');
    for (i = 0; i < series.values.length; i++) {
      var value = series.values[i];
      if (value > 0) {
        parts.push('<circle cx="' + xAt(i) + '" cy="' + yAt(value) + '" r="3.5" fill="' + series.color + '"><title>' + series.name + ": " + value.toLocaleString("en-US") + "</title></circle>");
      } else if (value === 0) {
        parts.push('<text x="' + xAt(i) + '" y="' + (height - bottom - 6) + '" text-anchor="middle" font-size="12" fill="' + series.color + '">0</text>');
      }
    }
  }

  if (options.highlight) {
    var h = options.highlight;
    var hx = xAt(h.index);
    var hy = height - bottom - 6;
    if (h.value > 0) {
      hy = yAt(h.value);
    }
    parts.push('<circle cx="' + hx + '" cy="' + hy + '" r="8" fill="var(--acc)" stroke="var(--bg)" stroke-width="3"/>');
    var anchor = "start";
    var offset = 14;
    if (h.index > options.xs.length / 2) {
      anchor = "end";
      offset = -14;
    }
    parts.push('<text x="' + (hx + offset) + '" y="' + (hy - 10) + '" text-anchor="' + anchor + '" font-size="13" font-weight="700" fill="var(--acc)">' + h.label + "</text>");
  }

  svg.setAttribute("viewBox", "0 0 " + width + " " + height);
  svg.innerHTML = parts.join("");
}

// Can an (n+k) x (n+k) board with n colours have exactly one solution?
// From the SAT searches and the spare-row proof (see docs/findings.md).
function uniquenessZone(n, k) {
  if (k < 0) {
    return "none";
  }
  if (FREE_COUNTS[k] && FREE_COUNTS[k][n - 1] === 0) {
    return "none";
  }
  if (k === 0) {
    if (n === 1 || n >= 4) {
      return "unique";
    }
    return "none";
  }
  if (k === 1) {
    if (n >= 3) {
      return "unique";
    }
    return "many";
  }
  if (k === 2) {
    if (n >= 4) {
      return "unique";
    }
    return "many";
  }
  if (k === 3) {
    if (n <= 6) {
      return "many";
    }
    return "open";
  }
  return "many";
}

var ZONE_COLOURS = {
  none: "var(--zone-none)",
  unique: "var(--zone-unique)",
  many: "var(--zone-many)",
  open: "var(--zone-open)"
};

// A grid of boards: columns are cats n, rows are spare rows k (top = most spare rows).
// Colour = which zone the board is in; strength = how many cat arrangements exist.
function drawZoneMap(container, onPick, selected) {
  var maxN = 10;
  var parts = [];
  parts.push('<div class="zh"></div>');
  for (var n = 1; n <= maxN; n++) {
    parts.push('<div class="zh">' + n + "</div>");
  }
  for (var k = 4; k >= -2; k--) {
    var rowLabel = k + " spare";
    if (k < 0) {
      rowLabel = -k + " short";
    }
    parts.push('<div class="zh zk">' + rowLabel + "</div>");
    for (var n2 = 1; n2 <= maxN; n2++) {
      var zone = uniquenessZone(n2, k);
      var count = 0;
      if (k >= 0) {
        count = FREE_COUNTS[k][n2 - 1];
      }
      var strength = 0.18;
      if (count > 0) {
        strength = 0.3 + 0.7 * Math.min(1, Math.log10(count + 1) / 12);
      }
      var size = n2 + k;
      var label = "0";
      if (count > 0) {
        label = compactNumber(count);
      }
      var title = n2 + " cats on a " + size + "×" + size + " board: " + count.toLocaleString("en-US") + " ways to seat the cats, ignoring colours. ";
      if (zone === "unique") {
        title += "A unique board exists.";
      } else if (zone === "many") {
        title += "No colouring gives exactly one solution.";
      } else if (zone === "open") {
        title += "Unknown whether a unique board exists.";
      } else {
        title += "No solutions at all.";
      }
      var isSelected = selected && selected.n === n2 && selected.k === k;
      var cls = "zc z-" + zone;
      if (isSelected) {
        cls += " sel";
      }
      var disabled = "";
      if (size < 1) {
        disabled = " disabled";
      }
      parts.push('<button class="' + cls + '" data-n="' + n2 + '" data-k="' + k + '" title="' + title + '" style="--a:' + strength.toFixed(2) + '"' + disabled + ">" + label + "</button>");
    }
  }
  container.innerHTML = parts.join("");
  var buttons = container.querySelectorAll("button.zc");
  for (var b = 0; b < buttons.length; b++) {
    buttons[b].addEventListener("click", function (event) {
      var target = event.currentTarget;
      onPick(Number(target.dataset.n), Number(target.dataset.k));
    });
  }
}
