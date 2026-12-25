/* Merge two sorted linked lists. No new nodes, only links change. */
#include <stdio.h>
#include <stdlib.h>

struct node {
    int data;
    struct node *next;
};

static void free_list(struct node *p)
{
    while (p != NULL) {
        struct node *next = p->next;
        free(p);
        p = next;
    }
}

/* reads n and n sorted numbers; returns 1 if the input is right */
static int read_list(struct node **head)
{
    struct node **end = head;           /* the place for the next link */
    int n;

    if (scanf("%d", &n) != 1 || n < 0 || n > 1000)
        return 0;
    for (int i = 0, old = 0; i < n; i++) {
        int x;
        if (scanf("%d", &x) != 1 || (i > 0 && x < old))
            return 0;
        struct node *p = malloc(sizeof *p);
        if (p == NULL)
            return 0;
        p->data = old = x;
        p->next = NULL;
        *end = p;
        end = &p->next;
    }
    return 1;
}

static struct node *merge(struct node *a, struct node *b)
{
    struct node first = {0, NULL}, *end = &first;   /* helper node */

    while (a != NULL && b != NULL) {
        if (a->data <= b->data) {
            end->next = a;
            a = a->next;
        } else {
            end->next = b;
            b = b->next;
        }
        end = end->next;
    }
    end->next = a != NULL ? a : b;      /* the rest is already sorted */
    return first.next;
}

int main(void)
{
    struct node *a = NULL, *b = NULL;

    if (!read_list(&a) || !read_list(&b)) {
        printf("Wrong input: type n and n sorted numbers, two times\n");
        free_list(a);
        free_list(b);
        return 1;
    }
    a = merge(a, b);
    printf("Merged:");
    for (struct node *p = a; p != NULL; p = p->next)
        printf(" %d", p->data);
    printf("\n");
    free_list(a);
    return 0;
}
