/* All orders of n different letters (n! lines). */
#include <stdio.h>
#include <string.h>
#define MAX 7

static int count;

static void swap(char *a, char *b)
{
    char t = *a;
    *a = *b;
    *b = t;
}

/* the places 0 .. k-1 are fixed, fill the places k .. n-1 */
static void permute(char s[], int k, int n)
{
    if (k == n) {
        printf("%s\n", s);
        count++;
        return;
    }
    for (int i = k; i < n; i++) {
        swap(&s[k], &s[i]);
        permute(s, k + 1, n);
        swap(&s[k], &s[i]);             /* go back to the old order */
    }
}

int main(void)
{
    char s[MAX + 2];

    if (scanf("%8s", s) != 1 || strlen(s) > MAX) {
        printf("Wrong input: type 1 to %d letters\n", MAX);
        return 1;
    }
    permute(s, 0, (int)strlen(s));
    printf("Number: %d\n", count);
    return 0;
}
