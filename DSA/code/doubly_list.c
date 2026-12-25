/* Doubly linked list. Commands: f x, e x (front, end), a x y (insert y
   after x), d x (delete), q. It shows the list in both directions. */
#include <stdio.h>
#include <stdlib.h>

struct node {
    int data;
    struct node *prev, *next;
};

static struct node *head, *tail;

/* put x between two neighbours; NULL means: there is no node */
static void insert_between(struct node *left, int x, struct node *right)
{
    struct node *p = malloc(sizeof *p);

    if (p == NULL) {
        printf("Not enough memory\n");
        exit(1);
    }
    p->data = x;
    p->prev = left;
    p->next = right;
    if (left != NULL)
        left->next = p;
    else
        head = p;
    if (right != NULL)
        right->prev = p;
    else
        tail = p;
}

static void delete_node(struct node *p)     /* Theta(1) */
{
    if (p->prev != NULL)
        p->prev->next = p->next;
    else
        head = p->next;
    if (p->next != NULL)
        p->next->prev = p->prev;
    else
        tail = p->prev;
    free(p);
}

static struct node *find(int x)
{
    struct node *p = head;

    while (p != NULL && p->data != x)
        p = p->next;
    return p;
}

static void show(void)
{
    printf("Forward:");
    for (struct node *p = head; p != NULL; p = p->next)
        printf(" %d", p->data);
    printf("\nBackward:");
    for (struct node *p = tail; p != NULL; p = p->prev)
        printf(" %d", p->data);
    printf("\n");
}

int main(void)
{
    char c;
    int x, y, ok = 1;

    while (ok && scanf(" %c", &c) == 1 && c != 'q') {
        ok = scanf("%d", &x) == 1;
        if (ok && c == 'f') {
            insert_between(NULL, x, head);
        } else if (ok && c == 'e') {
            insert_between(tail, x, NULL);
        } else if (ok && c == 'a' && scanf("%d", &y) == 1) {
            struct node *p = find(x);
            if (p != NULL)
                insert_between(p, y, p->next);
            else
                printf("%d is not in the list\n", x);
        } else if (ok && c == 'd') {
            struct node *p = find(x);
            if (p != NULL)
                delete_node(p);
            else
                printf("%d is not in the list\n", x);
        } else {
            ok = 0;
        }
        if (ok)
            show();
        else
            printf("Wrong input\n");
    }
    while (head != NULL)
        delete_node(head);
    return ok ? 0 : 1;
}
