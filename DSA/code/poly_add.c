/* Add two polynomials. Terms are sorted, the largest exponent first. */
#include <stdio.h>
#define MAX 50

struct term {
    int coef, exp;
};

static int read_poly(struct term p[])
{
    int n;

    if (scanf("%d", &n) != 1 || n < 0 || n > MAX)
        return -1;
    for (int i = 0; i < n; i++) {
        if (scanf("%d %d", &p[i].coef, &p[i].exp) != 2 || p[i].exp < 0
            || p[i].coef == 0 || p[i].coef < -1000000
            || p[i].coef > 1000000)
            return -1;
        if (i > 0 && p[i].exp >= p[i - 1].exp)
            return -1;
    }
    return n;
}

static int add(const struct term p[], int m, const struct term q[], int n,
               struct term r[])
{
    int i = 0, j = 0, k = 0;

    while (i < m || j < n) {
        if (j == n || (i < m && p[i].exp > q[j].exp)) {
            r[k++] = p[i++];
        } else if (i == m || q[j].exp > p[i].exp) {
            r[k++] = q[j++];
        } else {                            /* same exponent */
            int c = p[i].coef + q[j].coef;
            if (c != 0) {
                r[k].coef = c;
                r[k].exp = p[i].exp;
                k++;
            }
            i++;
            j++;
        }
    }
    return k;
}

int main(void)
{
    struct term p[MAX], q[MAX], r[2 * MAX];
    int m = read_poly(p), n = m < 0 ? -1 : read_poly(q);

    if (n < 0) {
        printf("Wrong input\n");
        return 1;
    }
    int k = add(p, m, q, n, r);
    printf("Sum:");
    if (k == 0)
        printf(" 0");
    for (int i = 0; i < k; i++)
        printf("%s%dx^%d", i ? " + " : " ", r[i].coef, r[i].exp);
    printf("\n");
    return 0;
}
