/* Insertion sort. It also counts comparisons and moves. */
#include <stdio.h>
#define MAX 1000

void insertion_sort(int a[], int n, long long *comparisons, long long *moves)
{
    *comparisons = *moves = 0;
    for (int i = 1; i < n; i++) {
        /* here a[0..i-1] is sorted: this is the loop invariant */
        int key = a[i];
        int j = i - 1;
        while (j >= 0) {
            (*comparisons)++;
            if (a[j] <= key)
                break;
            a[j + 1] = a[j];        /* move one place to the right */
            (*moves)++;
            j--;
        }
        a[j + 1] = key;
    }
}

int main(void)
{
    int a[MAX], n;
    long long comparisons, moves;

    if (scanf("%d", &n) != 1 || n < 0 || n > MAX) {
        printf("Wrong input: n must be from 0 to %d\n", MAX);
        return 1;
    }
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) {
            printf("Wrong input: type %d numbers\n", n);
            return 1;
        }

    insertion_sort(a, n, &comparisons, &moves);

    printf("Sorted:");
    for (int i = 0; i < n; i++)
        printf(" %d", a[i]);
    printf("\nComparisons: %lld, moves: %lld\n", comparisons, moves);
    return 0;
}
