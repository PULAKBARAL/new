/* Radix sort for numbers >= 0. Each pass is a stable counting sort
   by one decimal digit, beginning with the last digit. */
#include <stdio.h>
#include <string.h>
#define MAX 1000

static void sort_by_digit(int a[], int n, int place)
{
    int count[10] = {0}, out[MAX];

    for (int i = 0; i < n; i++)
        count[a[i] / place % 10]++;
    for (int d = 1; d < 10; d++)            /* count[d] = numbers */
        count[d] += count[d - 1];           /* with digit <= d */
    for (int i = n - 1; i >= 0; i--)        /* from the right: stable */
        out[--count[a[i] / place % 10]] = a[i];
    memcpy(a, out, n * sizeof a[0]);
}

int main(void)
{
    int a[MAX], n, max = 0;

    if (scanf("%d", &n) != 1 || n < 1 || n > MAX) {
        printf("Wrong input: n must be from 1 to %d\n", MAX);
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &a[i]) != 1 || a[i] < 0 || a[i] > 99999999) {
            printf("Wrong input: numbers from 0 to 99999999\n");
            return 1;
        }
        if (a[i] > max)
            max = a[i];
    }
    for (int place = 1; max / place > 0; place *= 10) {
        sort_by_digit(a, n, place);
        printf("After place %d:", place);
        for (int i = 0; i < n; i++)
            printf(" %d", a[i]);
        printf("\n");
    }
    printf("Sorted:");
    for (int i = 0; i < n; i++)
        printf(" %d", a[i]);
    printf("\n");
    return 0;
}
