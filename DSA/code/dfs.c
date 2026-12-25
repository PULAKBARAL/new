/* Depth-first search with adjacency lists: times, components, cycle. */
#include <stdio.h>
#include <stdlib.h>
#define MAX 100

struct node {
    int v;
    struct node *next;
};

static struct node *adj[MAX];
static int found[MAX], finished[MAX], now, cycle;

static void add(int u, int v)               /* keep each list sorted */
{
    struct node **p = &adj[u], *q = malloc(sizeof *q);

    if (q == NULL) {
        printf("Not enough memory\n");
        exit(1);
    }
    while (*p != NULL && (*p)->v < v)
        p = &(*p)->next;
    q->v = v;
    q->next = *p;
    *p = q;
}

static void dfs(int u, int parent)
{
    found[u] = ++now;
    printf(" %d", u);
    for (struct node *p = adj[u]; p != NULL; p = p->next) {
        if (found[p->v] == 0)
            dfs(p->v, u);
        else if (p->v != parent)
            cycle = 1;                      /* a back edge */
    }
    finished[u] = ++now;
}

int main(void)
{
    static int seen[MAX][MAX];
    int n, m, components = 0, wrong = 0;

    if (scanf("%d %d", &n, &m) != 2 || n < 1 || n > MAX || m < 0) {
        printf("Wrong input: type n and m\n");
        return 1;
    }
    for (int i = 0; i < m && !wrong; i++) {
        int u, v;
        if (scanf("%d %d", &u, &v) != 2 || u < 0 || u >= n || v < 0
            || v >= n || u == v) {
            printf("Wrong input: two different vertices 0 to %d\n", n - 1);
            wrong = 1;
        } else if (!seen[u][v]) {           /* the same edge only once */
            seen[u][v] = seen[v][u] = 1;
            add(u, v);
            add(v, u);
        }
    }
    for (int s = 0; s < n && !wrong; s++)
        if (found[s] == 0) {
            printf("Component %d:", ++components);
            dfs(s, -1);
            printf("\n");
        }
    for (int v = 0; v < n && !wrong; v++)
        printf("%d: %d/%d\n", v, found[v], finished[v]);
    if (!wrong)
        printf(cycle ? "The graph has a cycle\n" : "No cycle\n");
    for (int v = 0; v < n; v++)
        while (adj[v] != NULL) {
            struct node *p = adj[v];
            adj[v] = p->next;
            free(p);
        }
    return wrong;
}
