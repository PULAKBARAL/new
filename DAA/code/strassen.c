/* Strassen's matrix multiplication. n must be a power of 2. */
#include <stdio.h>
#define MAX 16

static long mults;                          /* multiplications */

/* z = x + sign * y, all are n x n */
static void add(int n, int x[MAX][MAX], int y[MAX][MAX], int sign,
                int z[MAX][MAX])
{
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            z[i][j] = x[i][j] + sign * y[i][j];
}

static void strassen(int n, int a[MAX][MAX], int b[MAX][MAX],
                     int c[MAX][MAX])
{
    if (n == 1) {
        c[0][0] = a[0][0] * b[0][0];
        mults++;
        return;
    }
    int h = n / 2;
    int a11[MAX][MAX], a12[MAX][MAX], a21[MAX][MAX], a22[MAX][MAX];
    int b11[MAX][MAX], b12[MAX][MAX], b21[MAX][MAX], b22[MAX][MAX];
    int p[8][MAX][MAX], s[MAX][MAX], t[MAX][MAX];

    for (int i = 0; i < h; i++)             /* divide */
        for (int j = 0; j < h; j++) {
            a11[i][j] = a[i][j];
            a12[i][j] = a[i][j + h];
            a21[i][j] = a[i + h][j];
            a22[i][j] = a[i + h][j + h];
            b11[i][j] = b[i][j];
            b12[i][j] = b[i][j + h];
            b21[i][j] = b[i + h][j];
            b22[i][j] = b[i + h][j + h];
        }

    add(h, b12, b22, -1, s);                /* conquer: 7 products */
    strassen(h, a11, s, p[1]);
    add(h, a11, a12, 1, s);
    strassen(h, s, b22, p[2]);
    add(h, a21, a22, 1, s);
    strassen(h, s, b11, p[3]);
    add(h, b21, b11, -1, s);
    strassen(h, a22, s, p[4]);
    add(h, a11, a22, 1, s);
    add(h, b11, b22, 1, t);
    strassen(h, s, t, p[5]);
    add(h, a12, a22, -1, s);
    add(h, b21, b22, 1, t);
    strassen(h, s, t, p[6]);
    add(h, a11, a21, -1, s);
    add(h, b11, b12, 1, t);
    strassen(h, s, t, p[7]);

    for (int i = 0; i < h; i++)             /* combine */
        for (int j = 0; j < h; j++) {
            c[i][j] = p[5][i][j] + p[4][i][j] - p[2][i][j] + p[6][i][j];
            c[i][j + h] = p[1][i][j] + p[2][i][j];
            c[i + h][j] = p[3][i][j] + p[4][i][j];
            c[i + h][j + h] = p[5][i][j] + p[1][i][j]
                            - p[3][i][j] - p[7][i][j];
        }
}

static int read_matrix(int n, int m[MAX][MAX])
{
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            if (scanf("%d", &m[i][j]) != 1 || m[i][j] < -100
                || m[i][j] > 100)
                return 0;
    return 1;
}

int main(void)
{
    int n, a[MAX][MAX], b[MAX][MAX], c[MAX][MAX];

    if (scanf("%d", &n) != 1 || (n != 1 && n != 2 && n != 4
                                 && n != 8 && n != 16)) {
        printf("Wrong input: n must be 1, 2, 4, 8 or 16\n");
        return 1;
    }
    if (!read_matrix(n, a) || !read_matrix(n, b)) {
        printf("Wrong input: need 2 matrices, numbers -100 to 100\n");
        return 1;
    }
    strassen(n, a, b, c);
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++)
            printf("%d%c", c[i][j], j == n - 1 ? '\n' : ' ');
    }
    printf("Multiplications: %ld (usual way: %d)\n", mults, n * n * n);
    return 0;
}
