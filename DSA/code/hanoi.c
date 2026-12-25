/* Tower of Hanoi: 2^n - 1 moves. */
#include <stdio.h>
#define SHOW 6                          /* show the moves up to n = 6 */

static long long hanoi(int n, char from, char to, char help, int show)
{
    if (n == 0)                         /* base case: nothing to move */
        return 0;
    long long moves = hanoi(n - 1, from, help, to, show);
    if (show)
        printf("disc %d: %c -> %c\n", n, from, to);
    moves++;
    return moves + hanoi(n - 1, help, to, from, show);
}

int main(void)
{
    int n;

    if (scanf("%d", &n) != 1 || n < 0 || n > 25) {
        printf("Wrong input: n must be from 0 to 25\n");
        return 1;
    }
    printf("Moves: %lld\n", hanoi(n, 'A', 'C', 'B', n <= SHOW));
    return 0;
}
