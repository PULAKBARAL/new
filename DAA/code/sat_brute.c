/* Satisfiability by trying all values: O(2^n * length). */
#include <stdio.h>
#include <stdlib.h>
#define MAXN 20
#define MAXM 100

int main(void)
{
    static int lit[MAXM][3];
    int n, m;

    if (scanf("%d %d", &n, &m) != 2 || n < 1 || n > MAXN || m < 1
        || m > MAXM) {
        printf("Wrong input: type n (1-%d) and m (1-%d)\n", MAXN, MAXM);
        return 1;
    }
    for (int i = 0; i < m; i++)
        for (int k = 0; k < 3; k++)
            if (scanf("%d", &lit[i][k]) != 1 || lit[i][k] == 0
                || abs(lit[i][k]) > n) {
                printf("Wrong input: 3 literals per clause, 1 to %d or "
                       "negative\n", n);
                return 1;
            }

    for (long long set = 0; set < 1LL << n; set++) { /* bit v-1 is x_v */
        int all = 1;
        for (int i = 0; i < m && all; i++) {    /* check: O(m) */
            int one = 0;
            for (int k = 0; k < 3; k++) {
                int v = abs(lit[i][k]);
                int value = (int)(set >> (v - 1) & 1);
                if (value == (lit[i][k] > 0))
                    one = 1;
            }
            all = one;
        }
        if (all) {
            printf("Satisfiable:");
            for (int v = 1; v <= n; v++)
                printf(" x%d=%lld", v, set >> (v - 1) & 1);
            printf("\nTried: %lld of %lld\n", set + 1, 1LL << n);
            return 0;
        }
    }
    printf("Not satisfiable\nTried: %lld of %lld\n", 1LL << n, 1LL << n);
    return 0;
}
