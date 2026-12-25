/* 2 to the power n with two recursive functions.
   One call each time, or two calls each time: the same answer,
   but a very different number of calls. */
#include <stdio.h>

static long long calls;

long long power_one_call(int n)     /* T(n) = T(n - 1) + 1 */
{
    calls++;
    if (n == 0)
        return 1;
    return 2 * power_one_call(n - 1);
}

long long power_two_calls(int n)    /* T(n) = 2T(n - 1) + 1 */
{
    calls++;
    if (n == 0)
        return 1;
    return power_two_calls(n - 1) + power_two_calls(n - 1);
}

int main(void)
{
    int n;

    if (scanf("%d", &n) != 1 || n < 0 || n > 25) {
        printf("Wrong input: n must be from 0 to 25\n");
        return 1;
    }
    calls = 0;
    long long r = power_one_call(n);
    printf("one call:  result %lld, calls %lld\n", r, calls);
    calls = 0;
    r = power_two_calls(n);
    printf("two calls: result %lld, calls %lld\n", r, calls);
    return 0;
}
