/* Build a tree from level order (- = no node) and walk through it. */
#include <stdio.h>
#include <stdlib.h>
#define MAX 127

struct node {
    char name;
    struct node *left, *right;
};

/* node i has its children at the places 2i + 1 and 2i + 2 */
static struct node *build(const char a[], int n, int i)
{
    if (i >= n || a[i] == '-')
        return NULL;
    struct node *p = malloc(sizeof *p);
    if (p == NULL) {
        printf("Not enough memory\n");
        exit(1);
    }
    p->name = a[i];
    p->left = build(a, n, 2 * i + 1);
    p->right = build(a, n, 2 * i + 2);
    return p;
}

static void preorder(const struct node *p)
{
    if (p == NULL)
        return;
    printf(" %c", p->name);
    preorder(p->left);
    preorder(p->right);
}

static void inorder(const struct node *p)
{
    if (p == NULL)
        return;
    inorder(p->left);
    printf(" %c", p->name);
    inorder(p->right);
}

static void postorder(const struct node *p)
{
    if (p == NULL)
        return;
    postorder(p->left);
    postorder(p->right);
    printf(" %c", p->name);
}

static int height(const struct node *p)     /* number of edges */
{
    if (p == NULL)
        return -1;
    int l = height(p->left), r = height(p->right);
    return 1 + (l > r ? l : r);
}

static int leaves(const struct node *p)
{
    if (p == NULL)
        return 0;
    if (p->left == NULL && p->right == NULL)
        return 1;
    return leaves(p->left) + leaves(p->right);
}

static void free_tree(struct node *p)       /* children first */
{
    if (p == NULL)
        return;
    free_tree(p->left);
    free_tree(p->right);
    free(p);
}

int main(void)
{
    char a[MAX];
    int n = 0;

    while (n < MAX && scanf(" %c", &a[n]) == 1)
        n++;
    for (int i = 0; i < n; i++)
        if (a[i] != '-' && i > 0 && a[(i - 1) / 2] == '-') {
            printf("Wrong input: %c has no parent\n", a[i]);
            return 1;
        }
    struct node *root = build(a, n, 0);
    printf("Preorder: ");
    preorder(root);
    printf("\nInorder:  ");
    inorder(root);
    printf("\nPostorder:");
    postorder(root);
    printf("\nHeight: %d, leaves: %d\n", height(root), leaves(root));
    free_tree(root);
    return 0;
}
