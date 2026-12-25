/* Heapsort with a max-heap. Children of i: 2i + 1 and 2i + 2. */
#include <stdio.h>
#define MAX 1000

static void swap(int *x, int *y)
{
    int t = *x;
    *x = *y;
    *y = t;
}

/* The subtrees of i are heaps. Let a[i] go down to its place. */
static void sift_down(int a[], int size, int i)
{
    while (2 * i + 1 < size) {              /* there is a left child */
        int big = 2 * i + 1;
        if (big + 1 < size && a[big + 1] > a[big])
            big++;                          /* the right one is larger */
        if (a[i] >= a[big])
            return;
        swap(&a[i], &a[big]);
        i = big;
    }
}

static void print(const char *name, const int a[], int n)
{
    printf("%s", name);
    for (int i = 0; i < n; i++)
        printf(" %d", a[i]);
    printf("\n");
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

    for (int i = n / 2 - 1; i >= 0; i--)    /* build the heap: O(n) */
        sift_down(a, n, i);
    print("Max-heap:", a, n);

    for (int end = n - 1; end > 0; end--) { /* n - 1 times O(log n) */
        swap(&a[0], &a[end]);               /* largest to the end */
        sift_down(a, end, 0);
    }
    print("Sorted:  ", a, n);
    return 0;
}
