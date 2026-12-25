/* Shell sort with the gaps n/2, n/4, ..., 1. */
#include <stdio.h>
#define MAX 1000

static void shell_sort(int a[], int n)
{
    for (int gap = n / 2; gap > 0; gap = gap / 2) {
        for (int i = gap; i < n; i++) {     /* insertion sort */
            int key = a[i], j = i;          /* with steps of gap */
            while (j >= gap && a[j - gap] > key) {
                a[j] = a[j - gap];
                j = j - gap;
            }
            a[j] = key;
        }
        printf("After gap %d:", gap);
        for (int i = 0; i < n; i++)
            printf(" %d", a[i]);
        printf("\n");
    }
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
    shell_sort(a, n);
    printf("Sorted:");
    for (int i = 0; i < n; i++)
        printf(" %d", a[i]);
    printf("\n");
    return 0;
}
