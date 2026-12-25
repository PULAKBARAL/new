/* Sum of subsets with backtracking: prints every subset with the
   wanted sum. */
#include <stdio.h>
#include <stdlib.h>
#define MAX 20

static int a[MAX], n, wanted;
static int taken[MAX];
static int solutions;

static int smaller_first(const void *p, const void *q)
{
    int x = *(const int *)p, y = *(const int *)q;
    return (x > y) - (x < y);
}

/* a[0..i-1] are decided. sum = sum of the taken numbers,
   rest = sum of a[i..n-1]. */
static void search(int i, int sum, int rest)
{
    if (sum == wanted) {
        solutions++;
        printf("{");
        const char *comma = "";
        for (int k = 0; k < i; k++)
            if (taken[k]) {
                printf("%s%d", comma, a[k]);
                comma = ", ";
            }
        printf("}\n");
        return;
    }
    if (i == n || sum + rest < wanted || sum + a[i] > wanted)
        return;                         /* bound: cut this branch */

    taken[i] = 1;
    search(i + 1, sum + a[i], rest - a[i]);
    taken[i] = 0;                       /* go back */
    search(i + 1, sum, rest - a[i]);
}

int main(void)
{
    int total = 0;

    if (scanf("%d %d", &wanted, &n) != 2 || wanted < 1
        || n < 1 || n > MAX) {
        printf("Wrong input: the sum, then n (1 to %d)\n", MAX);
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < 1 || a[i] > 1000000) {
            printf("Wrong input: type %d positive numbers\n", n);
            return 1;
        }
        total += a[i];
    }
    qsort(a, n, sizeof a[0], smaller_first);    /* needed for the cut */
    search(0, 0, total);
    printf("Number of subsets: %d\n", solutions);
    return 0;
}
