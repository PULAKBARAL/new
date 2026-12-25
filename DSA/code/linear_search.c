/* Linear search. It also counts the comparisons. */
#include <stdio.h>
#define MAX 100

/* Returns the position of key in a[0..n-1], or -1. */
int linear_search(const int a[], int n, int key, int *comparisons)
{
    *comparisons = 0;
    for (int i = 0; i < n; i++) {
        (*comparisons)++;
        if (a[i] == key)
            return i;           /* found: stop now */
    }
    return -1;                  /* all n elements were different */
}

int main(void)
{
    int a[MAX], n, key, comparisons;

    if (scanf("%d", &n) != 1 || n < 0 || n > MAX) {
        printf("Wrong input: n must be from 0 to %d\n", MAX);
        return 1;
    }
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) {
            printf("Wrong input: type %d numbers\n", n);
            return 1;
        }
    if (scanf("%d", &key) != 1) {
        printf("Wrong input: type the number to search\n");
        return 1;
    }

    int pos = linear_search(a, n, key, &comparisons);
    if (pos >= 0)
        printf("%d is at position %d\n", key, pos);
    else
        printf("%d is not in the array\n", key);
    printf("Comparisons: %d\n", comparisons);
    return 0;
}
