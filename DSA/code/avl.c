/* AVL tree: insert n numbers and count the rotations. */
#include <stdio.h>
#include <stdlib.h>

struct node {
    int key, height;                    /* height in edges, leaf = 0 */
    struct node *left, *right;
};

static int rotations;

static int height(const struct node *p)
{
    return p == NULL ? -1 : p->height;
}

static void update(struct node *p)
{
    int l = height(p->left), r = height(p->right);
    p->height = 1 + (l > r ? l : r);
}

static struct node *rotate_right(struct node *z)
{
    struct node *y = z->left;
    z->left = y->right;
    y->right = z;
    update(z);                          /* z is now the lower one */
    update(y);
    rotations++;
    return y;
}

static struct node *rotate_left(struct node *z)
{
    struct node *y = z->right;
    z->right = y->left;
    y->left = z;
    update(z);
    update(y);
    rotations++;
    return y;
}

static struct node *insert(struct node *p, int x)
{
    if (p == NULL) {
        p = malloc(sizeof *p);
        if (p == NULL) {
            printf("Not enough memory\n");
            exit(1);
        }
        p->key = x;
        p->height = 0;
        p->left = p->right = NULL;
        return p;
    }
    if (x == p->key)
        return p;
    if (x < p->key)
        p->left = insert(p->left, x);
    else
        p->right = insert(p->right, x);
    update(p);

    int balance = height(p->left) - height(p->right);
    if (balance > 1) {
        if (x > p->left->key)                       /* case LR */
            p->left = rotate_left(p->left);
        return rotate_right(p);                     /* case LL */
    }
    if (balance < -1) {
        if (x < p->right->key)                      /* case RL */
            p->right = rotate_right(p->right);
        return rotate_left(p);                      /* case RR */
    }
    return p;
}

static void preorder(const struct node *p)
{
    if (p != NULL) {
        printf(" %d", p->key);
        preorder(p->left);
        preorder(p->right);
    }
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
    int n, x;

    if (scanf("%d", &n) != 1 || n < 0 || n > 100000) {
        printf("Wrong input: n must be from 0 to 100000\n");
        return 1;
    }
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &x) != 1) {
            printf("Wrong input: type %d numbers\n", n);
            free_tree(root);
            return 1;
        }
        root = insert(root, x);
    }
    printf("Preorder:");
    preorder(root);
    printf("\nHeight: %d\nSingle rotations: %d\n", height(root), rotations);
    free_tree(root);
    return 0;
}
