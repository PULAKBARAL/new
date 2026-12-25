/* Freivalds: test A * B = C with random numbers, k rounds. */
#include <stdio.h>
#define MAX 50

static unsigned long long state;

static int random_bit(void)                 /* our own generator, so every */
{                                           /* computer prints the same */
    state = state * 6364136223846793005ULL + 1442695040888963407ULL;
    return (int)(state >> 60 & 1);
}

static int read_matrix(int m[MAX][MAX], int n)
{
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            if (scanf("%d", &m[i][j]) != 1)
                return 0;
    return 1;
}

static void times(int m[MAX][MAX], const long long v[], long long r[], int n)
{
    for (int i = 0; i < n; i++) {
        r[i] = 0;
        for (int j = 0; j < n; j++)
            r[i] += (long long)m[i][j] * v[j];
    }
}

int main(void)
{
    static int a[MAX][MAX], b[MAX][MAX], c[MAX][MAX];
    long long r[MAX], br[MAX], abr[MAX], cr[MAX];
    int n, k;

    if (scanf("%d %d %llu", &n, &k, &state) != 3 || n < 1 || n > MAX
        || k < 1 || k > 60) {
        printf("Wrong input: type n, the rounds k and a seed\n");
        return 1;
    }
    if (!read_matrix(a, n) || !read_matrix(b, n) || !read_matrix(c, n)) {
        printf("Wrong input: a number is missing\n");
        return 1;
    }
    for (int round = 1; round <= k; round++) {
        for (int i = 0; i < n; i++)
            r[i] = random_bit();
        times(b, r, br, n);
        times(a, br, abr, n);
        times(c, r, cr, n);
        for (int i = 0; i < n; i++)
            if (abr[i] != cr[i]) {
                printf("No, C is wrong (found in round %d)\n", round);
                return 0;
            }
    }
    printf("Probably yes (%d rounds)\n", k);
    return 0;
}
