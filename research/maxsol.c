// Exhaustive search: over every colouring of an m x m board with n colours
// (all colours used, every region 4-connected), find the largest number of
// solutions. Solutions: one cat per colour, <=1 per row/col, cats never touch.
// Usage: ./maxsol n m
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int n, m, N;
int P;               // number of uncoloured placements
int (*place)[8];     // cells of each placement
int chosen[8];

int compatible(int a, int b) {
    int ra = a / m, ca = a % m, rb = b / m, cb = b % m;
    if (ra == rb) return 0;
    if (ca == cb) return 0;
    int dr = ra - rb; if (dr < 0) dr = -dr;
    int dc = ca - cb; if (dc < 0) dc = -dc;
    if (dr <= 1 && dc <= 1) return 0;
    return 1;
}

int cap = 0;
void gen(int start, int depth) {
    if (depth == n) {
        if (P >= cap) { cap = cap ? cap * 2 : 1024; place = realloc(place, sizeof(int[8]) * cap); }
        for (int i = 0; i < n; i++) place[P][i] = chosen[i];
        P++;
        return;
    }
    for (int c = start; c < N; c++) {
        int ok = 1;
        for (int i = 0; i < depth; i++) {
            if (!compatible(c, chosen[i])) { ok = 0; break; }
        }
        if (ok) { chosen[depth] = c; gen(c + 1, depth + 1); }
    }
}

int col[64];
int connected(void) {
    for (int k = 0; k < n; k++) {
        int start = -1, total = 0;
        for (int i = 0; i < N; i++) {
            if (col[i] == k) { total++; if (start < 0) start = i; }
        }
        if (total == 0) return 0;
        int seen[64]; memset(seen, 0, sizeof(seen));
        int stack[64], sp = 0, cnt = 0;
        stack[sp++] = start; seen[start] = 1;
        while (sp) {
            int v = stack[--sp]; cnt++;
            int r = v / m, c = v % m;
            int nb[4] = { -1, -1, -1, -1 };
            if (r > 0) nb[0] = v - m;
            if (r < m - 1) nb[1] = v + m;
            if (c > 0) nb[2] = v - 1;
            if (c < m - 1) nb[3] = v + 1;
            for (int j = 0; j < 4; j++) {
                int u = nb[j];
                if (u >= 0 && !seen[u] && col[u] == k) { seen[u] = 1; stack[sp++] = u; }
            }
        }
        if (cnt != total) return 0;
    }
    return 1;
}

int main(int argc, char **argv) {
    n = atoi(argv[1]); m = atoi(argv[2]); N = m * m;
    gen(0, 0);
    long long total = 1;
    for (int i = 1; i < N; i++) total *= n;   // cell 0 fixed to colour 0
    int best = -1; int bestcol[64];
    long long colourings = 0;
    for (long long code = 0; code < total; code++) {
        long long t = code;
        col[0] = 0;
        for (int i = 1; i < N; i++) { col[i] = t % n; t /= n; }
        // count rainbow placements first (cheap), then check connectivity only if it beats best
        int count = 0;
        for (int p = 0; p < P; p++) {
            unsigned mask = 0;
            for (int i = 0; i < n; i++) mask |= 1u << col[place[p][i]];
            if (mask == (1u << n) - 1) count++;
        }
        if (count > best) {
            if (connected()) {
                best = count;
                memcpy(bestcol, col, sizeof(col));
            }
        }
        colourings++;
    }
    printf("n=%d m=%d uncoloured=%d max_solutions=%d\n", n, m, P, best);
    for (int r = 0; r < m; r++) {
        for (int c = 0; c < m; c++) printf("%c", 'A' + bestcol[r * m + c]);
        printf("\n");
    }
    return 0;
}
