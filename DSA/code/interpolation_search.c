/* Interpolation search: guess the place from the value. */
#include <stdio.h>
#define MAX 1000

static int interpolation_search(const int a[], int n, int key,
                                int *looks)
{
    int lo = 0, hi = n - 1;

    *looks = 0;
    while (lo <= hi && key >= a[lo] && key <= a[hi]) {
        int pos = lo;
        if (a[hi] != a[lo])             /* do not divide by zero */
            pos = lo + (int)(((long long)key - a[lo]) * (hi - lo)
                             / ((long long)a[hi] - a[lo]));
        (*looks)++;
        if (a[pos] == key)
            return pos;
        if (a[pos] < key)
            lo = pos + 1;
        else
            hi = pos - 1;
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
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1 || (i > 0 && a[i] < a[i - 1])) {
            printf("Wrong input: type %d sorted numbers\n", n);
            return 1;
        }
    if (scanf("%d", &key) != 1) {
        printf("Wrong input: type the number to search\n");
        return 1;
    }
    int pos = interpolation_search(a, n, key, &looks);
    if (pos >= 0)
        printf("%d is at position %d", key, pos);
    else
        printf("%d is not in the array", key);
    printf(" (looked at %d numbers)\n", looks);
    return 0;
}
