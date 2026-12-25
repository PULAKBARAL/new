/* Strongly connected components with Kosaraju's method. */
#include <stdio.h>
#define MAX 50

static int n, adj[MAX][MAX], seen[MAX], order[MAX], count, comp[MAX];

static void visit(int u)                    /* round 1 */
{
    seen[u] = 1;
    for (int v = 0; v < n; v++)
        if (adj[u][v] && !seen[v])
            visit(v);
    order[count++] = u;                     /* u is finished */
}

static void collect(int u, int c)           /* round 2: edges turned */
{
    comp[u] = c;
    for (int v = 0; v < n; v++)
        if (adj[v][u] && comp[v] == 0)
            collect(v, c);
}

int main(void)
{
    int m, u, v, c = 0;

    if (scanf("%d %d", &n, &m) != 2 || n < 1 || n > MAX || m < 0) {
        printf("Wrong input: type n and m\n");
        return 1;
    }
    for (int i = 0; i < m; i++) {
        if (scanf("%d %d", &u, &v) != 2 || u < 0 || u >= n || v < 0
            || v >= n) {
            printf("Wrong input: vertices are 0 to %d\n", n - 1);
            return 1;
        }
        adj[u][v] = 1;
    }
    for (u = 0; u < n; u++)
        if (!seen[u])
            visit(u);
    for (int i = n - 1; i >= 0; i--)        /* finished last comes first */
        if (comp[order[i]] == 0)
            collect(order[i], ++c);
    for (int k = 1; k <= c; k++) {
        printf("Component %d:", k);
        for (u = 0; u < n; u++)
            if (comp[u] == k)
                printf(" %d", u);
        printf("\n");
    }
    return 0;
}
