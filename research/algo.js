// Shared Meowdoku math, used by the page and tested with node.

// U(n,k): placements of n non-touching cats, one per row/column at most,
// on an (n+k) x (n+k) board, ignoring colours.
function countFree(n, k) {
  const m = n + k;
  const S = 1 << m;
  // dp[mask*(m+1) + (last+1)]
  let dp = new Float64Array(S * (m + 1));
  dp[0] = 1;
  for (let row = 0; row < m; row++) {
    const nx = new Float64Array(S * (m + 1));
    for (let mask = 0; mask < S; mask++) {
      for (let li = 0; li <= m; li++) {
        const v = dp[mask * (m + 1) + li];
        if (v === 0) continue;
        const last = li - 1;
        // empty row
        nx[mask * (m + 1) + 0] += v;
        for (let c = 0; c < m; c++) {
          if (mask & (1 << c)) continue;
          if (last >= 0 && Math.abs(c - last) <= 1) continue;
          const nm = mask | (1 << c);
          nx[nm * (m + 1) + c + 1] += v;
        }
      }
    }
    dp = nx;
  }
  let total = 0;
  for (let mask = 0; mask < S; mask++) {
    if (popcount(mask) !== n) continue;
    for (let li = 0; li <= m; li++) total += dp[mask * (m + 1) + li];
  }
  return total;
}

function popcount(x) {
  let c = 0;
  while (x) { x &= x - 1; c++; }
  return c;
}

// Solutions of a striped board: n vertical bands with the given widths.
function countBands(widths) {
  const n = widths.length;
  let m = 0;
  for (let i = 0; i < n; i++) m += widths[i];
  const S = 1 << m;
  const W = m + 1;
  // state: mask, prevRow+1 (0 = previous column empty), have (cat in current band)
  let dp = new Float64Array(S * W * 2);
  dp[0] = 1;
  let col = 0;
  for (let b = 0; b < n; b++) {
    for (let j = 0; j < widths[b]; j++) {
      const nx = new Float64Array(S * W * 2);
      for (let mask = 0; mask < S; mask++) {
        for (let pi = 0; pi < W; pi++) {
          for (let h = 0; h < 2; h++) {
            const v = dp[(mask * W + pi) * 2 + h];
            if (v === 0) continue;
            nx[(mask * W + 0) * 2 + h] += v;
            if (h === 1) continue;
            const prev = pi - 1;
            for (let r = 0; r < m; r++) {
              if (mask & (1 << r)) continue;
              if (prev >= 0 && Math.abs(r - prev) <= 1) continue;
              nx[((mask | (1 << r)) * W + r + 1) * 2 + 1] += v;
            }
          }
        }
      }
      dp = nx;
      col++;
    }
    // band finished: must have a cat; reset flag
    const nx = new Float64Array(S * W * 2);
    for (let mask = 0; mask < S; mask++) {
      for (let pi = 0; pi < W; pi++) {
        nx[(mask * W + pi) * 2 + 0] = dp[(mask * W + pi) * 2 + 1];
      }
    }
    dp = nx;
  }
  let total = 0;
  for (let i = 0; i < dp.length; i += 2) total += dp[i];
  return total;
}

// Best striped colouring, trying every arrangement of near-equal widths.
function bestBands(n, k) {
  const m = n + k;
  const base = Math.floor(m / n);
  const extra = m - base * n;
  let best = 0;
  let bestW = null;
  const idx = [];
  function choose(start, left) {
    if (left === 0) {
      const w = [];
      for (let i = 0; i < n; i++) w.push(base);
      for (let i = 0; i < idx.length; i++) w[idx[i]]++;
      const v = countBands(w);
      if (v > best) { best = v; bestW = w; }
      return;
    }
    for (let i = start; i < n; i++) { idx.push(i); choose(i + 1, left - 1); idx.pop(); }
  }
  choose(0, extra);
  return { best: best, widths: bestW };
}

if (typeof module !== "undefined") {
  module.exports = { countFree, countBands, bestBands };
}
