/* Kruskal's minimum spanning tree with union-find. */
#include <stdio.h>
#include <stdlib.h>
#define MAXN 100
#define MAXM 1000

struct edge {
    int u, v, w;
};

static int parent[MAXN], size[MAXN];

static int find(int x)
{
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];      /* make the way shorter */
        x = parent[x];
    }
    return x;
}

static int unite(int a, int b)              /* 0: already together */
{
    a = find(a);
    b = find(b);
    if (a == b)
        return 0;
    if (size[a] < size[b]) {                /* small one under the large */
        int t = a;
        a = b;
        b = t;
    }
    parent[b] = a;
    size[a] += size[b];
    return 1;
}

static int by_weight(const void *p, const void *q)
{
    const struct edge *a = p, *b = q;
    return (a->w > b->w) - (a->w < b->w);
}

int main(void)
{
    static struct edge e[MAXM];
    int n, m, taken = 0;
    long long sum = 0;

    if (scanf("%d %d", &n, &m) != 2 || n < 1 || n > MAXN || m < 0
        || m > MAXM) {
        printf("Wrong input: type n and m\n");
        return 1;
    }
    for (int i = 0; i < m; i++)
        if (scanf("%d %d %d", &e[i].u, &e[i].v, &e[i].w) != 3 || e[i].u < 0
            || e[i].u >= n || e[i].v < 0 || e[i].v >= n) {
            printf("Wrong input: type u v weight, vertices 0 to %d\n", n - 1);
            return 1;
        }
    for (int v = 0; v < n; v++) {
        parent[v] = v;
        size[v] = 1;
    }
    qsort(e, (size_t)m, sizeof e[0], by_weight);
    for (int i = 0; i < m && taken < n - 1; i++)
        if (unite(e[i].u, e[i].v)) {
            printf("%d - %d (%d)\n", e[i].u, e[i].v, e[i].w);
            sum += e[i].w;
            taken++;
        }
    if (taken < n - 1)
        printf("The graph is not connected\n");
    else
        printf("Total weight: %lld\n", sum);
    return 0;
}
