/* Quicksort with the last or a random pivot: count the comparisons. */
#include <stdio.h>
#define MAX 2000

static unsigned long long state = 2026;
static long long comparisons;

static int random_int(int n)                /* 0 .. n - 1 */
{
    state = state * 6364136223846793005ULL + 1442695040888963407ULL;
    return (int)((state >> 33) % (unsigned)n);
}

static void swap(int *a, int *b)
{
    int t = *a;
    *a = *b;
    *b = t;
}

static void quicksort(int a[], int lo, int hi, int random)
{
    while (lo < hi) {
        if (random)
            swap(&a[lo + random_int(hi - lo + 1)], &a[hi]);
        int pivot = a[hi], i = lo;
        for (int j = lo; j < hi; j++) {
            comparisons++;
            if (a[j] < pivot)
                swap(&a[i++], &a[j]);
        }
        swap(&a[i], &a[hi]);
        if (i - lo < hi - i) {              /* call for the smaller part */
            quicksort(a, lo, i - 1, random);
            lo = i + 1;
        } else {
            quicksort(a, i + 1, hi, random);
            hi = i - 1;
        }
    }
}

int main(void)
{
    static int a[MAX];
    int n, runs = 100;
    double harmonic = 0;

    if (scanf("%d", &n) != 1 || n < 1 || n > MAX) {
        printf("Wrong input: n must be from 1 to %d\n", MAX);
        return 1;
    }
    for (int i = 0; i < n; i++)             /* sorted input */
        a[i] = i;
    quicksort(a, 0, n - 1, 0);
    printf("Sorted input, last pivot:   %lld comparisons\n", comparisons);

    comparisons = 0;
    for (int r = 0; r < runs; r++) {
        for (int i = 0; i < n; i++)
            a[i] = i;
        quicksort(a, 0, n - 1, 1);
    }
    printf("Sorted input, random pivot: %.1f on average (%d runs)\n",
           (double)comparisons / runs, runs);
    for (int i = 1; i <= n; i++)
        harmonic += 1.0 / i;
    printf("Theory: 2(n + 1)H(n) - 4n = %.1f\n",
           2 * (n + 1) * harmonic - 4.0 * n);
    return 0;
}
