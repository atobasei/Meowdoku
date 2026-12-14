# Meowdoku: findings

Notation: n colours (cats), k spare rows, so the board is (n+k)×(n+k).
Rules: exactly one cat per colour, at most one cat per row and per column, no two cats
touch (including diagonally), colour regions are connected.

## Summary

| Question | Answer |
| --- | --- |
| Fewer rows than cats? | Always 0 solutions (pigeonhole). |
| Smallest unique board, 0 spare rows | 4 cats on 4×4 (2×2 and 3×3 have no legal placements at all) |
| Smallest unique board, 1 spare row | 3 cats on 4×4 (2 cats on 3×3 is impossible) |
| Smallest unique board, 2 spare rows | 4 cats on 6×6 (3 cats on 5×5 is impossible) |
| 3 spare rows | No unique board up to 6 cats on 9×9; open beyond |
| 4 or more spare rows | Never unique, for any n (proof below) |
| Most solutions, no colours | U(n, k), exact; for k = 0 it is OEIS A002464: 1, 0, 0, 2, 14, 90, 646, … |
| Most solutions over colourings | Stripes were optimal in every board checked exhaustively (conjecture) |
| Unique with a spare row and no one-square colours? | Yes: 3 cats on 4×4 (regions ≥ 2), 4 on 5×5 and 5 on 6×6 (regions ≥ 3) |

## Pigeonhole

Each row holds at most one cat, so n − k rows seat at most n − k cats. Rotating the
board swaps rows and columns, so the same holds for columns.

## Induction: unique boards grow

**Theorem.** Fix k. If an (n+k)×(n+k) board with n colours has exactly one solution, so
does some (n+1+k)×(n+1+k) board with n+1 colours.

1. At most two corners hold cats (two corners on one side share a row or column), so a free corner exists.
2. Add a row and a column along the two sides that meet at that corner.
3. The new corner square gets a new colour by itself. Every other new square copies the colour next to it, so regions stay connected.
4. The new colour is one square, so its cat is forced there, and it takes the whole new row and column.
5. Its only old neighbour is the old corner, which held no cat.
6. The old colours now see the old board minus that corner. Their arrangements are old solutions avoiding the corner, and the one old solution does avoid it. So exactly one solution remains. ∎

## The spare-row limit

**Theorem.** No board with k ≥ 4 spare rows has exactly one solution.

Call a square exposed if it is in a spare row and a spare column. If no cat touches an
exposed square, the cat of that square's colour can move there, a second solution. A cat
touching it cannot share its row or column (both are spare), so it touches diagonally from
the row just above or below. Each of those rows holds at most one cat, covering at most 2
squares of the spare row. So k ≤ 4.

For k = 4, with spare columns g1 < g2 < g3 < g4, each spare row needs two guards covering
two spare columns each, two apart with an occupied column between. The only split is
{g1, g1+2} and {g3, g3+2}, so the guards always sit in columns g1+1 and g3+1. One cat per
column, and one cat neighbours at most two rows, so the guards serve at most two spare rows. ∎

## Counting

Ignoring colours and touching: C(n+k, n)² · n!. Ignoring colours only: U(n, k), computed
by dynamic programming. The best striped colouring (one band of columns per colour, widths
as equal as possible) matched the exhaustive maximum on 2 cats on 3×3, 4×4 and 5×5, 3 cats
on 4×4 and 4 cats on 4×4 (8, 42, 112, 24 and 2 solutions).

## Solving by logic with spare rows

A spare row removes the row and column counting rules, because a row may stay empty.
What remains: a colour with one open square; confinement (j colours inside j rows own
those rows, which still holds); wipeout (X a square whose cat would empty another colour).

| Board | Solved by those rules? |
| --- | --- |
| 3 cats on 4×4, regions ≥ 2 | Yes |
| 4 cats on 5×5, regions ≥ 3 | Needs one two-move lookahead (a short contradiction), then the simple rules finish |
| 5 cats on 6×6, regions ≥ 3 | Yes |

Uniqueness guarantees one answer, not an easy route to it. Spare rows shrink the player's
toolkit, so some unique boards need lookahead.
