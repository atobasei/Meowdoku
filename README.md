# Meowdoku lab

An interactive visualizer and a set of research scripts for the math behind Meowdoku,
the puzzle where you place one cat per colour region so that no two cats share a row
or a column, and no two cats touch (not even diagonally).

The site is plain HTML, CSS and JavaScript with no build step. Open `index.html` in a
browser, or serve the folder with any static server.

## What the site shows

| Chapter | What it covers |
| --- | --- |
| The one rule | Why exactly one solution forces one cat per row and column |
| Too few rows | Pigeonhole: fewer rows than cats means zero solutions |
| One row too many | A spare row lets a cat wander between two rows |
| Unique anyway | 3 cats on 4×4 with a unique solution |
| Induction | The growth proof, animated: pick a free corner, spin it to the bottom-right, grow |
| Two extra rows | 4 cats on 6×6, the smallest unique board with two spare rows |
| The spare-row limit | Why 4 or more spare rows can never give a unique board |
| No single squares | Unique boards with a spare row and no one-square colours |
| Playground | Sliders, a region painter, a unique-board generator, step-by-step deduction, a live chart |

`solution-space.html` is a rotatable 3D view of the whole solution space: cats, spare
rows and solution count (log scale), with a cloud of 200 random boards per size, their
median as a coloured surface, and the no-colour maximum as a glass sheet.

Below the chapters: solution-count graphs with sliders, and a zone map of every board
size (click a square to load it into the playground). The Colours and cats button picks
the region palette (or custom colours) and the pixel-art cat coats.

## Code layout

| File | Purpose |
| --- | --- |
| `index.html`, `style.css` | Page structure and styles |
| `js/data.js` | Counts, example boards, palettes, the cat sprite and coats |
| `js/solver.js` | Solution counting, board generation, rotation, the induction step |
| `js/deduce.js` | Human-style deduction rules, one step at a time |
| `js/sprites.js` | Turns the pixel sprite into SVG |
| `js/board.js` | Draws a board and spins it |
| `js/charts.js` | Log-scale line charts and the zone map |
| `js/app.js` | Chapters, playground and settings |
| `solution-space.html`, `js/space.js` | The 3D solution space (three.js) |
| `js/cloud-data.js` | Solution counts of the random boards behind the 3D cloud |
| `research/` | The Python, C and JavaScript used to find and check every result |
| `docs/findings.md` | The results, with proofs |

## Hosting on GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes the repository root on every
push to `main`. In the repository settings, under Pages, set the source to
"GitHub Actions" once.
