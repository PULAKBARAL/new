/* Bubble sort, selection sort and insertion sort on the same numbers.
   The program counts comparisons and swaps (or moves). */
#include <stdio.h>
#include <string.h>
#define MAX 1000

static long long comparisons, changes;

static void swap(int *x, int *y)
{
    int t = *x;
    *x = *y;
    *y = t;
    changes++;
}

static void bubble_sort(int a[], int n)
{
    int swapped = 1;
    for (int pass = 1; pass < n && swapped; pass++) {
        swapped = 0;
        for (int j = 0; j < n - pass; j++) {
            comparisons++;
            if (a[j] > a[j + 1]) {
                swap(&a[j], &a[j + 1]);
                swapped = 1;
            }
        }
    }                               /* a pass without a swap: stop */
}

static void selection_sort(int a[], int n)
{
    for (int i = 0; i < n - 1; i++) {
        int min = i;                /* place of the smallest number */
        for (int j = i + 1; j < n; j++) {
            comparisons++;
            if (a[j] < a[min])
                min = j;
        }
        if (min != i)
            swap(&a[i], &a[min]);
    }
}

static void insertion_sort(int a[], int n)
{
    for (int i = 1; i < n; i++) {
        int key = a[i], j = i - 1;
        while (j >= 0) {
            comparisons++;
            if (a[j] <= key)
                break;
            a[j + 1] = a[j];
            changes++;
            j--;
        }
        a[j + 1] = key;
    }
}

static void run(const char *name, void (*sort)(int[], int),
                const int a[], int n)
{
    int b[MAX + 1];
    if (n > 0)
        memcpy(b, a, n * sizeof a[0]);
    comparisons = changes = 0;
    sort(b, n);
    printf("%s", name);
    for (int i = 0; i < n; i++)
        printf(" %d", b[i]);
    printf("  (%lld comparisons, %lld changes)\n", comparisons, changes);
}

int main(void)
{
    int a[MAX + 1], n;

    if (scanf("%d", &n) != 1 || n < 0 || n > MAX) {
        printf("Wrong input: n must be from 0 to %d\n", MAX);
        return 1;
    }
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) {
            printf("Wrong input: type %d numbers\n", n);
            return 1;
        }
    run("Bubble:   ", bubble_sort, a, n);
    run("Selection:", selection_sort, a, n);
    run("Insertion:", insertion_sort, a, n);
    return 0;
}
