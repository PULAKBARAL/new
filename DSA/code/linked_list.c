/* Singly linked list. Commands: f x (front), e x (end), s x (search),
   d x (delete), r (reverse), q (end of the program). */
#include <stdio.h>
#include <stdlib.h>

struct node {
    int data;
    struct node *next;
};

static struct node *new_node(int x, struct node *next)
{
    struct node *p = malloc(sizeof *p);

    if (p == NULL) {
        printf("Not enough memory\n");
        exit(1);
    }
    p->data = x;
    p->next = next;
    return p;
}

static struct node *add_end(struct node *head, int x)
{
    if (head == NULL)
        return new_node(x, NULL);
    struct node *p = head;
    while (p->next != NULL)
        p = p->next;
    p->next = new_node(x, NULL);
    return head;
}

static int position(const struct node *p, int x)
{
    for (int i = 0; p != NULL; p = p->next, i++)
        if (p->data == x)
            return i;
    return -1;
}

static struct node *delete_value(struct node *head, int x)
{
    struct node *cur = head, *prev = NULL;

    while (cur != NULL && cur->data != x) {
        prev = cur;
        cur = cur->next;
    }
    if (cur == NULL)
        return head;                    /* x is not in the list */
    if (prev == NULL)
        head = cur->next;               /* the first node */
    else
        prev->next = cur->next;
    free(cur);
    return head;
}

static struct node *reverse(struct node *head)
{
    struct node *prev = NULL;

    while (head != NULL) {
        struct node *next = head->next; /* save the rest first */
        head->next = prev;
        prev = head;
        head = next;
    }
    return prev;
}

static void show(const struct node *p)
{
    for (; p != NULL; p = p->next)
        printf("%d -> ", p->data);
    printf("NULL\n");
}

static void free_list(struct node *p)
{
    while (p != NULL) {
        struct node *next = p->next;
        free(p);
        p = next;
    }
}

int main(void)
{
    struct node *head = NULL;
    char c;
    int x = 0;

    while (scanf(" %c", &c) == 1 && c != 'q') {
        if (c != 'r' && scanf("%d", &x) != 1)
            c = '?';
        if (c == 'f') {
            head = new_node(x, head);
        } else if (c == 'e') {
            head = add_end(head, x);
        } else if (c == 'd') {
            head = delete_value(head, x);
        } else if (c == 'r') {
            head = reverse(head);
        } else if (c == 's') {
            printf("Position of %d: %d\n", x, position(head, x));
            continue;
        } else {
            printf("Wrong input\n");
            free_list(head);
            return 1;
        }
        show(head);
    }
    free_list(head);
    return 0;
}
