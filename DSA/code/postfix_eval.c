/* Calculate a postfix expression with whole numbers and spaces. */
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#define MAX 100

static int stop(const char *text)
{
    printf("Wrong input: %s\n", text);
    return 1;
}

int main(void)
{
    char word[32], *end;
    long long stack[MAX];
    int top = -1;

    while (scanf("%31s", word) == 1) {
        long long x = strtoll(word, &end, 10);
        if (end != word && *end == '\0') {          /* a number */
            if (top == MAX - 1 || x > INT_MAX || x < -INT_MAX)
                return stop("too many or too large numbers");
            stack[++top] = x;
            continue;
        }
        if (word[1] != '\0')
            return stop(word);
        if (top < 1)
            return stop("an operator needs two numbers");
        long long b = stack[top--], a = stack[top--];   /* b first! */
        switch (word[0]) {
        case '+': x = a + b; break;
        case '-': x = a - b; break;
        case '*': x = a * b; break;
        case '/':
            if (b == 0)
                return stop("division by zero");
            x = a / b;
            break;
        default:
            return stop(word);
        }
        if (x > INT_MAX || x < -INT_MAX)
            return stop("the result is too large");
        stack[++top] = x;
    }
    if (top != 0)
        return stop("this is not one complete expression");
    printf("Result: %lld\n", stack[0]);
    return 0;
}
