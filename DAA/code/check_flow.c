/* Is this a correct flow? If yes: its value, and is it the maximum? */
#include <stdio.h>
#define MAXN 50
#define MAXM 500

struct edge {
    int u, v, cap, flow;
};

int main(void)
{
    static struct edge e[MAXM];
    int n, m, s, t, balance[MAXN] = {0}, reached[MAXN] = {0};

    if (scanf("%d %d %d %d", &n, &m, &s, &t) != 4 || n < 2 || n > MAXN
        || m < 0 || m > MAXM || s < 0 || s >= n || t < 0 || t >= n
        || s == t) {
        printf("Wrong input: type n m s t\n");
        return 1;
    }
    for (int i = 0; i < m; i++) {
        struct edge *p = &e[i];
        if (scanf("%d %d %d %d", &p->u, &p->v, &p->cap, &p->flow) != 4
            || p->u < 0 || p->u >= n || p->v < 0 || p->v >= n
            || p->cap < 0 || p->cap > 1000000) {
            printf("Wrong input: type u v capacity flow\n");
            return 1;
        }
        if (p->flow < 0 || p->flow > p->cap) {      /* rule 1 */
            printf("Not a flow: edge %d-%d has %d/%d\n", p->u, p->v,
                   p->flow, p->cap);
            return 0;
        }
        balance[p->u] -= p->flow;
        balance[p->v] += p->flow;
    }
    for (int v = 0; v < n; v++)
        if (v != s && v != t && balance[v] != 0) {  /* rule 2 */
            printf("Not a flow: in and out are different at %d\n", v);
            return 0;
        }
    printf("Correct flow, value %d\n", balance[t]);

    /* which vertices can s still reach in the residual network? */
    reached[s] = 1;
    for (int again = 1; again;) {
        again = 0;
        for (int i = 0; i < m; i++) {
            int a = reached[e[i].u], b = reached[e[i].v];
            if (a && !b && e[i].flow < e[i].cap)
                again = reached[e[i].v] = 1;
            else if (b && !a && e[i].flow > 0)
                again = reached[e[i].u] = 1;
        }
    }
    if (reached[t]) {
        printf("Not maximum: more can flow\n");
        return 0;
    }
    printf("Maximum. Edges of the minimum cut:");
    for (int i = 0; i < m; i++)
        if (reached[e[i].u] && !reached[e[i].v] && e[i].cap > 0)
            printf(" %d-%d", e[i].u, e[i].v);
    printf("\n");
    return 0;
}
