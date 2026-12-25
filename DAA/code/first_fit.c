/* Bin packing with two simple rules: first fit, and first fit with
   the largest thing first. They are fast, but not always the best. */
#include <stdio.h>
#include <stdlib.h>
#define MAX 100

static int larger_first(const void *p, const void *q)
{
    int a = *(const int *)p, b = *(const int *)q;
    return (a < b) - (a > b);
}

static int first_fit(const int size[], int n, int capacity)
{
    int free_room[MAX], bins = 0;

    for (int i = 0; i < n; i++) {
        int b = 0;
        while (b < bins && free_room[b] < size[i])
            b++;
        if (b == bins)
            free_room[bins++] = capacity;       /* open a new bin */
        free_room[b] -= size[i];
        printf(" %d->%d", size[i], b + 1);
    }
    printf("\n");
    return bins;
}

int main(void)
{
    int n, capacity, size[MAX], sum = 0;

    if (scanf("%d %d", &capacity, &n) != 2 || capacity < 1
        || capacity > 10000 || n < 1 || n > MAX) {
        printf("Wrong input: size of a bin, then n (1 to %d)\n", MAX);
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &size[i]) != 1 || size[i] < 1
            || size[i] > capacity) {
            printf("Wrong input: each size from 1 to %d\n", capacity);
            return 1;
        }
        sum += size[i];
    }
    printf("First fit:    ");
    int f = first_fit(size, n, capacity);
    qsort(size, n, sizeof size[0], larger_first);
    printf("Largest first:");
    int d = first_fit(size, n, capacity);
    printf("Bins: %d and %d. At least %d are needed.\n",
           f, d, (sum + capacity - 1) / capacity);
    return 0;
}
