/* Computes T(n) = a T(n/b) + n^d with T(1) = 1 for n = b, b^2, ...
   and tells which case of the Master theorem it is. */
#include <stdio.h>
#include <math.h>

double T(double n, int a, int b, int d)
{
    if (n <= 1)
        return 1;
    return a * T(n / b, a, b, d) + pow(n, d);
}

int main(void)
{
    int a, b, d;

    if (scanf("%d %d %d", &a, &b, &d) != 3
        || a < 1 || a > 16 || b < 2 || b > 16 || d < 0 || d > 4) {
        printf("Wrong input: need a (1-16), b (2-16), d (0-4)\n");
        return 1;
    }

    long long bd = 1;                   /* b to the power d */
    for (int i = 0; i < d; i++)
        bd *= b;

    double e = log(a) / log(b);         /* log base b of a */
    if (a > bd)
        printf("Case 1: a > b^d, T(n) grows like n^%.3f\n", e);
    else if (a == bd)
        printf("Case 2: a = b^d, T(n) grows like n^%d log n\n", d);
    else
        printf("Case 3: a < b^d, T(n) grows like n^%d\n", d);

    double n = 1;
    for (int i = 1; i <= 5; i++) {
        n *= b;
        double t = T(n, a, b, d);
        if (t > 9e15)               /* double is not exact any more */
            break;
        printf("n = %.0f  T(n) = %.0f\n", n, t);
    }
    return 0;
}
