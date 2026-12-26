# Meowdoku lab

An interactive visualizer and a set of research scripts for the math behind Meowdoku,
the puzzle where you place one cat per colour region so that no two cats share a row
or a column, and no two cats touch (not even diagonally).

The site is plain HTML, CSS and JavaScript with no build step. Open `index.html` in a
browser, or serve the folder with any static server.

## What the site shows

| Page | What it is |
| --- | --- |
| The game | The rules, and the questions to explore |
| Playground | Sliders for board size and cats, a region painter, a unique-board generator, step-by-step deduction, a live chart |
| Induction | An animated way to grow a board one ring at a time: pick a free corner, spin it to the bottom-right, grow |
| Solution space | Solution-count graphs with sliders, and a zone map of every board size (click a square to load it into the playground) |
| 3D solution space | `solution-space.html`: cats, spare rows and solution count (log scale) as a rotatable surface |

The Colours and cats button picks the region palette (or custom colours) and the pixel-art cat coats.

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
| `research/` | The Python, C and JavaScript used to compute the counts and boards |

## Hosting on GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes the repository root on every
push to `main`. In the repository settings, under Pages, set the source to
"GitHub Actions" once.
