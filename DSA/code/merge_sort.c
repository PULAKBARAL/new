/* Merge sort. It also counts the comparisons. */
#include <stdio.h>
#include <stdlib.h>
#define MAX 100000

static long long comparisons;

/* a[lo..mid] and a[mid+1..hi] are sorted. Merge them with help of t[]. */
static void merge(int a[], int t[], int lo, int mid, int hi)
{
    int i = lo, j = mid + 1, k = lo;

    while (i <= mid && j <= hi) {
        comparisons++;
        if (a[i] <= a[j])           /* <= keeps the sort stable */
            t[k++] = a[i++];
        else
            t[k++] = a[j++];
    }
    while (i <= mid)
        t[k++] = a[i++];
    while (j <= hi)
        t[k++] = a[j++];
    for (k = lo; k <= hi; k++)
        a[k] = t[k];
}

static void merge_sort(int a[], int t[], int lo, int hi)
{
    if (lo >= hi)                   /* 0 or 1 number: nothing to do */
        return;
    int mid = lo + (hi - lo) / 2;
    merge_sort(a, t, lo, mid);
    merge_sort(a, t, mid + 1, hi);
    merge(a, t, lo, mid, hi);
}

int main(void)
{
    int n;

    if (scanf("%d", &n) != 1 || n < 0 || n > MAX) {
        printf("Wrong input: n must be from 0 to %d\n", MAX);
        return 1;
    }
    int *a = malloc((n + 1) * sizeof *a);
    int *t = malloc((n + 1) * sizeof *t);
    if (a == NULL || t == NULL) {
        printf("Not enough memory\n");
        free(a);
        free(t);
        return 1;
    }
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) {
            printf("Wrong input: type %d numbers\n", n);
            free(a);
            free(t);
            return 1;
        }

    merge_sort(a, t, 0, n - 1);

    printf("Sorted:");
    for (int i = 0; i < n; i++)
        printf(" %d", a[i]);
    printf("\nComparisons: %lld\n", comparisons);
    free(a);
    free(t);
    return 0;
}
