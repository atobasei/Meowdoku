# Research scripts

Notation: n colours (cats), k spare rows, board (n+k)×(n+k).
Python scripts need `pip install python-sat`. C programs build with `gcc -O3 -o name name.c`.

| Script | What it does | Example |
| --- | --- | --- |
| `count.py` | Counts cat placements ignoring colours, U(n, k) | `python3 count.py` |
| `algo.js` | Same count in JavaScript, plus exact counts for striped boards | `node -e "console.log(require('./algo.js').bestBands(3,1))"` |
| `maxsol.c` | Tries every connected colouring of a small board and reports the most solutions | `./maxsol 2 4` (2 cats, 4×4) |
| `unique.py` | SAT search: is there an (n+k)×(n+k) board with exactly one solution? Optional third argument = smallest allowed region | `python3 unique.py 4 2` |
| `enumfilter.c` | Lists placements passing the spare-square guard test from the spare-row limit proof | `./enumfilter 7 3 > p73.txt` |
| `filtered.py`, `satreps.py`, `seeded.py` | SAT-check only the placements that pass that test (seeded.py also forbids one- and two-cat moves up front) | `python3 seeded.py 7 3 p73.txt` |
| `sample.py` | Random sampling of intended solutions (finds examples, proves nothing) | `python3 sample.py 6 3 600` |
| `deduce.py` | Solves boards with human-style rules and reports which rules were needed | `python3 deduce.py` |
| `seedcloud.c` | Counts the solutions of random boards (same generator as the lab) for each n and k; feeds the 3D page | `./seedcloud 10 4 200 2000000000 > cloud.json` |
| `multi.py` | Finds the 5×5 example where one cat can sit in two rows | `python3 multi.py` |

The SAT search fixes an intended solution (one per symmetry class) and asks for a colouring
with connected regions where it is the only solution. Each time the solver's colouring has a
second solution or a split region, that case is forbidden and it tries again. "Impossible"
means every intended solution was ruled out.
