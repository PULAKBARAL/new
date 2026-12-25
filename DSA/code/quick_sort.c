/* Quicksort with Lomuto partition: the pivot is the last number. */
#include <stdio.h>
#define MAX 1000

static long long comparisons;

static void swap(int *x, int *y)
{
    int t = *x;
    *x = *y;
    *y = t;
}

/* Puts the pivot at its final place and returns this position. */
static int partition(int a[], int lo, int hi)
{
    int pivot = a[hi];
    int i = lo - 1;                 /* a[lo..i] is <= pivot */

    for (int j = lo; j < hi; j++) {
        comparisons++;
        if (a[j] <= pivot) {
            i++;
            swap(&a[i], &a[j]);
        }
    }
    swap(&a[i + 1], &a[hi]);
    return i + 1;
}

static void quick_sort(int a[], int lo, int hi)
{
    if (lo < hi) {
        int p = partition(a, lo, hi);
        quick_sort(a, lo, p - 1);
        quick_sort(a, p + 1, hi);
    }
}

int main(void)
{
    int a[MAX], n;

    if (scanf("%d", &n) != 1 || n < 0 || n > MAX) {
        printf("Wrong input: n must be from 0 to %d\n", MAX);
        return 1;
    }
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) {
            printf("Wrong input: type %d numbers\n", n);
            return 1;
        }

    quick_sort(a, 0, n - 1);

    printf("Sorted:");
    for (int i = 0; i < n; i++)
        printf(" %d", a[i]);
    printf("\nComparisons: %lld\n", comparisons);
    return 0;
}
