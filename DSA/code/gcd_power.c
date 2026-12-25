/* Two short recursions: Euclid's gcd and the fast power. */
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>

static int gcd(int a, int b)
{
    return b == 0 ? a : gcd(b, a % b);
}

/* the largest number whose square fits into long long */
#define ROOT 3037000499LL

/* x to the power n; ok becomes 0 if the result does not fit */
static long long power(int x, int n, int *ok)
{
    if (n == 0)
        return 1;
    long long half = power(x, n / 2, ok);       /* only one call! */
    if (half > ROOT || half < -ROOT) {
        *ok = 0;
        return 1;
    }
    long long r = half * half;
    if (n % 2 == 1) {
        if (x != 0 && r > LLONG_MAX / abs(x)) {
            *ok = 0;
            return 1;
        }
        r *= x;
    }
    return r;
}

int main(void)
{
    int a, b, x, n, ok = 1;

    if (scanf("%d %d %d %d", &a, &b, &x, &n) != 4 || a < 0 || b < 0
        || a + 0LL + b == 0 || x < -1000 || x > 1000 || n < 0
        || n > 1000) {
        printf("Wrong input: type a b x n\n");
        return 1;
    }
    printf("gcd(%d, %d) = %d\n", a, b, gcd(a, b));
    long long p = power(x, n, &ok);
    if (ok)
        printf("%d^%d = %lld\n", x, n, p);
    else
        printf("%d^%d is too large\n", x, n);
    return 0;
}
