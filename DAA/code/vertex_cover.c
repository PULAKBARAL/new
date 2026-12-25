/* Vertex cover: at most two times as large as the best one. */
#include <stdio.h>
#define MAX 100

int main(void)
{
    int n, m, in[MAX] = {0}, size = 0, chosen = 0;

    if (scanf("%d %d", &n, &m) != 2 || n < 1 || n > MAX || m < 0) {
        printf("Wrong input: type n and m\n");
        return 1;
    }
    for (int i = 0; i < m; i++) {
        int u, v;
        if (scanf("%d %d", &u, &v) != 2 || u < 0 || u >= n || v < 0
            || v >= n || u == v) {
            printf("Wrong input: an edge is two different vertices\n");
            return 1;
        }
        if (!in[u] && !in[v]) {             /* not covered yet */
            in[u] = in[v] = 1;              /* take both ends */
            size += 2;
            chosen++;
        }
    }
    printf("Cover with %d vertices:", size);
    for (int v = 0; v < n; v++)
        if (in[v])
            printf(" %d", v);
    printf("\nEvery cover needs at least %d\n", chosen);
    return 0;
}
