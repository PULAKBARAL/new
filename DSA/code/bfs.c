/* Breadth-first search with an adjacency matrix. */
#include <stdio.h>
#define MAX 50

int main(void)
{
    static int adj[MAX][MAX];
    int n, m, s, dist[MAX], parent[MAX], queue[MAX], front = 0, rear = 0;

    if (scanf("%d %d %d", &n, &m, &s) != 3 || n < 1 || n > MAX || m < 0
        || s < 0 || s >= n) {
        printf("Wrong input: type n, m and the start\n");
        return 1;
    }
    for (int i = 0; i < m; i++) {
        int u, v;
        if (scanf("%d %d", &u, &v) != 2 || u < 0 || u >= n || v < 0
            || v >= n) {
            printf("Wrong input: vertices are 0 to %d\n", n - 1);
            return 1;
        }
        adj[u][v] = adj[v][u] = 1;          /* without direction */
    }
    for (int v = 0; v < n; v++)
        dist[v] = -1;                       /* -1: not seen yet */

    dist[s] = 0;
    parent[s] = -1;
    queue[rear++] = s;
    printf("Order:");
    while (front < rear) {
        int u = queue[front++];
        printf(" %d", u);
        for (int v = 0; v < n; v++)
            if (adj[u][v] && dist[v] == -1) {
                dist[v] = dist[u] + 1;      /* mark when it goes in */
                parent[v] = u;
                queue[rear++] = v;
            }
    }
    printf("\n");
    for (int v = 0; v < n; v++) {
        if (dist[v] == -1) {
            printf("%d: not reached\n", v);
            continue;
        }
        printf("%d: distance %d, way back:", v, dist[v]);
        for (int w = v; w != -1; w = parent[w])
            printf(" %d", w);
        printf("\n");
    }
    return 0;
}
