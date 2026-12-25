/* Topological order with Kahn's method. */
#include <stdio.h>
#define MAX 50

int main(void)
{
    static int adj[MAX][MAX];
    int n, m, in[MAX] = {0}, order[MAX], front = 0, rear = 0;

    if (scanf("%d %d", &n, &m) != 2 || n < 1 || n > MAX || m < 0) {
        printf("Wrong input: type n and m\n");
        return 1;
    }
    for (int i = 0; i < m; i++) {
        int u, v;
        if (scanf("%d %d", &u, &v) != 2 || u < 0 || u >= n || v < 0
            || v >= n) {
            printf("Wrong input: vertices are 0 to %d\n", n - 1);
            return 1;
        }
        if (!adj[u][v]) {                   /* u must come before v */
            adj[u][v] = 1;
            in[v]++;
        }
    }
    for (int v = 0; v < n; v++)
        if (in[v] == 0)
            order[rear++] = v;              /* order[] is also the queue */
    while (front < rear) {
        int u = order[front++];
        for (int v = 0; v < n; v++)
            if (adj[u][v] && --in[v] == 0)
                order[rear++] = v;
    }
    if (rear < n) {
        printf("There is a cycle: no topological order\n");
        return 0;
    }
    printf("Order:");
    for (int i = 0; i < n; i++)
        printf(" %d", order[i]);
    printf("\n");
    return 0;
}
