/* Binary search tree. Commands: i x insert, s x search, d x delete,
   q end. After each change the inorder walk is shown. */
#include <stdio.h>
#include <stdlib.h>

struct node {
    int key;
    struct node *left, *right;
};

static struct node *insert(struct node *p, int x)
{
    if (p == NULL) {
        p = malloc(sizeof *p);
        if (p == NULL) {
            printf("Not enough memory\n");
            exit(1);
        }
        p->key = x;
        p->left = p->right = NULL;
    } else if (x < p->key) {
        p->left = insert(p->left, x);
    } else if (x > p->key) {
        p->right = insert(p->right, x);
    }
    return p;                           /* an equal key changes nothing */
}

static int search(const struct node *p, int x)
{
    while (p != NULL && p->key != x)
        p = x < p->key ? p->left : p->right;
    return p != NULL;
}

static struct node *delete_key(struct node *p, int x)
{
    if (p == NULL)
        return NULL;                    /* x is not in the tree */
    if (x < p->key) {
        p->left = delete_key(p->left, x);
    } else if (x > p->key) {
        p->right = delete_key(p->right, x);
    } else if (p->left == NULL || p->right == NULL) {
        struct node *child = p->left != NULL ? p->left : p->right;
        free(p);                        /* no child or one child */
        return child;
    } else {                            /* two children */
        struct node *s = p->right;
        while (s->left != NULL)         /* the inorder successor */
            s = s->left;
        p->key = s->key;
        p->right = delete_key(p->right, s->key);
    }
    return p;
}

static void inorder(const struct node *p)
{
    if (p != NULL) {
        inorder(p->left);
        printf(" %d", p->key);
        inorder(p->right);
    }
}

static int height(const struct node *p)
{
    if (p == NULL)
        return -1;
    int l = height(p->left), r = height(p->right);
    return 1 + (l > r ? l : r);
}

static void free_tree(struct node *p)
{
    if (p != NULL) {
        free_tree(p->left);
        free_tree(p->right);
        free(p);
    }
}

int main(void)
{
    struct node *root = NULL;
    char c;
    int x, wrong = 0;

    while (scanf(" %c", &c) == 1 && c != 'q') {
        if (scanf("%d", &x) != 1 || (c != 'i' && c != 's' && c != 'd')) {
            printf("Wrong input\n");
            wrong = 1;
            break;
        }
        if (c == 's') {
            printf("%d: %s\n", x, search(root, x) ? "found" : "not found");
            continue;
        }
        root = c == 'i' ? insert(root, x) : delete_key(root, x);
        printf("height %2d:", height(root));
        inorder(root);
        printf("\n");
    }
    free_tree(root);
    return wrong;
}
