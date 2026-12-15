// Meowdoku solution space: a rotatable 3D chart.
//   x axis: cats n (1 to 10)
//   z axis: spare rows k (-3 to 4); negative k means fewer rows than cats
//   y axis: number of solutions, log scale; zero sits on a floor below 1
// Needs three.js r128 + OrbitControls, js/data.js and js/cloud-data.js (CLOUD_DATA).

var MIN_K = -3;
var MAX_K = 4;
var MAX_N = 10;
var HEIGHT_PER_DECADE = 0.5;
var FLOOR_Y = -0.6;

var canvas = document.getElementById("scene");
var stage = document.getElementById("stage");

function xOf(n) {
  return (n - 5.5) * 1.0;
}
function zOf(k) {
  // larger k sits further from the starting camera
  return -(k - 0.5) * 1.2;
}
function yOf(count) {
  if (count === null || count === undefined || count <= 0) {
    return FLOOR_Y;
  }
  return Math.log10(count) * HEIGHT_PER_DECADE;
}

// ------------------------------------------------------------ colours

var RAMP = [
  [0.0, [0.27, 0.0, 0.33]],
  [0.25, [0.23, 0.32, 0.55]],
  [0.5, [0.13, 0.57, 0.55]],
  [0.75, [0.37, 0.79, 0.38]],
  [1.0, [0.99, 0.91, 0.15]]
];
var TOP_Y = 12.2 * HEIGHT_PER_DECADE;

function rampColour(y) {
  var t = (y - 0) / TOP_Y;
  if (t < 0) {
    t = 0;
  }
  if (t > 1) {
    t = 1;
  }
  for (var i = 0; i < RAMP.length - 1; i++) {
    var a = RAMP[i];
    var b = RAMP[i + 1];
    if (t <= b[0]) {
      var f = (t - a[0]) / (b[0] - a[0]);
      return new THREE.Color(
        a[1][0] + (b[1][0] - a[1][0]) * f,
        a[1][1] + (b[1][1] - a[1][1]) * f,
        a[1][2] + (b[1][2] - a[1][2]) * f
      );
    }
  }
  var last = RAMP[RAMP.length - 1][1];
  return new THREE.Color(last[0], last[1], last[2]);
}

function rampCss() {
  var stops = [];
  for (var i = 0; i < RAMP.length; i++) {
    var c = RAMP[i][1];
    stops.push("rgb(" + Math.round(c[0] * 255) + "," + Math.round(c[1] * 255) + "," + Math.round(c[2] * 255) + ") " + (RAMP[i][0] * 100) + "%");
  }
  return "linear-gradient(90deg," + stops.join(",") + ")";
}

// ------------------------------------------------------------ statistics per column

function sortedCopy(list) {
  var copy = list.slice();
  copy.sort(function (a, b) {
    return a - b;
  });
  return copy;
}

function quantile(sorted, q) {
  var index = Math.floor(q * (sorted.length - 1));
  return sorted[index];
}

var columns = {};

function columnKey(n, k) {
  return n + "," + k;
}

function buildColumns() {
  for (var i = 0; i < CLOUD_DATA.length; i++) {
    var entry = CLOUD_DATA[i];
    var sorted = sortedCopy(entry.counts);
    var zeros = 0;
    var ones = 0;
    for (var j = 0; j < sorted.length; j++) {
      if (sorted[j] === 0) {
        zeros++;
      }
      if (sorted[j] === 1) {
        ones++;
      }
    }
    columns[columnKey(entry.n, entry.k)] = {
      n: entry.n,
      k: entry.k,
      counts: entry.counts,
      median: quantile(sorted, 0.5),
      low: quantile(sorted, 0.25),
      high: quantile(sorted, 0.75),
      max: sorted[sorted.length - 1],
      zeroShare: zeros / sorted.length,
      uniqueShare: ones / sorted.length,
      seeds: sorted.length
    };
  }
}

function medianAt(n, k) {
  if (k < 0) {
    return 0;
  }
  var column = columns[columnKey(n, k)];
  if (!column) {
    return null;
  }
  return column.median;
}

function ceilingAt(n, k) {
  if (k < 0) {
    return 0;
  }
  return FREE_COUNTS[k][n - 1];
}

// ------------------------------------------------------------ scene

var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
var scene = new THREE.Scene();
var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
var START_CAMERA = new THREE.Vector3(10.5, 7.5, 13.5);
var START_TARGET = new THREE.Vector3(0, 1.6, 0);
camera.position.copy(START_CAMERA);
var controls = new THREE.OrbitControls(camera, canvas);
controls.target.copy(START_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 6;
controls.maxDistance = 40;
controls.maxPolarAngle = Math.PI * 0.49;
controls.autoRotateSpeed = 0.8;

scene.add(new THREE.AmbientLight(0xffffff, 0.55));
var sun = new THREE.DirectionalLight(0xffffff, 0.75);
sun.position.set(6, 12, 8);
scene.add(sun);

// text labels drawn on a canvas and shown as sprites that always face the camera
function makeLabel(text, height, colour, weight) {
  var pad = 8;
  var fontSize = 64;
  var measure = document.createElement("canvas").getContext("2d");
  var font = (weight || 600) + " " + fontSize + "px Fredoka, Nunito, sans-serif";
  measure.font = font;
  var width = Math.ceil(measure.measureText(text).width) + pad * 2;
  var paper = document.createElement("canvas");
  paper.width = width;
  paper.height = fontSize + pad * 2;
  var ctx = paper.getContext("2d");
  ctx.font = font;
  ctx.fillStyle = colour || "#f1eef5";
  ctx.textBaseline = "middle";
  ctx.fillText(text, pad, paper.height / 2);
  var texture = new THREE.CanvasTexture(paper);
  texture.minFilter = THREE.LinearFilter;
  var material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
  var sprite = new THREE.Sprite(material);
  sprite.scale.set(height * paper.width / paper.height, height, 1);
  return sprite;
}

function addLine(points, colour, opacity, group) {
  var geometry = new THREE.BufferGeometry().setFromPoints(points);
  var material = new THREE.LineBasicMaterial({ color: colour, transparent: true, opacity: opacity });
  var line = new THREE.Line(geometry, material);
  group.add(line);
  return line;
}

var frame = new THREE.Group();
scene.add(frame);

function buildFrame() {
  var x0 = xOf(0.5);
  var x1 = xOf(MAX_N + 0.5);
  var zFront = zOf(MIN_K - 0.5);
  var zZero = zOf(-0.5);
  var zBack = zOf(MAX_K + 0.5);

  // dark floor where k < 0: no solutions possible
  var darkGeometry = new THREE.PlaneGeometry(x1 - x0, zFront - zZero);
  var dark = new THREE.Mesh(darkGeometry, new THREE.MeshBasicMaterial({ color: 0x050409, transparent: true, opacity: 0.92 }));
  dark.rotation.x = -Math.PI / 2;
  dark.position.set((x0 + x1) / 2, FLOOR_Y - 0.01, (zFront + zZero) / 2);
  frame.add(dark);
  var darkLabel = makeLabel("fewer rows than cats: no solutions", 0.34, "#8f88a6", 600);
  darkLabel.position.set((x0 + x1) / 2, FLOOR_Y + 0.25, (zFront + zZero) / 2);
  frame.add(darkLabel);

  // the zero line between the dark floor and the rest
  addLine([new THREE.Vector3(x0, FLOOR_Y, zZero), new THREE.Vector3(x1, FLOOR_Y, zZero)], 0xff5a4e, 0.9, frame);

  // floor for k >= 0
  var floorGeometry = new THREE.PlaneGeometry(x1 - x0, zZero - zBack);
  var floor = new THREE.Mesh(floorGeometry, new THREE.MeshBasicMaterial({ color: 0x1a1726, transparent: true, opacity: 0.85 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set((x0 + x1) / 2, FLOOR_Y - 0.01, (zZero + zBack) / 2);
  frame.add(floor);

  // back and left walls: one line per hundredfold of solutions
  var wallTop = TOP_Y + 0.2;
  for (var power = 0; power <= 12; power += 2) {
    var y = power * HEIGHT_PER_DECADE;
    addLine([new THREE.Vector3(x0, y, zBack), new THREE.Vector3(x1, y, zBack)], 0x3a3550, 0.55, frame);
    addLine([new THREE.Vector3(x0, y, zFront), new THREE.Vector3(x0, y, zBack)], 0x3a3550, 0.55, frame);
    var text = "10" + superscriptText(power);
    if (power === 0) {
      text = "1";
    }
    var tick = makeLabel(text, 0.32, "#a9a3b8", 600);
    tick.position.set(x0 - 0.45, y, zBack);
    frame.add(tick);
  }
  var zeroTick = makeLabel("0", 0.32, "#a9a3b8", 600);
  zeroTick.position.set(x0 - 0.45, FLOOR_Y, zBack);
  frame.add(zeroTick);
  addLine([new THREE.Vector3(x0, FLOOR_Y, zBack), new THREE.Vector3(x0, wallTop, zBack)], 0x6a6385, 0.9, frame);
  var yTitle = makeLabel("solutions", 0.42, "#f1eef5", 600);
  yTitle.position.set(x0 - 0.2, wallTop + 0.45, zBack);
  frame.add(yTitle);

  // n labels along the front edge
  for (var n2 = 1; n2 <= MAX_N; n2++) {
    var nLabel = makeLabel(String(n2), 0.36, "#f1eef5", 600);
    nLabel.position.set(xOf(n2), FLOOR_Y, zFront + 0.45);
    frame.add(nLabel);
  }
  var nTitle = makeLabel("cats n", 0.44, "#f1eef5", 600);
  nTitle.position.set(0, FLOOR_Y - 0.1, zFront + 1.1);
  frame.add(nTitle);

  // k labels along the right edge
  for (var k2 = MIN_K; k2 <= MAX_K; k2++) {
    var kText = String(k2);
    if (k2 < 0) {
      kText = "−" + (-k2);
    }
    var kLabel = makeLabel(kText, 0.36, k2 < 0 ? "#8f88a6" : "#f1eef5", 600);
    kLabel.position.set(x1 + 0.45, FLOOR_Y, zOf(k2));
    frame.add(kLabel);
  }
  var kTitle = makeLabel("spare rows k", 0.44, "#f1eef5", 600);
  kTitle.position.set(x1 + 1.5, FLOOR_Y - 0.1, zOf(0.5));
  frame.add(kTitle);
}

function superscriptText(power) {
  var digits = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  var text = String(power);
  var out = "";
  for (var i = 0; i < text.length; i++) {
    out += digits.charAt(Number(text.charAt(i)));
  }
  return out;
}

// Catmull-Rom interpolation between p1 and p2 (t from 0 to 1).
function catmullRom(p0, p1, p2, p3, t) {
  var t2 = t * t;
  var t3 = t2 * t;
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3);
}

function clampIndex(i, count) {
  if (i < 0) {
    return 0;
  }
  if (i > count - 1) {
    return count - 1;
  }
  return i;
}

// Smooth height at a fractional grid position (u along n, v along k).
// The result is kept between the lowest and highest of the four nearest grid points,
// so cliffs (like the drop to the zero floor) do not ripple.
function smoothHeight(heights, u, v) {
  var rows = heights.length;
  var cols = heights[0].length;
  var c1 = Math.floor(u);
  var r1 = Math.floor(v);
  if (c1 > cols - 2) {
    c1 = cols - 2;
  }
  if (r1 > rows - 2) {
    r1 = rows - 2;
  }
  var tu = u - c1;
  var tv = v - r1;
  var across = [];
  for (var dr = -1; dr <= 2; dr++) {
    var row = heights[clampIndex(r1 + dr, rows)];
    across.push(catmullRom(
      row[clampIndex(c1 - 1, cols)], row[c1], row[clampIndex(c1 + 1, cols)], row[clampIndex(c1 + 2, cols)], tu
    ));
  }
  var value = catmullRom(across[0], across[1], across[2], across[3], tv);
  var corners = [heights[r1][c1], heights[r1][c1 + 1], heights[r1 + 1][c1], heights[r1 + 1][c1 + 1]];
  var low = Math.min.apply(null, corners);
  var high = Math.max.apply(null, corners);
  if (value < low) {
    value = low;
  }
  if (value > high) {
    value = high;
  }
  return value;
}

// A smooth surface over the (n, k) grid, heights from valueAt(n, k),
// with STEPS subdivisions per grid cell so colour flows continuously.
var STEPS = 10;

// firstK: the lowest k the surface covers
function buildSurface(valueAt, material, colourByHeight, firstK) {
  var cols = MAX_N;
  var rows = MAX_K - firstK + 1;
  var heights = [];
  for (var r = 0; r < rows; r++) {
    var line = [];
    for (var c = 0; c < cols; c++) {
      line.push(yOf(valueAt(c + 1, firstK + r)));
    }
    heights.push(line);
  }
  var across = (cols - 1) * STEPS + 1;
  var deep = (rows - 1) * STEPS + 1;
  var positions = [];
  var colours = [];
  var indices = [];
  var dark = new THREE.Color(0.06, 0.055, 0.1);
  for (var j = 0; j < deep; j++) {
    var v = j / STEPS;
    var k = firstK + v;
    for (var i = 0; i < across; i++) {
      var u = i / STEPS;
      var y = smoothHeight(heights, u, v);
      positions.push(xOf(1 + u), y, zOf(k));
      var colour;
      if (k < -0.5 || y <= FLOOR_Y + 0.02) {
        colour = dark;
      } else if (y < 0) {
        // between the zero floor and one solution: fade up from dark
        colour = dark.clone().lerp(rampColour(0), (y - FLOOR_Y) / (0 - FLOOR_Y));
      } else {
        colour = rampColour(y);
      }
      colours.push(colour.r, colour.g, colour.b);
    }
  }
  for (var j2 = 0; j2 < deep - 1; j2++) {
    for (var i2 = 0; i2 < across - 1; i2++) {
      var a = j2 * across + i2;
      var b = a + 1;
      var d = a + across;
      var e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }
  var geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  if (colourByHeight) {
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  }
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material);
}

function catWord(n) {
  if (n === 1) {
    return "1 cat";
  }
  return n + " cats";
}

var medianGroup = new THREE.Group();
var ceilingGroup = new THREE.Group();
var stripesGroup = new THREE.Group();
var cloudGroup = new THREE.Group();
scene.add(medianGroup);
scene.add(ceilingGroup);
scene.add(stripesGroup);
scene.add(cloudGroup);

function buildLayers() {
  var medianMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.05, transparent: true, opacity: 0.92 });
  medianGroup.add(buildSurface(medianAt, medianMaterial, true, MIN_K));

  var glass = new THREE.MeshStandardMaterial({ color: 0xcfd8ff, side: THREE.DoubleSide, transparent: true, opacity: 0.16, roughness: 0.2, depthWrite: false });
  ceilingGroup.add(buildSurface(ceilingAt, glass, false, 0));

  // best striped colouring, one dashed line per k
  for (var k = 0; k <= MAX_K; k++) {
    var points = [];
    for (var n = 1; n <= MAX_N; n++) {
      var value = STRIPE_COUNTS[k][n - 1];
      if (value === undefined) {
        continue;
      }
      points.push(new THREE.Vector3(xOf(n), yOf(value), zOf(k)));
    }
    var geometry = new THREE.BufferGeometry().setFromPoints(points);
    var line = new THREE.Line(geometry, new THREE.LineDashedMaterial({ color: 0xffb36b, dashSize: 0.18, gapSize: 0.12 }));
    line.computeLineDistances();
    stripesGroup.add(line);
  }
  stripesGroup.visible = false;

  buildCloud();
}

// a soft round dot texture for the cloud
function dotTexture() {
  var paper = document.createElement("canvas");
  paper.width = 64;
  paper.height = 64;
  var ctx = paper.getContext("2d");
  var glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(0.35, "rgba(255,255,255,0.8)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(paper);
}

// deterministic jitter so the cloud looks the same on every load
var jitterState = 12345;
function jitter() {
  jitterState = (jitterState * 1103515245 + 12345) & 0x7fffffff;
  return jitterState / 0x7fffffff;
}

function buildCloud() {
  var texture = dotTexture();
  var positions = [];
  var colours = [];
  var uniquePositions = [];
  for (var i = 0; i < CLOUD_DATA.length; i++) {
    var entry = CLOUD_DATA[i];
    for (var s = 0; s < entry.counts.length; s++) {
      var count = entry.counts[s];
      // spread dots in a small disc around the column so density shows
      var angle = jitter() * Math.PI * 2;
      var radius = Math.sqrt(jitter()) * 0.42;
      var x = xOf(entry.n) + Math.cos(angle) * radius;
      var z = zOf(entry.k) + Math.sin(angle) * radius;
      var y = yOf(count);
      if (count === 0) {
        y = FLOOR_Y + 0.03 + jitter() * 0.06;
      }
      if (count === 1) {
        uniquePositions.push(x, y, z);
        continue;
      }
      positions.push(x, y, z);
      var colour;
      if (count === 0) {
        colour = new THREE.Color(0.35, 0.32, 0.45);
      } else {
        colour = rampColour(y);
      }
      colours.push(colour.r, colour.g, colour.b);
    }
  }
  var geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  var material = new THREE.PointsMaterial({ size: 0.16, map: texture, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  cloudGroup.add(new THREE.Points(geometry, material));

  var uniqueGeometry = new THREE.BufferGeometry();
  uniqueGeometry.setAttribute("position", new THREE.Float32BufferAttribute(uniquePositions, 3));
  var uniqueMaterial = new THREE.PointsMaterial({ size: 0.2, map: texture, color: 0xff5a4e, transparent: true, depthWrite: false, sizeAttenuation: true });
  cloudGroup.add(new THREE.Points(uniqueGeometry, uniqueMaterial));
}

// ------------------------------------------------------------ hover readout

var marker = new THREE.Group();
scene.add(marker);
var markerLine = null;
var markerRing = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.4, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
markerRing.rotation.x = -Math.PI / 2;
marker.add(markerRing);
marker.visible = false;

var hovered = null;

// research/seedcloud.c stops counting at this many solutions
var COUNT_CAP = 2000000000;

function formatCount(value) {
  if (value === null || value === undefined) {
    return "not computed";
  }
  if (value >= COUNT_CAP) {
    return "at least " + value.toLocaleString("en-US");
  }
  return value.toLocaleString("en-US");
}

function percent(share) {
  return Math.round(share * 100) + "%";
}

function showReadout(n, k) {
  var title = document.getElementById("roTitle");
  var list = document.getElementById("roList");
  var size = n + k;
  if (k < 0) {
    title.textContent = catWord(n) + ", " + (size > 0 ? size + "×" + size : "no") + " board";
    list.innerHTML = "<dt>Rows</dt><dd>" + Math.max(size, 0) + " for " + catWord(n) + "</dd><dt>Solutions</dt><dd>0, always</dd><dt>Why</dt><dd>pigeonhole</dd>";
    return;
  }
  var column = columns[columnKey(n, k)];
  title.textContent = catWord(n) + " on " + size + "×" + size;
  var rows = [];
  rows.push(["Spare rows", String(k)]);
  if (column) {
    rows.push(["Median board", formatCount(column.median)]);
    rows.push(["Middle half", formatCount(column.low) + " to " + formatCount(column.high)]);
    rows.push(["Luckiest board", formatCount(column.max)]);
    rows.push(["No solution", percent(column.zeroShare)]);
    rows.push(["Exactly one", percent(column.uniqueShare)]);
  }
  rows.push(["Most possible", formatCount(ceilingAt(n, k))]);
  var stripes = STRIPE_COUNTS[k][n - 1];
  if (stripes !== undefined) {
    rows.push(["Best stripes", formatCount(stripes)]);
  }
  var html = "";
  for (var i = 0; i < rows.length; i++) {
    html += "<dt>" + rows[i][0] + "</dt><dd>" + rows[i][1] + "</dd>";
  }
  if (column) {
    html += "<dt>Sample</dt><dd>" + column.seeds + " random boards</dd>";
  }
  list.innerHTML = html;
}

function placeMarker(n, k) {
  var x = xOf(n);
  var z = zOf(k);
  var top = Math.max(yOf(ceilingAt(n, k)), yOf(medianAt(n, k))) + 0.3;
  if (markerLine) {
    marker.remove(markerLine);
  }
  markerLine = addLine([new THREE.Vector3(x, FLOOR_Y, z), new THREE.Vector3(x, top, z)], 0xffffff, 0.5, marker);
  markerRing.position.set(x, yOf(medianAt(n, k)) + 0.02, z);
  marker.visible = true;
}

function onPointerMove(event) {
  var rect = canvas.getBoundingClientRect();
  var px = event.clientX - rect.left;
  var py = event.clientY - rect.top;
  var best = null;
  var bestDistance = 60;
  var projected = new THREE.Vector3();
  for (var k = MIN_K; k <= MAX_K; k++) {
    for (var n = 1; n <= MAX_N; n++) {
      // test both the floor point and the median point of each column
      var heights = [FLOOR_Y, yOf(medianAt(n, k))];
      for (var h = 0; h < heights.length; h++) {
        projected.set(xOf(n), heights[h], zOf(k));
        projected.project(camera);
        var sx = (projected.x + 1) / 2 * rect.width;
        var sy = (1 - projected.y) / 2 * rect.height;
        var distance = Math.hypot(sx - px, sy - py);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = { n: n, k: k };
        }
      }
    }
  }
  if (best === null) {
    return;
  }
  if (hovered && hovered.n === best.n && hovered.k === best.k) {
    return;
  }
  hovered = best;
  showReadout(best.n, best.k);
  placeMarker(best.n, best.k);
}

// ------------------------------------------------------------ controls and loop

function wireToggle(id, group) {
  var button = document.getElementById(id);
  button.addEventListener("click", function () {
    group.visible = !group.visible;
    button.classList.toggle("on", group.visible);
  });
}

function resize() {
  var width = stage.clientWidth;
  var height = stage.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function loop() {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

function start() {
  buildColumns();
  buildFrame();
  buildLayers();
  document.getElementById("ramp").style.background = rampCss();
  wireToggle("tCloud", cloudGroup);
  wireToggle("tMedian", medianGroup);
  wireToggle("tCeiling", ceilingGroup);
  wireToggle("tStripes", stripesGroup);
  var spin = document.getElementById("tSpin");
  spin.addEventListener("click", function () {
    controls.autoRotate = !controls.autoRotate;
    spin.classList.toggle("on", controls.autoRotate);
  });
  document.getElementById("tReset").addEventListener("click", function () {
    camera.position.copy(START_CAMERA);
    controls.target.copy(START_TARGET);
    controls.update();
  });
  canvas.addEventListener("pointermove", onPointerMove);
  var watcher = new ResizeObserver(resize);
  watcher.observe(stage);
  resize();
  document.getElementById("loading").remove();
  showReadout(5, 1);
  placeMarker(5, 1);
  loop();
}

start();
