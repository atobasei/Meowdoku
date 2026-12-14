// Enumerate placements of n non-touching cats (<=1 per row/col) on an m x m board
// and print those where every spare-row x spare-column square has a diagonal cat.
// Output: one line per placement, "r c r c ..." sorted by row.
#include <stdio.h>
#include <stdlib.h>

int n, m;
int rowOf[16], colOf[16];
int colUsed[16];
long long total = 0, kept = 0;

void check(int cnt) {
    int rowHas[16] = {0}, colHas[16] = {0};
    int catAt[16][16] = {{0}};
    for (int i = 0; i < cnt; i++) {
        rowHas[rowOf[i]] = 1;
        colHas[colOf[i]] = 1;
        catAt[rowOf[i]][colOf[i]] = 1;
    }
    for (int f = 0; f < m; f++) {
        if (rowHas[f]) continue;
        for (int g = 0; g < m; g++) {
            if (colHas[g]) continue;
            int ok = 0;
            for (int dr = -1; dr <= 1; dr += 2) {
                for (int dc = -1; dc <= 1; dc += 2) {
                    int r = f + dr, c = g + dc;
                    if (r >= 0 && r < m && c >= 0 && c < m && catAt[r][c]) ok = 1;
                }
            }
            if (!ok) return;
        }
    }
    kept++;
    for (int i = 0; i < cnt; i++) printf("%d %d ", rowOf[i], colOf[i]);
    printf("\n");
}

// row: current row; cnt: cats placed; lastRowCol: column of cat in row-1 or -10
void go(int row, int cnt, int lastCol) {
    if (cnt == n) { total++; check(cnt); return; }
    if (row == m) return;
    if (m - row < n - cnt) return;
    go(row + 1, cnt, -10);
    for (int c = 0; c < m; c++) {
        if (colUsed[c]) continue;
        if (lastCol >= 0) {
            int d = c - lastCol;
            if (d < 0) d = -d;
            if (d <= 1) continue;
        }
        colUsed[c] = 1;
        rowOf[cnt] = row;
        colOf[cnt] = c;
        go(row + 1, cnt + 1, c);
        colUsed[c] = 0;
    }
}

int main(int argc, char **argv) {
    n = atoi(argv[1]);
    m = n + atoi(argv[2]);
    go(0, 0, -10);
    fprintf(stderr, "total %lld kept %lld\n", total, kept);
    return 0;
}
