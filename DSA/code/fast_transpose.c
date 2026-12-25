/* Sparse matrix as triplets (row, column, value) and its fast transpose. */
#include <stdio.h>
#define MAX 50

struct triplet {
    int row, col, value;
};

static void fast_transpose(const struct triplet a[], int k, int cols,
                           struct triplet b[])
{
    int start[MAX + 1] = {0};

    for (int i = 0; i < k; i++)         /* count, one place to the right */
        start[a[i].col + 1]++;
    for (int c = 1; c <= cols; c++)     /* now start[c] = first line of c */
        start[c] += start[c - 1];
    for (int i = 0; i < k; i++) {
        int p = start[a[i].col]++;
        b[p].row = a[i].col;
        b[p].col = a[i].row;
        b[p].value = a[i].value;
    }
}

static void show(const char *name, const struct triplet t[], int k)
{
    printf("%s\n", name);
    for (int i = 0; i < k; i++)
        printf("%d %d %d\n", t[i].row, t[i].col, t[i].value);
}

int main(void)
{
    static struct triplet a[MAX * MAX], b[MAX * MAX];
    int m, n, x, k = 0;

    if (scanf("%d %d", &m, &n) != 2 || m < 1 || m > MAX || n < 1 || n > MAX) {
        printf("Wrong input: rows and columns must be from 1 to %d\n", MAX);
        return 1;
    }
    for (int i = 0; i < m; i++)
        for (int j = 0; j < n; j++) {
            if (scanf("%d", &x) != 1) {
                printf("Wrong input: type %d numbers\n", m * n);
                return 1;
            }
            if (x != 0) {
                a[k].row = i;
                a[k].col = j;
                a[k].value = x;
                k++;
            }
        }
    fast_transpose(a, k, n, b);
    show("Matrix: row column value", a, k);
    show("Transpose: row column value", b, k);
    return 0;
}
