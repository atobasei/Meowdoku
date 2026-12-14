# Search for (n+k)x(n+k) Meowdoku boards with n colours and exactly one solution.
# Rules: exactly one cat per colour, at most one cat per row and per column,
# no two cats touch (including diagonally). Colour regions must be connected.
#
# Method: fix the intended solution S (one per symmetry class), then ask a SAT
# solver for a colouring. Counter-example guided: whenever the colouring has a
# second solution T, add a clause forbidding that exact colouring of T's cells;
# whenever a region is disconnected, add a connectivity cut. Repeat.
import sys
import json
import itertools
from pysat.solvers import Cadical153
from pysat.card import CardEnc, EncType
from pysat.formula import IDPool


def touches(a, b):
    if abs(a[0] - b[0]) <= 1 and abs(a[1] - b[1]) <= 1:
        return True
    return False


def compatible(a, b):
    if a[0] == b[0]:
        return False
    if a[1] == b[1]:
        return False
    if touches(a, b):
        return False
    return True


def all_placements(n, m):
    # every set of n mutually compatible cells (sorted by row)
    result = []

    def go(row, chosen):
        if len(chosen) == n:
            result.append(tuple(chosen))
            return
        if m - row < n - len(chosen):
            return
        go(row + 1, chosen)
        for c in range(m):
            cell = (row, c)
            ok = True
            for other in chosen:
                if not compatible(cell, other):
                    ok = False
                    break
            if ok:
                chosen.append(cell)
                go(row + 1, chosen)
                chosen.pop()

    go(0, [])
    return result


def symmetries(m):
    maps = []
    for t in range(8):
        def f(cell, t=t):
            r, c = cell
            if t & 4:
                r, c = c, r
            if t & 1:
                r = m - 1 - r
            if t & 2:
                c = m - 1 - c
            return (r, c)
        maps.append(f)
    return maps


def canonical(placement, m):
    best = None
    for f in symmetries(m):
        img = tuple(sorted(f(cell) for cell in placement))
        if best is None or img < best:
            best = img
    return best


def solutions_of(colouring, n, m, limit=50):
    # colouring: dict cell -> colour. Return list of solutions (tuple of cells by colour)
    cells_by_colour = []
    for c in range(n):
        cells_by_colour.append([cell for cell, col in colouring.items() if col == c])
    order = sorted(range(n), key=lambda c: len(cells_by_colour[c]))
    found = []

    def go(i, chosen):
        if len(found) >= limit:
            return
        if i == n:
            sol = [None] * n
            for idx in range(n):
                sol[order[idx]] = chosen[idx]
            found.append(tuple(sol))
            return
        for cell in cells_by_colour[order[i]]:
            ok = True
            for other in chosen:
                if not compatible(cell, other):
                    ok = False
                    break
            if ok:
                chosen.append(cell)
                go(i + 1, chosen)
                chosen.pop()

    go(0, [])
    return found


def neighbours4(cell, m):
    r, c = cell
    out = []
    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        rr = r + dr
        cc = c + dc
        if 0 <= rr < m and 0 <= cc < m:
            out.append((rr, cc))
    return out


def components(colouring, colour, m):
    cells = set(cell for cell, col in colouring.items() if col == colour)
    comps = []
    seen = set()
    for start in cells:
        if start in seen:
            continue
        comp = set([start])
        stack = [start]
        seen.add(start)
        while stack:
            cur = stack.pop()
            for nb in neighbours4(cur, m):
                if nb in cells and nb not in seen:
                    seen.add(nb)
                    comp.add(nb)
                    stack.append(nb)
        comps.append(comp)
    return comps


def try_solution(S, n, m, min_size=1, max_iter=4000):
    pool = IDPool()
    cells = [(r, c) for r in range(m) for c in range(m)]

    def x(cell, col):
        return pool.id(("x", cell, col))

    solver = Cadical153()
    for cell in cells:
        lits = [x(cell, col) for col in range(n)]
        enc = CardEnc.equals(lits=lits, bound=1, vpool=pool, encoding=EncType.pairwise)
        for cl in enc.clauses:
            solver.add_clause(cl)
    for col in range(n):
        solver.add_clause([x(S[col], col)])
    if min_size > 1:
        for col in range(n):
            lits = [x(cell, col) for cell in cells]
            enc = CardEnc.atleast(lits=lits, bound=min_size, vpool=pool, encoding=EncType.seqcounter)
            for cl in enc.clauses:
                solver.add_clause(cl)
    # cheap symmetry-free pruning: a cell sharing nothing with S still needs a colour,
    # nothing else to add up front.
    for it in range(max_iter):
        if not solver.solve():
            solver.delete()
            return None
        model = set(l for l in solver.get_model() if l > 0)
        colouring = {}
        for cell in cells:
            for col in range(n):
                if x(cell, col) in model:
                    colouring[cell] = col
        added = False
        # connectivity cuts
        for col in range(n):
            comps = components(colouring, col, m)
            if len(comps) > 1:
                for comp in comps:
                    if S[col] in comp:
                        continue
                    boundary = set()
                    for v in comp:
                        for nb in neighbours4(v, m):
                            if nb not in comp:
                                boundary.add(nb)
                    clause = [-x(v, col) for v in comp] + [x(u, col) for u in boundary]
                    solver.add_clause(clause)
                    added = True
        # extra solutions
        sols = solutions_of(colouring, n, m)
        for T in sols:
            if tuple(T) == tuple(S):
                continue
            solver.add_clause([-x(T[col], col) for col in range(n)])
            added = True
        if not added:
            solver.delete()
            return colouring
    solver.delete()
    return "timeout"


def search(n, k, min_size=1, max_S=None):
    m = n + k
    placements = all_placements(n, m)
    reps = sorted(set(canonical(p, m) for p in placements))
    timeouts = 0
    for i, S in enumerate(reps):
        if max_S is not None and i >= max_S:
            break
        res = try_solution(S, n, m, min_size)
        if res == "timeout":
            timeouts += 1
            continue
        if res is not None:
            return {"found": True, "S": S, "colouring": res, "checked": i + 1, "of": len(reps)}
    return {"found": False, "checked": len(reps), "of": len(reps), "timeouts": timeouts}


def grid_string(colouring, m, S):
    letters = "ABCDEFGHIJKLMNOP"
    lines = []
    for r in range(m):
        line = ""
        for c in range(m):
            ch = letters[colouring[(r, c)]]
            if (r, c) in S:
                ch = ch.lower()
            line += ch
        lines.append(line)
    return "\n".join(lines)


if __name__ == "__main__":
    n = int(sys.argv[1])
    k = int(sys.argv[2])
    min_size = int(sys.argv[3]) if len(sys.argv) > 3 else 1
    res = search(n, k, min_size)
    m = n + k
    if res["found"]:
        print("n=%d k=%d min_region=%d FOUND (rep %d of %d)" % (n, k, min_size, res["checked"], res["of"]))
        print(grid_string(res["colouring"], m, res["S"]))
        rows = []
        for r in range(m):
            rows.append([res["colouring"][(r, c)] for c in range(m)])
        print("JSON", json.dumps({"n": n, "k": k, "grid": rows, "sol": res["S"]}))
    else:
        print("n=%d k=%d min_region=%d NONE (checked %d reps, timeouts %d)" % (n, k, min_size, res["checked"], res.get("timeouts", 0)))
