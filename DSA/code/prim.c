/* Prim's minimum spanning tree with a matrix: Theta(n^2). */
#include <limits.h>
#include <stdio.h>
#define MAX 100
#define NONE INT_MAX                        /* no edge */

int main(void)
{
    static int w[MAX][MAX];
    int n, m, key[MAX], from[MAX], in_tree[MAX] = {0};
    long long sum = 0;

    if (scanf("%d %d", &n, &m) != 2 || n < 1 || n > MAX || m < 0) {
        printf("Wrong input: type n and m\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        key[i] = NONE;
        from[i] = -1;
        for (int j = 0; j < n; j++)
            w[i][j] = NONE;
    }
    for (int i = 0; i < m; i++) {
        int u, v, x;
        if (scanf("%d %d %d", &u, &v, &x) != 3 || u < 0 || u >= n || v < 0
            || v >= n || x == NONE) {
            printf("Wrong input: type u v weight, vertices 0 to %d\n", n - 1);
            return 1;
        }
        if (x < w[u][v])
            w[u][v] = w[v][u] = x;
    }

    key[0] = INT_MIN;                       /* start with vertex 0 */
    for (int step = 0; step < n; step++) {
        int u = -1;
        for (int v = 0; v < n; v++)
            if (!in_tree[v] && key[v] != NONE && (u < 0 || key[v] < key[u]))
                u = v;
        if (u < 0) {
            printf("The graph is not connected\n");
            return 0;
        }
        in_tree[u] = 1;
        if (from[u] >= 0) {
            printf("%d - %d (%d)\n", from[u], u, key[u]);
            sum += key[u];
        }
        for (int v = 0; v < n; v++)
            if (!in_tree[v] && w[u][v] < key[v]) {
                key[v] = w[u][v];
                from[v] = u;
            }
    }
    printf("Total weight: %lld\n", sum);
    return 0;
}
