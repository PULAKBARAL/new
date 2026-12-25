/* Fibonacci in three ways: plain recursion, recursion with memory
   (top-down), and a table (bottom-up). */
#include <stdio.h>
#define MAX 90

static long long calls;

static long long plain(int n)                   /* Theta(1.618^n) */
{
    calls++;
    return n < 2 ? n : plain(n - 1) + plain(n - 2);
}

static long long top_down(int n, long long memo[])      /* O(n) */
{
    calls++;
    if (n < 2)
        return n;
    if (memo[n] < 0)                            /* not known yet */
        memo[n] = top_down(n - 1, memo) + top_down(n - 2, memo);
    return memo[n];
}

static long long bottom_up(int n)               /* O(n), O(1) space */
{
    long long a = 0, b = 1;                     /* F(0) and F(1) */
    for (int i = 0; i < n; i++) {
        long long next = a + b;
        a = b;
        b = next;
    }
    return a;
}

int main(void)
{
    int n;
    long long memo[MAX + 1];

    if (scanf("%d", &n) != 1 || n < 0 || n > MAX) {
        printf("Wrong input: n must be from 0 to %d\n", MAX);
        return 1;
    }
    for (int i = 0; i <= n; i++)
        memo[i] = -1;

    if (n <= 30) {
        long long r = plain(n);
        printf("Plain recursion: %lld with %lld calls\n", r, calls);
    } else {
        printf("Plain recursion: too slow for n > 30\n");
    }
    calls = 0;
    long long r = top_down(n, memo);
    printf("Top-down:        %lld with %lld calls\n", r, calls);
    printf("Bottom-up:       %lld with %d steps\n", bottom_up(n), n);
    return 0;
}
