/* Infix to postfix. Operands are single letters or digits. */
#include <ctype.h>
#include <stdio.h>
#include <string.h>
#define MAX 100

static int prec(char c)
{
    return c == '^' ? 3 : c == '*' || c == '/' || c == '%' ? 2
         : c == '+' || c == '-' ? 1 : 0;
}

/* must the operator on the stack be calculated before c? */
static int first(char on_stack, char c)
{
    if (prec(on_stack) != prec(c))
        return prec(on_stack) > prec(c);
    return c != '^';            /* a^b^c means a^(b^c) */
}

/* returns 1 if the expression is correct */
static int to_postfix(const char *in, char *out)
{
    char stack[MAX];
    int top = -1, k = 0, operand_next = 1;

    for (; *in != '\0'; in++) {
        char c = *in;
        if (isspace((unsigned char)c))
            continue;
        if (isalnum((unsigned char)c)) {
            if (!operand_next)
                return 0;
            out[k++] = c;
            operand_next = 0;
        } else if (c == '(') {
            if (!operand_next)
                return 0;
            stack[++top] = c;
        } else if (c == ')') {
            if (operand_next)
                return 0;
            while (top >= 0 && stack[top] != '(')
                out[k++] = stack[top--];
            if (top < 0)
                return 0;       /* no "(" for this ")" */
            top--;
        } else if (prec(c) > 0) {
            if (operand_next)
                return 0;
            while (top >= 0 && stack[top] != '(' && first(stack[top], c))
                out[k++] = stack[top--];
            stack[++top] = c;
            operand_next = 1;
        } else {
            return 0;
        }
    }
    while (top >= 0) {
        if (stack[top] == '(')
            return 0;
        out[k++] = stack[top--];
    }
    out[k] = '\0';
    return !operand_next;
}

int main(void)
{
    char in[MAX], out[MAX];

    if (fgets(in, MAX, stdin) == NULL)
        in[0] = '\0';
    if (strlen(in) == MAX - 1 && in[MAX - 2] != '\n') {
        printf("Wrong input: the line is too long\n");
        return 1;
    }
    if (!to_postfix(in, out)) {
        printf("Wrong input: this is not a correct infix expression\n");
        return 1;
    }
    printf("Postfix: %s\n", out);
    return 0;
}
