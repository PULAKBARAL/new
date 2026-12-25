/* Hash table with chaining: each slot has a linked list. */
#include <stdio.h>
#include <stdlib.h>
#define M 7

struct node {
    int key;
    struct node *next;
};

static struct node *table[M];       /* global: all pointers are NULL */

static int hash(int key)
{
    int h = key % M;
    return h < 0 ? h + M : h;       /* also right for negative keys */
}

static struct node *search(int key)
{
    struct node *p = table[hash(key)];
    while (p != NULL && p->key != key)
        p = p->next;
    return p;
}

static void insert(int key)
{
    if (search(key) != NULL)
        return;                     /* it is there already */
    struct node *p = malloc(sizeof *p);
    if (p == NULL) {
        printf("Not enough memory\n");
        exit(1);
    }
    p->key = key;
    p->next = table[hash(key)];     /* new node at the front */
    table[hash(key)] = p;
}

static int delete_key(int key)
{
    struct node **link = &table[hash(key)];
    while (*link != NULL && (*link)->key != key)
        link = &(*link)->next;
    if (*link == NULL)
        return 0;
    struct node *old = *link;
    *link = old->next;
    free(old);
    return 1;
}

int main(void)
{
    char command;
    int key;

    while (scanf(" %c %d", &command, &key) == 2) {
        if (command == 'i')
            insert(key);
        else if (command == 'd')
            printf("Delete %d: %s\n", key,
                   delete_key(key) ? "done" : "not found");
        else if (command == 's')
            printf("Search %d: %s\n", key,
                   search(key) != NULL ? "found" : "not found");
        else
            printf("Unknown command %c\n", command);
    }
    for (int s = 0; s < M; s++) {
        printf("%d:", s);
        while (table[s] != NULL) {      /* print and free the list */
            struct node *p = table[s];
            printf(" %d", p->key);
            table[s] = p->next;
            free(p);
        }
        printf("\n");
    }
    return 0;
}
