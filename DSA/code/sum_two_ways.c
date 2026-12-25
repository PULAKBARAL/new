/* The same problem with two algorithms: 1 + 2 + ... + n */
#include <stdio.h>

/* n additions: O(n) time, O(1) extra space */
long long sum_loop(int n, long long *steps)
{
    long long s = 0;
    *steps = 0;
    for (int i = 1; i <= n; i++) {
        s += i;
        (*steps)++;
    }
    return s;
}

/* one formula: O(1) time, O(1) extra space */
long long sum_formula(int n)
{
    return (long long)n * (n + 1) / 2;
}

int main(void)
{
    int n;
    long long steps;

    if (scanf("%d", &n) != 1 || n < 0 || n > 1000000) {
        printf("Wrong input: n must be from 0 to 1000000\n");
        return 1;
    }
    long long by_loop = sum_loop(n, &steps);
    printf("Loop:    %lld (%lld additions)\n", by_loop, steps);
    printf("Formula: %lld (always 3 operations)\n", sum_formula(n));
    return 0;
}
