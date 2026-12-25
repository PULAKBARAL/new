/* Counts how many times the innermost line of four loops runs. */
#include <stdio.h>

int main(void)
{
    int n;
    long long one = 0, square = 0, triangle = 0, half = 0;

    if (scanf("%d", &n) != 1 || n < 0 || n > 1000) {
        printf("Wrong input: n must be a number from 0 to 1000\n");
        return 1;
    }

    for (int i = 0; i < n; i++)
        one++;                              /* n times */

    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            square++;                       /* n * n times */

    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            triangle++;                     /* n(n - 1)/2 times */

    for (int i = n; i > 1; i = i / 2)
        half++;                             /* about log2(n) times */

    printf("n = %d\n", n);
    printf("one loop:          %lld\n", one);
    printf("two loops:         %lld\n", square);
    printf("j starts at i + 1: %lld\n", triangle);
    printf("i becomes half:    %lld\n", half);
    return 0;
}
