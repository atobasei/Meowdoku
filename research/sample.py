import sys, random, json, time
from unique import try_solution, grid_string, compatible
n=int(sys.argv[1]); k=int(sys.argv[2]); budget=float(sys.argv[3]); m=n+k
random.seed(int(sys.argv[4]) if len(sys.argv)>4 else 1)
t0=time.time(); tries=0
while time.time()-t0<budget:
    rows=sorted(random.sample(range(m),n)); cols=random.sample(range(m),n)
    S=list(zip(rows,cols))
    if not all(compatible(a,b) for i,a in enumerate(S) for b in S[i+1:]): continue
    tries+=1
    res=try_solution(tuple(S),n,m,1,max_iter=1500)
    if res not in (None,"timeout"):
        print("FOUND n=%d k=%d after %d tries"%(n,k,tries)); print(grid_string(res,m,S))
        print("JSON",json.dumps({"grid":[[res[(r,c)] for c in range(m)] for r in range(m)],"sol":S})); break
else:
    print("not found n=%d k=%d in %d sampled solutions"%(n,k,tries))
