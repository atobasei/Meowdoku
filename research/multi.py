# find a 5x5, 4-colour board with exactly 2 solutions that differ only in one cat's row
import random
from unique import solutions_of, compatible, neighbours4
random.seed(7)
m, n = 5, 4
for attempt in range(200000):
    cells=[(r,c) for r in range(m) for c in range(m)]
    # random placement
    S=[]
    rows=random.sample(range(m),n); cols=random.sample(range(m),n)
    S=list(zip(rows,cols))
    ok=all(compatible(a,b) for i,a in enumerate(S) for b in S[i+1:])
    if not ok: continue
    col={}
    front=[]
    for i,s in enumerate(S): col[s]=i
    while len(col)<m*m:
        cand=[(nb,col[c]) for c in col for nb in neighbours4(c,m) if nb not in col]
        nb,cl=random.choice(cand); col[nb]=cl
    sols=solutions_of(col,n,m,10)
    if len(sols)==2:
        a,b=sols
        diff=[i for i in range(n) if a[i]!=b[i]]
        if len(diff)==1 and a[diff[0]][1]==b[diff[0]][1]:
            print([[col[(r,c)] for c in range(m)] for r in range(m)]); print(a); print(b); break
