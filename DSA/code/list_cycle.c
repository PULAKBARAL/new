/* Floyd: does a linked list have a cycle, and where does it start? */
#include <stdio.h>
#include <stdlib.h>

struct node {
    int data;
    struct node *next;
};

static struct node *cycle_start(struct node *head)
{
    struct node *slow = head, *fast = head;

    while (fast != NULL && fast->next != NULL) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {             /* they meet: there is a cycle */
            slow = head;
            while (slow != fast) {
                slow = slow->next;
                fast = fast->next;
            }
            return slow;
        }
    }
    return NULL;
}

int main(void)
{
    int n, s;

    if (scanf("%d %d", &n, &s) != 2 || n < 1 || n > 1000 || s < 0 || s > n) {
        printf("Wrong input: n from 1 to 1000, s from 0 to n\n");
        return 1;
    }
    struct node *a = malloc(n * sizeof *a);     /* all nodes in one block */
    if (a == NULL) {
        printf("Not enough memory\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        a[i].data = i + 1;
        a[i].next = i + 1 < n ? &a[i + 1] : NULL;
    }
    if (s > 0)
        a[n - 1].next = &a[s - 1];      /* the last node points back */

    struct node *p = cycle_start(a);
    if (p == NULL)
        printf("No cycle\n");
    else
        printf("The cycle starts at node %d\n", p->data);
    free(a);
    return 0;
}
