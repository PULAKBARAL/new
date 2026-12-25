/* Do the brackets ( ) [ ] { } in a line match? */
#include <stdio.h>
#include <string.h>
#define MAX 200

static char partner(char c)
{
    return c == ')' ? '(' : c == ']' ? '[' : '{';
}

int main(void)
{
    char line[MAX], stack[MAX];
    int top = -1;

    if (fgets(line, MAX, stdin) == NULL) {
        printf("Wrong input: type one line\n");
        return 1;
    }
    if (strlen(line) == MAX - 1 && line[MAX - 2] != '\n') {
        printf("Wrong input: the line is too long\n");
        return 1;
    }
    for (int i = 0; line[i] != '\0'; i++) {
        char c = line[i];
        if (c == '(' || c == '[' || c == '{') {
            stack[++top] = c;
        } else if (c == ')' || c == ']' || c == '}') {
            if (top == -1) {
                printf("Not correct: %c at place %d has no partner\n",
                       c, i + 1);
                return 0;
            }
            if (stack[top] != partner(c)) {
                printf("Not correct: %c at place %d comes after %c\n",
                       c, i + 1, stack[top]);
                return 0;
            }
            top--;
        }
    }
    if (top >= 0)
        printf("Not correct: %d not closed\n", top + 1);
    else
        printf("All brackets match\n");
    return 0;
}
