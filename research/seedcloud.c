// For each n (cats) and k (spare rows), build SEEDS random boards the same way the
// lab's "Random board" button does (random seed squares, regions grown at random),
// count each board's solutions exactly (up to CAP), and print one JSON line per (n, k).
// Usage: ./seedcloud MAXN MAXK SEEDS CAP [ONLY_N ONLY_K] > cloud.json
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAXS 16

int size, cats;
int grid[MAXS][MAXS];
int cellsOfColour[MAXS][MAXS * MAXS][2];
int cellCount[MAXS];
int order[MAXS];
int rowUsed[MAXS], colUsed[MAXS], occupied[MAXS][MAXS];
long long found, cap;

unsigned int rngState;
unsigned int nextRandom(void) {
    // xorshift32
    rngState ^= rngState << 13;
    rngState ^= rngState >> 17;
    rngState ^= rngState << 5;
    return rngState;
}
int randomBelow(int n) {
    return (int)(nextRandom() % (unsigned int)n);
}

void growBoard(void) {
    int total = size * size;
    int cells[MAXS * MAXS];
    for (int i = 0; i < total; i++) {
        cells[i] = i;
    }
    for (int i = total - 1; i > 0; i--) {
        int j = randomBelow(i + 1);
        int t = cells[i];
        cells[i] = cells[j];
        cells[j] = t;
    }
    for (int r = 0; r < size; r++) {
        for (int c = 0; c < size; c++) {
            grid[r][c] = -1;
        }
    }
    int remaining = total;
    for (int i = 0; i < cats; i++) {
        grid[cells[i] / size][cells[i] % size] = i;
        remaining--;
    }
    int dr[4] = { -1, 1, 0, 0 };
    int dc[4] = { 0, 0, -1, 1 };
    int frontier[MAXS * MAXS];
    while (remaining > 0) {
        int count = 0;
        for (int r = 0; r < size; r++) {
            for (int c = 0; c < size; c++) {
                if (grid[r][c] >= 0) {
                    continue;
                }
                for (int d = 0; d < 4; d++) {
                    int nr = r + dr[d];
                    int nc = c + dc[d];
                    if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc] >= 0) {
                        frontier[count++] = r * size + c;
                        break;
                    }
                }
            }
        }
        int pick = frontier[randomBelow(count)];
        int r = pick / size;
        int c = pick % size;
        int choices[4];
        int n = 0;
        for (int d = 0; d < 4; d++) {
            int nr = r + dr[d];
            int nc = c + dc[d];
            if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc] >= 0) {
                choices[n++] = grid[nr][nc];
            }
        }
        grid[r][c] = choices[randomBelow(n)];
        remaining--;
    }
}

int isFree(int r, int c) {
    if (rowUsed[r] || colUsed[c]) {
        return 0;
    }
    for (int a = r - 1; a <= r + 1; a++) {
        for (int b = c - 1; b <= c + 1; b++) {
            if (a >= 0 && a < size && b >= 0 && b < size && occupied[a][b]) {
                return 0;
            }
        }
    }
    return 1;
}

void search(int depth) {
    if (found >= cap) {
        return;
    }
    if (depth == cats) {
        found++;
        return;
    }
    int colour = order[depth];
    for (int i = 0; i < cellCount[colour]; i++) {
        int r = cellsOfColour[colour][i][0];
        int c = cellsOfColour[colour][i][1];
        if (!isFree(r, c)) {
            continue;
        }
        rowUsed[r] = 1;
        colUsed[c] = 1;
        occupied[r][c] = 1;
        search(depth + 1);
        rowUsed[r] = 0;
        colUsed[c] = 0;
        occupied[r][c] = 0;
        if (found >= cap) {
            return;
        }
    }
}

long long countSolutions(void) {
    for (int k = 0; k < cats; k++) {
        cellCount[k] = 0;
    }
    for (int r = 0; r < size; r++) {
        for (int c = 0; c < size; c++) {
            int v = grid[r][c];
            cellsOfColour[v][cellCount[v]][0] = r;
            cellsOfColour[v][cellCount[v]][1] = c;
            cellCount[v]++;
        }
    }
    for (int i = 0; i < cats; i++) {
        order[i] = i;
    }
    // smallest regions first
    for (int i = 0; i < cats; i++) {
        for (int j = i + 1; j < cats; j++) {
            if (cellCount[order[j]] < cellCount[order[i]]) {
                int t = order[i];
                order[i] = order[j];
                order[j] = t;
            }
        }
    }
    memset(rowUsed, 0, sizeof(rowUsed));
    memset(colUsed, 0, sizeof(colUsed));
    memset(occupied, 0, sizeof(occupied));
    found = 0;
    search(0);
    return found;
}

int main(int argc, char **argv) {
    int maxN = atoi(argv[1]);
    int maxK = atoi(argv[2]);
    int seeds = atoi(argv[3]);
    cap = atoll(argv[4]);
    printf("[\n");
    int first = 1;
    for (int k = 0; k <= maxK; k++) {
        for (int n = 1; n <= maxN; n++) {
            if (argc > 6) {
                if (n != atoi(argv[5]) || k != atoi(argv[6])) {
                    continue;
                }
            }
            cats = n;
            size = n + k;
            if (size > MAXS) {
                continue;
            }
            if (!first) {
                printf(",\n");
            }
            first = 0;
            printf("{\"n\":%d,\"k\":%d,\"counts\":[", n, k);
            for (int s = 1; s <= seeds; s++) {
                rngState = (unsigned int)(s * 2654435761u + n * 97 + k * 7919 + 1);
                growBoard();
                long long value = countSolutions();
                printf("%s%lld", s > 1 ? "," : "", value);
            }
            printf("]}");
            fflush(stdout);
            fprintf(stderr, "n=%d k=%d done\n", n, k);
        }
    }
    printf("\n]\n");
    return 0;
}
