# Read filtered placements from a file and SAT-check each symmetry class.
import sys, json
from unique import canonical, try_solution, grid_string

n = int(sys.argv[1]); k = int(sys.argv[2]); path = sys.argv[3]; m = n + k
reps = set()
with open(path) as fh:
    for line in fh:
        nums = [int(x) for x in line.split()]
        if not nums:
            continue
        S = []
        for i in range(0, len(nums), 2):
            S.append((nums[i], nums[i + 1]))
        reps.add(canonical(S, m))
reps = sorted(reps)
print("classes", len(reps), flush=True)
for S in reps:
    res = try_solution(S, n, m, 1, max_iter=3000)
    if res not in (None, "timeout"):
        print("FOUND n=%d k=%d" % (n, k))
        print(grid_string(res, m, S))
        print("JSON", json.dumps({"grid": [[res[(r, c)] for c in range(m)] for r in range(m)], "sol": S}))
        sys.exit(0)
    if res == "timeout":
        print("timeout on", S)
print("NONE n=%d k=%d" % (n, k))
