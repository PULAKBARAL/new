/* Stack in an array. Commands: a number is pushed, p = pop, t = top,
   q = end. */
#include <stdio.h>
#include <stdlib.h>
#define MAX 5

struct stack {
    int a[MAX];
    int top;                            /* -1 means: empty */
};

static int push(struct stack *s, int x)
{
    if (s->top == MAX - 1)
        return 0;                       /* overflow */
    s->a[++s->top] = x;
    return 1;
}

static int pop(struct stack *s, int *x)
{
    if (s->top == -1)
        return 0;                       /* underflow */
    *x = s->a[s->top--];
    return 1;
}

int main(void)
{
    struct stack s = {{0}, -1};
    char word[20], *end;
    int x;

    while (scanf("%19s", word) == 1 && word[0] != 'q') {
        if (word[0] == 'p') {
            if (pop(&s, &x))
                printf("pop: %d\n", x);
            else
                printf("pop: the stack is empty\n");
        } else if (word[0] == 't') {
            if (s.top >= 0)
                printf("top: %d\n", s.a[s.top]);
            else
                printf("top: the stack is empty\n");
        } else {
            x = (int)strtol(word, &end, 10);
            if (*end != '\0') {
                printf("Wrong input: %s\n", word);
                return 1;
            }
            if (!push(&s, x))
                printf("push %d: the stack is full\n", x);
        }
    }
    printf("Numbers on the stack: %d\n", s.top + 1);
    return 0;
}
