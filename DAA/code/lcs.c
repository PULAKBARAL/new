/* Longest common subsequence of two words. */
#include <stdio.h>
#include <string.h>
#define MAX 100

static int larger(int a, int b)
{
    return a > b ? a : b;
}

int main(void)
{
    char x[MAX + 1], y[MAX + 1], lcs[MAX + 1];
    static int c[MAX + 1][MAX + 1];             /* starts with zeros */

    if (scanf("%100s %100s", x, y) != 2) {
        printf("Wrong input: type two words\n");
        return 1;
    }
    int m = strlen(x), n = strlen(y);

    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++)
            if (x[i - 1] == y[j - 1])
                c[i][j] = c[i - 1][j - 1] + 1;
            else
                c[i][j] = larger(c[i - 1][j], c[i][j - 1]);

    /* go back from the last cell and collect the letters */
    int i = m, j = n, k = c[m][n];
    lcs[k] = '\0';
    while (i > 0 && j > 0) {
        if (x[i - 1] == y[j - 1]) {
            lcs[--k] = x[i - 1];
            i--;
            j--;
        } else if (c[i - 1][j] >= c[i][j - 1]) {
            i--;
        } else {
            j--;
        }
    }
    printf("Length: %d\n", c[m][n]);
    printf("One longest common subsequence: %s\n",
           c[m][n] > 0 ? lcs : "(none)");
    return 0;
}
