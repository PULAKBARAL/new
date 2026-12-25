/* Kadane: the largest sum of neighbouring numbers, Theta(n). */
#include <stdio.h>
#define MAX 1000

int main(void)
{
    int n, a[MAX];

    if (scanf("%d", &n) != 1 || n < 1 || n > MAX) {
        printf("Wrong input: n must be from 1 to %d\n", MAX);
        return 1;
    }
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) {
            printf("Wrong input: type %d numbers\n", n);
            return 1;
        }

    long long here = a[0], best = a[0]; /* not 0: all may be negative */
    int start = 0, from = 0, to = 0;

    for (int i = 1; i < n; i++) {
        if (here < 0) {                 /* a negative sum does not help */
            here = a[i];
            start = i;
        } else {
            here += a[i];
        }
        if (here > best) {
            best = here;
            from = start;
            to = i;
        }
    }
    printf("Largest sum: %lld\n", best);
    printf("Positions: %d to %d\n", from, to);
    return 0;
}
