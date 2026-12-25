/* Cut vertices and bridges of a graph without direction, one DFS. */
#include <stdio.h>
#define MAX 50

static int n, adj[MAX][MAX], d[MAX], low[MAX], now, cut[MAX], bridges;

static int min(int a, int b)
{
    return a < b ? a : b;
}

static void dfs(int u, int parent)
{
    int children = 0;

    d[u] = low[u] = ++now;
    for (int v = 0; v < n; v++) {
        if (!adj[u][v] || v == parent)
            continue;
        if (d[v] != 0) {                    /* back edge */
            low[u] = min(low[u], d[v]);
            continue;
        }
        children++;
        dfs(v, u);
        low[u] = min(low[u], low[v]);
        if (parent != -1 && low[v] >= d[u])
            cut[u] = 1;
        if (low[v] > d[u]) {
            printf("Bridge: %d - %d\n", min(u, v), u + v - min(u, v));
            bridges++;
        }
    }
    if (parent == -1 && children > 1)       /* rule for the root */
        cut[u] = 1;
}

int main(void)
{
    int m, u, v;

    if (scanf("%d %d", &n, &m) != 2 || n < 1 || n > MAX || m < 0) {
        printf("Wrong input: type n and m\n");
        return 1;
    }
    for (int i = 0; i < m; i++) {
        if (scanf("%d %d", &u, &v) != 2 || u < 0 || u >= n || v < 0
            || v >= n || u == v) {
            printf("Wrong input: two different vertices 0 to %d\n", n - 1);
            return 1;
        }
        adj[u][v] = adj[v][u] = 1;
    }
    for (u = 0; u < n; u++)
        if (d[u] == 0)
            dfs(u, -1);
    printf("Bridges: %d\nCut vertices:", bridges);
    for (u = 0; u < n; u++)
        if (cut[u])
            printf(" %d", u);
    printf("\n");
    return 0;
}
