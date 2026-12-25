/* The minimum cut of a small network: test every possible cut. */
#include <stdio.h>
#define MAXN 16
#define MAXM 200

int main(void)
{
    int n, m, s, t, u[MAXM], v[MAXM], cap[MAXM];
    long long best = -1;
    unsigned best_set = 0;

    if (scanf("%d %d %d %d", &n, &m, &s, &t) != 4 || n < 2 || n > MAXN
        || m < 0 || m > MAXM || s < 0 || s >= n || t < 0 || t >= n
        || s == t) {
        printf("Wrong input: type n m s t (n at most %d)\n", MAXN);
        return 1;
    }
    for (int i = 0; i < m; i++)
        if (scanf("%d %d %d", &u[i], &v[i], &cap[i]) != 3 || u[i] < 0
            || u[i] >= n || v[i] < 0 || v[i] >= n || cap[i] < 0) {
            printf("Wrong input: type u v capacity\n");
            return 1;
        }

    for (unsigned set = 0; set < 1u << n; set++) {  /* bit i: vertex i */
        if (!(set >> s & 1) || (set >> t & 1))
            continue;                       /* s inside, t outside */
        long long sum = 0;
        for (int i = 0; i < m; i++)
            if ((set >> u[i] & 1) && !(set >> v[i] & 1))
                sum += cap[i];
        if (best < 0 || sum < best) {
            best = sum;
            best_set = set;
        }
    }
    printf("Minimum cut: %lld\nVertices on the side of s:", best);
    for (int i = 0; i < n; i++)
        if (best_set >> i & 1)
            printf(" %d", i);
    printf("\nEdges of the cut:");
    for (int i = 0; i < m; i++)
        if ((best_set >> u[i] & 1) && !(best_set >> v[i] & 1))
            printf(" %d-%d", u[i], v[i]);
    printf("\n");
    return 0;
}
