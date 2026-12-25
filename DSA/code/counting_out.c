/* Circular list: n children stand in a circle, every k-th one leaves. */
#include <stdio.h>
#include <stdlib.h>

struct node {
    int data;
    struct node *next;
};

int main(void)
{
    int n, k;
    struct node *last = NULL;           /* a pointer to the last node */

    if (scanf("%d %d", &n, &k) != 2 || n < 1 || n > 1000 || k < 1
        || k > 1000) {
        printf("Wrong input: n and k must be from 1 to 1000\n");
        return 1;
    }
    for (int i = 1; i <= n; i++) {
        struct node *p = malloc(sizeof *p);
        if (p == NULL) {
            printf("Not enough memory\n");
            exit(1);
        }
        p->data = i;
        if (last == NULL) {
            p->next = p;                /* one node points to itself */
        } else {
            p->next = last->next;
            last->next = p;
        }
        last = p;
    }

    struct node *before = last;         /* the node before the first */
    printf("Out:");
    while (before->next != before) {
        for (int i = 1; i < k; i++)
            before = before->next;
        struct node *out = before->next;
        printf(" %d", out->data);
        before->next = out->next;
        free(out);
    }
    printf("\nLast child: %d\n", before->data);
    free(before);
    return 0;
}
