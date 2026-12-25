/* Activity selection: as many activities as possible in one room. */
#include <stdio.h>
#include <stdlib.h>
#define MAX 100

struct activity {
    int number;
    int start;
    int finish;
};

/* for qsort: the earlier finish time comes first */
static int by_finish(const void *p, const void *q)
{
    const struct activity *a = p, *b = q;
    if (a->finish != b->finish)
        return a->finish < b->finish ? -1 : 1;
    return a->number - b->number;
}

int main(void)
{
    struct activity a[MAX];
    int n;

    if (scanf("%d", &n) != 1 || n < 1 || n > MAX) {
        printf("Wrong input: n must be from 1 to %d\n", MAX);
        return 1;
    }
    for (int i = 0; i < n; i++) {
        a[i].number = i + 1;
        if (scanf("%d %d", &a[i].start, &a[i].finish) != 2
            || a[i].start < 0 || a[i].start >= a[i].finish) {
            printf("Wrong input: need 0 <= start < finish\n");
            return 1;
        }
    }

    qsort(a, n, sizeof a[0], by_finish);    /* O(n log n) */

    int count = 0, room_free_at = 0;
    printf("Taken:");
    for (int i = 0; i < n; i++)             /* O(n) */
        if (a[i].start >= room_free_at) {
            printf(" %d(%d-%d)", a[i].number, a[i].start, a[i].finish);
            room_free_at = a[i].finish;
            count++;
        }
    printf("\nNumber of activities: %d\n", count);
    return 0;
}
