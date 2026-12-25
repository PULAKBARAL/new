/* Rod cutting: cut a rod of length n so that the pieces bring the
   best price. */
#include <stdio.h>
#define MAX 100

int main(void)
{
    int n, price[MAX + 1], best[MAX + 1], first[MAX + 1];

    if (scanf("%d", &n) != 1 || n < 1 || n > MAX) {
        printf("Wrong input: n must be from 1 to %d\n", MAX);
        return 1;
    }
    for (int i = 1; i <= n; i++)
        if (scanf("%d", &price[i]) != 1 || price[i] < 0
            || price[i] > 1000000) {
            printf("Wrong input: type %d prices from 0 to 1000000\n", n);
            return 1;
        }

    best[0] = 0;
    for (int len = 1; len <= n; len++) {        /* small to large */
        best[len] = -1;
        for (int i = 1; i <= len; i++)          /* first piece */
            if (price[i] + best[len - i] > best[len]) {
                best[len] = price[i] + best[len - i];
                first[len] = i;
            }
    }

    printf("Best price: %d\nPieces:", best[n]);
    for (int len = n; len > 0; len -= first[len])
        printf(" %d", first[len]);
    printf("\n");
    return 0;
}
