/* Graph colouring with backtracking: can we colour the graph with
   m colours so that neighbours are different? */
#include <stdio.h>
#define MAX 20

static int n, m;                    /* vertices, colours */
static int adj[MAX][MAX];           /* adjacency matrix */
static int colour[MAX];             /* 0 = no colour yet */

static int allowed(int v, int c)
{
    for (int u = 0; u < n; u++)
        if (adj[v][u] && colour[u] == c)
            return 0;
    return 1;
}

static int colour_from(int v)
{
    if (v == n)
        return 1;                   /* every vertex has a colour */
    for (int c = 1; c <= m; c++)
        if (allowed(v, c)) {
            colour[v] = c;
            if (colour_from(v + 1))
                return 1;
            colour[v] = 0;          /* go back */
        }
    return 0;
}

int main(void)
{
    int edges;

    if (scanf("%d %d %d", &n, &edges, &m) != 3 || n < 1 || n > MAX
        || edges < 0 || m < 1 || m > MAX) {
        printf("Wrong input: vertices, edges, colours\n");
        return 1;
    }
    for (int i = 0; i < edges; i++) {
        int u, v;
        if (scanf("%d %d", &u, &v) != 2 || u < 0 || u >= n
            || v < 0 || v >= n || u == v) {
            printf("Wrong input: an edge needs two vertices 0 to %d\n",
                   n - 1);
            return 1;
        }
        adj[u][v] = adj[v][u] = 1;
    }
    if (colour_from(0)) {
        printf("Possible:");
        for (int v = 0; v < n; v++)
            printf(" %d=%d", v, colour[v]);
        printf("\n");
    } else {
        printf("Not possible with %d colours\n", m);
    }
    return 0;
}
