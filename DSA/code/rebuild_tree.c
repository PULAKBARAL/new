/* Build a binary tree from its inorder and preorder walk. The output is
   the postorder. All letters must be different. */
#include <stdio.h>
#include <string.h>
#define MAX 60

static int ok = 1;

/* in[] and pre[] belong to the same part of the tree with n nodes */
static void postorder(const char in[], const char pre[], int n)
{
    if (n == 0 || !ok)
        return;
    const char *p = memchr(in, pre[0], (size_t)n);  /* find the root */
    if (p == NULL) {
        ok = 0;
        return;
    }
    int left = (int)(p - in);           /* nodes in the left part */
    postorder(in, pre + 1, left);
    postorder(in + left + 1, pre + 1 + left, n - left - 1);
    if (ok)
        printf("%c", pre[0]);
}

int main(void)
{
    char in[MAX + 1], pre[MAX + 1];

    if (scanf("%60s %60s", in, pre) != 2 || strlen(in) != strlen(pre)) {
        printf("Wrong input: type two words of the same length\n");
        return 1;
    }
    for (size_t i = 0; in[i] != '\0'; i++)
        if (strchr(in + i + 1, in[i]) != NULL) {
            printf("Wrong input: the letters must be different\n");
            return 1;
        }
    printf("Postorder: ");
    postorder(in, pre, (int)strlen(in));
    printf(ok ? "\n" : "... no tree has these two walks\n");
    return ok ? 0 : 1;
}
