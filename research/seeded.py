# Like unique.try_solution, but first forbids every alternative where one or two cats move.
import sys, json, itertools
from pysat.solvers import Cadical153
from pysat.card import CardEnc, EncType
from pysat.formula import IDPool
from unique import compatible, solutions_of, components, neighbours4, canonical, grid_string

def try_seeded(S, n, m, max_iter=50000):
    pool = IDPool(); cells = [(r, c) for r in range(m) for c in range(m)]
    x = lambda cell, col: pool.id(("x", cell, col))
    sv = Cadical153()
    for cell in cells:
        for cl in CardEnc.equals(lits=[x(cell, c) for c in range(n)], bound=1, vpool=pool, encoding=EncType.pairwise).clauses:
            sv.add_clause(cl)
    for c in range(n):
        sv.add_clause([x(S[c], c)])
    Sset = set(S)
    # one cat moves
    for c in range(n):
        others = [S[d] for d in range(n) if d != c]
        for cell in cells:
            if cell == S[c]:
                continue
            if all(compatible(cell, o) for o in others):
                sv.add_clause([-x(cell, c)])
    # two cats move
    for c, d in itertools.combinations(range(n), 2):
        others = [S[e] for e in range(n) if e != c and e != d]
        okc = [p for p in cells if all(compatible(p, o) for o in others)]
        for p in okc:
            for q in okc:
                if p == S[c] and q == S[d]:
                    continue
                if p == S[c] or q == S[d]:
                    continue  # covered by the one-move clauses
                if compatible(p, q):
                    sv.add_clause([-x(p, c), -x(q, d)])
    for it in range(max_iter):
        if not sv.solve():
            return None
        model = set(l for l in sv.get_model() if l > 0)
        col = {cell: c for cell in cells for c in range(n) if x(cell, c) in model}
        added = False
        for c in range(n):
            comps = components(col, c, m)
            if len(comps) > 1:
                for comp in comps:
                    if S[c] in comp:
                        continue
                    bnd = set(nb for v in comp for nb in neighbours4(v, m) if nb not in comp)
                    sv.add_clause([-x(v, c) for v in comp] + [x(u, c) for u in bnd]); added = True
        for T in solutions_of(col, n, m, 200):
            if tuple(T) != tuple(S):
                sv.add_clause([-x(T[c], c) for c in range(n)]); added = True
        if not added:
            return col
    return "timeout"

if __name__ == "__main__":
    n = int(sys.argv[1]); k = int(sys.argv[2]); path = sys.argv[3]; m = n + k
    reps = set()
    for line in open(path):
        v = [int(t) for t in line.split()]
        if v:
            reps.add(canonical([(v[i], v[i+1]) for i in range(0, len(v), 2)], m))
    reps = sorted(reps); print("classes", len(reps), flush=True)
    for S in reps:
        res = try_seeded(S, n, m)
        print(S, "->", "UNSAT" if res is None else ("timeout" if res == "timeout" else "FOUND"), flush=True)
        if res not in (None, "timeout"):
            print(grid_string(res, m, S)); print("JSON", json.dumps({"grid": [[res[(r, c)] for c in range(m)] for r in range(m)], "sol": S}))
            break
