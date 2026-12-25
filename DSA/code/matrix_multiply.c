/* Multiply an m x n matrix with an n x p matrix: m * n * p steps. */
#include <stdio.h>
#define MAX 20

static int read_matrix(int a[MAX][MAX], int rows, int cols)
{
    for (int i = 0; i < rows; i++)
        for (int j = 0; j < cols; j++)
            if (scanf("%d", &a[i][j]) != 1 || a[i][j] < -1000000
                || a[i][j] > 1000000)
                return 0;
    return 1;
}

int main(void)
{
    int a[MAX][MAX], b[MAX][MAX], m, n, p;

    if (scanf("%d %d %d", &m, &n, &p) != 3 || m < 1 || n < 1 || p < 1
        || m > MAX || n > MAX || p > MAX) {
        printf("Wrong input: use sizes from 1 to %d\n", MAX);
        return 1;
    }
    if (!read_matrix(a, m, n) || !read_matrix(b, n, p)) {
        printf("Wrong input: type numbers from -1000000 to 1000000\n");
        return 1;
    }
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < p; j++) {
            long long sum = 0;              /* new for each element */
            for (int k = 0; k < n; k++)
                sum += (long long)a[i][k] * b[k][j];
            printf("%lld%c", sum, j == p - 1 ? '\n' : ' ');
        }
    }
    return 0;
}
