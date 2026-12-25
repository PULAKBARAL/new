/* The largest and the smallest number by divide and conquer. */
#include <stdio.h>
#define MAX 1000

static int comparisons;

static void max_min(const int a[], int lo, int hi, int *max, int *min)
{
    if (lo == hi) {                         /* one number */
        *max = *min = a[lo];
    } else if (hi == lo + 1) {              /* two numbers */
        comparisons++;
        if (a[lo] > a[hi]) {
            *max = a[lo];
            *min = a[hi];
        } else {
            *max = a[hi];
            *min = a[lo];
        }
    } else {
        int max2, min2, mid = lo + (hi - lo) / 2;
        max_min(a, lo, mid, max, min);
        max_min(a, mid + 1, hi, &max2, &min2);
        comparisons += 2;
        if (max2 > *max)
            *max = max2;
        if (min2 < *min)
            *min = min2;
    }
}

int main(void)
{
    int a[MAX], n, max, min;

    if (scanf("%d", &n) != 1 || n < 1 || n > MAX) {
        printf("Wrong input: n must be from 1 to %d\n", MAX);
        return 1;
    }
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) {
            printf("Wrong input: type %d numbers\n", n);
            return 1;
        }
    max_min(a, 0, n - 1, &max, &min);
    printf("Largest: %d, smallest: %d\n", max, min);
    printf("Comparisons: %d (one simple loop: %d)\n",
           comparisons, 2 * (n - 1));
    return 0;
}
