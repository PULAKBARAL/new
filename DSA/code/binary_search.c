/* Binary search with a loop. The array must be sorted. */
#include <stdio.h>
#define MAX 1000

/* Returns a position of key in a[0..n-1], or -1. */
static int binary_search(const int a[], int n, int key, int *looks)
{
    int lo = 0, hi = n - 1;

    *looks = 0;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        (*looks)++;
        if (a[mid] == key)
            return mid;
        if (a[mid] < key)
            lo = mid + 1;           /* go on with the right side */
        else
            hi = mid - 1;           /* go on with the left side */
    }
    return -1;
}

int main(void)
{
    int a[MAX + 1], n, key, looks;

    if (scanf("%d", &n) != 1 || n < 0 || n > MAX) {
        printf("Wrong input: n must be from 0 to %d\n", MAX);
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1) {
            printf("Wrong input: type %d numbers\n", n);
            return 1;
        }
        if (i > 0 && a[i] < a[i - 1]) {
            printf("Wrong input: the numbers must be sorted\n");
            return 1;
        }
    }
    if (scanf("%d", &key) != 1) {
        printf("Wrong input: type the number to search\n");
        return 1;
    }
    int pos = binary_search(a, n, key, &looks);
    if (pos >= 0)
        printf("%d is at position %d", key, pos);
    else
        printf("%d is not in the array", key);
    printf(" (looked at %d numbers)\n", looks);
    return 0;
}
