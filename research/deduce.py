# Human-style deduction solver for Meowdoku boards (works with spare rows).
# Rules, tried in order, simplest first:
#  R1 single:      a colour with one open square -> cat there
#  R2 row/col:     (square boards only) a row/column with one open square -> cat
#  R3 confine:     j colours whose open squares fit inside j rows (or columns)
#                  own those rows -> X every other colour's squares in them
#  R4 wipeout:     a cat on this square would leave some colour with no open square -> X
#  R5 lookahead:   a cat on this square, after R1-R4 propagation, leads to a contradiction -> X
import sys
from itertools import combinations

BOARDS = {
    "3 cats on 4x4": [[0,0,0,0],[0,0,1,0],[0,1,1,0],[0,2,2,0]],
    "4 cats on 5x5": [[0,0,1,1,2],[2,0,1,2,2],[2,2,2,2,3],[3,3,3,2,3],[3,3,3,3,3]],
    "5 cats on 6x6": [[0,0,1,1,1,1],[1,0,1,2,1,1],[1,0,1,2,2,1],[1,1,1,4,1,1],[1,3,3,4,1,1],[1,1,3,4,1,1]],
}


class State:
    def __init__(self, g):
        self.g = g
        self.m = len(g)
        self.n = 0
        for row in g:
            for v in row:
                if v + 1 > self.n:
                    self.n = v + 1
        self.open = set()
        for r in range(self.m):
            for c in range(self.m):
                self.open.add((r, c))
        self.cats = {}

    def copy(self):
        s = State.__new__(State)
        s.g = self.g
        s.m = self.m
        s.n = self.n
        s.open = set(self.open)
        s.cats = dict(self.cats)
        return s

    def place(self, cell):
        r, c = cell
        self.cats[self.g[r][c]] = cell
        remove = set()
        for (a, b) in self.open:
            if a == r or b == c:
                remove.add((a, b))
            elif abs(a - r) <= 1 and abs(b - c) <= 1:
                remove.add((a, b))
            elif self.g[a][b] == self.g[r][c]:
                remove.add((a, b))
        self.open -= remove

    def cells_of(self, col):
        out = []
        for cell in self.open:
            if self.g[cell[0]][cell[1]] == col:
                out.append(cell)
        return out

    def contradiction(self):
        for col in range(self.n):
            if col in self.cats:
                continue
            if len(self.cells_of(col)) == 0:
                return True
        return False

    def solved(self):
        return len(self.cats) == self.n


def attacked_by(cell, target):
    r, c = cell
    a, b = target
    if a == r or b == c:
        return True
    if abs(a - r) <= 1 and abs(b - c) <= 1:
        return True
    return False


def step(s, allow):
    # returns (rule, description) after applying one deduction, or None
    if "R1" in allow:
        for col in range(s.n):
            if col in s.cats:
                continue
            cs = s.cells_of(col)
            if len(cs) == 1:
                s.place(cs[0])
                return ("R1", "colour %s has one open square -> cat at %s" % ("ABCDEFG"[col], cs[0]))
    if "R2" in allow and s.m == s.n:
        for r in range(s.m):
            if any(p[0] == r for p in s.cats.values()):
                continue
            cs = [p for p in s.open if p[0] == r]
            if len(cs) == 1:
                s.place(cs[0])
                return ("R2", "row %d has one open square -> cat" % r)
    if "R3" in allow:
        free = [c for c in range(s.n) if c not in s.cats]
        for axis in (0, 1):
            for j in range(1, len(free)):
                for group in combinations(free, j):
                    lines = set()
                    for col in group:
                        for cell in s.cells_of(col):
                            lines.add(cell[axis])
                    if len(lines) == j:
                        kill = set()
                        for cell in s.open:
                            if cell[axis] in lines and s.g[cell[0]][cell[1]] not in group:
                                kill.add(cell)
                        if kill:
                            s.open -= kill
                            name = "rows" if axis == 0 else "columns"
                            return ("R3", "colours %s fit in %d %s -> %d X" % ("".join("ABCDEFG"[c] for c in group), j, name, len(kill)))
    if "R4" in allow:
        for cell in sorted(s.open):
            own = s.g[cell[0]][cell[1]]
            for col in range(s.n):
                if col in s.cats or col == own:
                    continue
                left = [p for p in s.cells_of(col) if not attacked_by(cell, p)]
                if len(left) == 0:
                    s.open.discard(cell)
                    return ("R4", "cat at %s would wipe out colour %s -> X" % (cell, "ABCDEFG"[col]))
    if "R5" in allow:
        for cell in sorted(s.open):
            t = s.copy()
            t.place(cell)
            run(t, ["R1", "R3", "R4"], quiet=True)
            if t.contradiction():
                s.open.discard(cell)
                return ("R5", "trying a cat at %s leads to a dead end -> X" % (cell,))
    return None


def run(s, allow, quiet=False):
    log = []
    while not s.solved() and not s.contradiction():
        res = step(s, allow)
        if res is None:
            break
        log.append(res)
    return log


for name, g in BOARDS.items():
    print("=" * 60)
    print(name)
    for allow in (["R1", "R2", "R4"], ["R1", "R2", "R3", "R4"], ["R1", "R2", "R3", "R4", "R5"]):
        s = State(g)
        log = run(s, allow)
        used = sorted(set(x[0] for x in log))
        status = "SOLVED" if s.solved() else "STUCK with %d cats, %d open squares" % (len(s.cats), len(s.open))
        print("rules %-22s -> %s   (used %s)" % ("+".join(allow), status, ",".join(used)))
        if allow[-1] == "R5" or s.solved():
            for rule, desc in log:
                print("    ", rule, desc)
            break
