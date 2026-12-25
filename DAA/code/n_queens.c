/* N queens with backtracking: prints the first solution and counts
   all solutions. */
#include <stdio.h>
#include <stdlib.h>
#define MAX 10

static int column[MAX];             /* column[r] = column in row r */
static long long solutions;

/* Can a queen stand in row r, column c? Rows 0..r-1 are used. */
static int safe(int r, int c)
{
    for (int i = 0; i < r; i++)
        if (column[i] == c || abs(column[i] - c) == r - i)
            return 0;
    return 1;
}

static void print_board(int n)
{
    for (int r = 0; r < n; r++) {
        for (int c = 0; c < n; c++)
            printf(column[r] == c ? " Q" : " .");
        printf("\n");
    }
}

static void place(int r, int n)
{
    if (r == n) {                   /* all rows have a queen */
        solutions++;
        if (solutions == 1)
            print_board(n);
        return;
    }
    for (int c = 0; c < n; c++)
        if (safe(r, c)) {
            column[r] = c;          /* choose */
            place(r + 1, n);        /* go deeper */
        }                           /* the next c replaces the choice */
}

int main(void)
{
    int n;

    if (scanf("%d", &n) != 1 || n < 1 || n > MAX) {
        printf("Wrong input: n must be from 1 to %d\n", MAX);
        return 1;
    }
    place(0, n);
    printf("Number of solutions for n = %d: %lld\n", n, solutions);
    return 0;
}
