/* Insert and delete in an array. Commands: i pos x, d pos, q = end. */
#include <stdio.h>
#define MAX 10

static int insert_at(int a[], int n, int pos, int x)
{
    if (n == MAX || pos < 0 || pos > n)
        return 0;
    for (int i = n; i > pos; i--)       /* from the end, or we lose numbers */
        a[i] = a[i - 1];
    a[pos] = x;
    return 1;
}

static int delete_at(int a[], int n, int pos)
{
    if (pos < 0 || pos >= n)
        return 0;
    for (int i = pos; i < n - 1; i++)   /* from the front */
        a[i] = a[i + 1];
    return 1;
}

int main(void)
{
    int a[MAX], n = 0, pos, x;
    char c;

    while (scanf(" %c", &c) == 1 && c != 'q') {
        if (c == 'i' && scanf("%d %d", &pos, &x) == 2) {
            if (insert_at(a, n, pos, x))
                n++;
            else
                printf("Cannot insert at %d\n", pos);
        } else if (c == 'd' && scanf("%d", &pos) == 1) {
            if (delete_at(a, n, pos))
                n--;
            else
                printf("Cannot delete at %d\n", pos);
        } else {
            printf("Wrong input\n");
            return 1;
        }
        printf("n = %d:", n);
        for (int i = 0; i < n; i++)
            printf(" %d", a[i]);
        printf("\n");
    }
    return 0;
}
