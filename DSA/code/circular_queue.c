/* Queue in a circular array. Commands: a number goes in, d takes one
   out, q = end. One place stays free, so MAX - 1 numbers fit. */
#include <stdio.h>
#include <stdlib.h>
#define MAX 5

struct queue {
    int a[MAX];
    int front;                          /* the next one to take out */
    int rear;                           /* the next free place */
};

static int enqueue(struct queue *q, int x)
{
    int next = (q->rear + 1) % MAX;

    if (next == q->front)
        return 0;                       /* full */
    q->a[q->rear] = x;
    q->rear = next;
    return 1;
}

static int dequeue(struct queue *q, int *x)
{
    if (q->front == q->rear)
        return 0;                       /* empty */
    *x = q->a[q->front];
    q->front = (q->front + 1) % MAX;
    return 1;
}

int main(void)
{
    struct queue q = {{0}, 0, 0};
    char word[20], *end;
    int x;

    while (scanf("%19s", word) == 1 && word[0] != 'q') {
        if (word[0] == 'd') {
            if (dequeue(&q, &x))
                printf("out: %d", x);
            else
                printf("the queue is empty");
        } else {
            x = (int)strtol(word, &end, 10);
            if (*end != '\0') {
                printf("Wrong input: %s\n", word);
                return 1;
            }
            printf(enqueue(&q, x) ? "in: %d" : "%d: the queue is full", x);
        }
        printf("  (front %d, rear %d)\n", q.front, q.rear);
    }
    printf("In the queue: %d\n", (q.rear - q.front + MAX) % MAX);
    return 0;
}
