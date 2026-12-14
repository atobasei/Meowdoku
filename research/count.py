# U(n, k): number of ways to place n non-touching cats, at most one per row and
# per column, on an (n+k) x (n+k) board with NO colour constraint.
# This is an upper bound on the number of solutions of any colouring.
import sys
from math import comb, factorial
from functools import lru_cache


def count_free(n, k):
    m = n + k

    @lru_cache(maxsize=None)
    def go(row, placed, used_mask, last_col):
        # last_col = column of a cat in row-1, or -1 if row-1 has no cat
        if placed == n:
            return 1
        if row == m:
            return 0
        rows_left = m - row
        if rows_left < n - placed:
            return 0
        total = 0
        # option 1: leave this row empty
        total += go(row + 1, placed, used_mask, -1)
        # option 2: put a cat in some free column
        for c in range(m):
            if used_mask & (1 << c):
                continue
            if last_col != -1:
                if abs(c - last_col) <= 1:
                    continue
            total += go(row + 1, placed + 1, used_mask | (1 << c), c)
        return total

    return go(0, 0, 0, -1)


def count_rooks(n, k):
    m = n + k
    return comb(m, n) * comb(m, n) * factorial(n)


if __name__ == "__main__":
    for k in range(0, 5):
        row = []
        for n in range(1, 11):
            row.append(count_free(n, k))
        print("k=%d" % k, row)
    print("rook bound k=0", [count_rooks(n, 0) for n in range(1, 11)])
