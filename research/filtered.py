# Exhaustive search for unique boards, keeping only intended solutions S that pass
# the necessary condition: every square in a spare row AND a spare column must be
# diagonally adjacent to some cat (otherwise that square's colour's cat could move there).
import sys, json, time
from unique import all_placements, canonical, try_solution, grid_string

n = int(sys.argv[1]); k = int(sys.argv[2]); m = n + k
t0 = time.time()
places = all_placements(n, m)
print("placements", len(places), "%.0fs" % (time.time() - t0), flush=True)


def passes(S):
    rows = set(r for r, c in S)
    cols = set(c for r, c in S)
    for f in range(m):
        if f in rows:
            continue
        for g in range(m):
            if g in cols:
                continue
            covered = False
            for (r, c) in S:
                if abs(r - f) == 1 and abs(c - g) == 1:
                    covered = True
                    break
            if not covered:
                return False
    return True


good = [p for p in places if passes(p)]
reps = sorted(set(canonical(p, m) for p in good))
print("pass filter", len(good), "classes", len(reps), "%.0fs" % (time.time() - t0), flush=True)
found = None
timeouts = 0
for i, S in enumerate(reps):
    res = try_solution(S, n, m, 1, max_iter=3000)
    if res == "timeout":
        timeouts += 1
        continue
    if res is not None:
        found = (S, res)
        break
if found:
    S, res = found
    print("FOUND n=%d k=%d" % (n, k))
    print(grid_string(res, m, S))
    print("JSON", json.dumps({"grid": [[res[(r, c)] for c in range(m)] for r in range(m)], "sol": S}))
else:
    print("NONE n=%d k=%d (all %d classes checked, timeouts %d) %.0fs" % (n, k, len(reps), timeouts, time.time() - t0))
