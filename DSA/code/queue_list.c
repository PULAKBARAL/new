/* Queue as a linked list: never full. Commands: number, d, q. */
#include <stdio.h>
#include <stdlib.h>

struct node {
    int data;
    struct node *next;
};

struct queue {
    struct node *front, *rear;
};

static int enqueue(struct queue *q, int x)
{
    struct node *p = malloc(sizeof *p);

    if (p == NULL)
        return 0;
    p->data = x;
    p->next = NULL;
    if (q->rear == NULL)
        q->front = p;                   /* the queue was empty */
    else
        q->rear->next = p;
    q->rear = p;
    return 1;
}

static int dequeue(struct queue *q, int *x)
{
    struct node *p = q->front;

    if (p == NULL)
        return 0;
    *x = p->data;
    q->front = p->next;
    if (q->front == NULL)
        q->rear = NULL;                 /* now it is empty again */
    free(p);
    return 1;
}

int main(void)
{
    struct queue q = {NULL, NULL};
    char word[20], *end;
    int x, wrong = 0;

    while (!wrong && scanf("%19s", word) == 1 && word[0] != 'q') {
        if (word[0] == 'd') {
            if (dequeue(&q, &x))
                printf("out: %d\n", x);
            else
                printf("the queue is empty\n");
            continue;
        }
        x = (int)strtol(word, &end, 10);
        if (*end != '\0' || !enqueue(&q, x)) {
            printf("Wrong input or no memory: %s\n", word);
            wrong = 1;
        }
    }
    printf("Still in the queue:");
    while (dequeue(&q, &x))
        printf(" %d", x);
    printf("\n");
    return wrong;
}
