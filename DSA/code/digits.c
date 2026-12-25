/* Three small recursions on a number: sum of digits, digits turned
   around, binary form. */
#include <stdio.h>

static int digit_sum(int n)
{
    return n < 10 ? n : n % 10 + digit_sum(n / 10);
}

static void turned(int n)               /* print first, then call */
{
    printf("%d", n % 10);
    if (n >= 10)
        turned(n / 10);
}

static void binary(int n)               /* call first, then print */
{
    if (n >= 2)
        binary(n / 2);
    printf("%d", n % 2);
}

int main(void)
{
    int n;

    if (scanf("%d", &n) != 1 || n < 0) {
        printf("Wrong input: type a number that is not negative\n");
        return 1;
    }
    printf("Sum of digits: %d\n", digit_sum(n));
    printf("Turned around: ");
    turned(n);
    printf("\nBinary: ");
    binary(n);
    printf("\n");
    return 0;
}
