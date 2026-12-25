/* Checks a certificate for CLIQUE, INDEPENDENT SET or VERTEX COVER. */
#include <stdio.h>
#define MAX 100

int main(void)
{
    static int adj[MAX][MAX];
    int n, m, k, set[MAX], in[MAX] = {0};
    char kind;

    if (scanf(" %c %d %d", &kind, &n, &m) != 3 || n < 1 || n > MAX || m < 0
        || (kind != 'c' && kind != 'i' && kind != 'v')) {
        printf("Wrong input: type c, i or v, then n and m\n");
        return 1;
    }
    for (int i = 0; i < m; i++) {
        int u, v;
        if (scanf("%d %d", &u, &v) != 2 || u < 0 || u >= n || v < 0
            || v >= n || u == v) {
            printf("Wrong input: an edge is two different vertices\n");
            return 1;
        }
        adj[u][v] = adj[v][u] = 1;
    }
    if (scanf("%d", &k) != 1 || k < 0 || k > n) {
        printf("Wrong input: k must be from 0 to n\n");
        return 1;
    }
    for (int i = 0; i < k; i++) {
        if (scanf("%d", &set[i]) != 1 || set[i] < 0 || set[i] >= n
            || in[set[i]]) {
            printf("Wrong input: %d different vertices\n", k);
            return 1;
        }
        in[set[i]] = 1;
    }

    for (int u = 0; u < n; u++)             /* n * n steps: polynomial */
        for (int v = u + 1; v < n; v++) {
            int bad = kind == 'c' ? in[u] && in[v] && !adj[u][v]
                    : kind == 'i' ? in[u] && in[v] && adj[u][v]
                    : adj[u][v] && !in[u] && !in[v];
            if (bad) {
                printf("No: look at the vertices %d and %d\n", u, v);
                return 0;
            }
        }
    printf("Yes, the certificate is correct\n");
    return 0;
}
