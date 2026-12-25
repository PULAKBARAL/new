/* Huffman code for the letters of a word or a line. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define LETTERS 256

struct node {
    int letter;                     /* -1 for an inner node */
    int count;
    int number;                     /* for equal counts: older first */
    struct node *left, *right;
};

static int nodes;                   /* how many nodes we made */

static struct node *new_node(int letter, int count,
                             struct node *l, struct node *r)
{
    struct node *p = malloc(sizeof *p);
    if (p == NULL) {
        printf("Not enough memory\n");
        exit(1);
    }
    p->letter = letter;
    p->count = count;
    p->number = nodes++;
    p->left = l;
    p->right = r;
    return p;
}

/* Takes the node with the smallest count out of the list. */
static struct node *take_smallest(struct node *list[], int *n)
{
    int best = 0;
    for (int i = 1; i < *n; i++)
        if (list[i]->count < list[best]->count
            || (list[i]->count == list[best]->count
                && list[i]->number < list[best]->number))
            best = i;
    struct node *p = list[best];
    list[best] = list[--*n];
    return p;
}

static long long print_codes(const struct node *t, char code[], int depth)
{
    if (t->letter >= 0) {
        if (depth == 0)
            code[depth++] = '0';    /* only one different letter */
        code[depth] = '\0';
        printf("'%c' %d times: %s\n", t->letter, t->count, code);
        return (long long)t->count * depth;
    }
    code[depth] = '0';
    long long bits = print_codes(t->left, code, depth + 1);
    code[depth] = '1';
    return bits + print_codes(t->right, code, depth + 1);
}

static void free_tree(struct node *t)
{
    if (t != NULL) {
        free_tree(t->left);
        free_tree(t->right);
        free(t);
    }
}

int main(void)
{
    char text[1001];
    int count[LETTERS] = {0}, n = 0;
    struct node *list[LETTERS];
    char code[LETTERS + 1];

    if (fgets(text, sizeof text, stdin) == NULL)
        text[0] = '\0';
    text[strcspn(text, "\r\n")] = '\0';
    if (text[0] == '\0') {
        printf("Wrong input: type a word or a line\n");
        return 1;
    }

    for (int i = 0; text[i] != '\0'; i++)
        count[(unsigned char)text[i]]++;
    for (int c = 0; c < LETTERS; c++)
        if (count[c] > 0)
            list[n++] = new_node(c, count[c], NULL, NULL);

    while (n > 1) {                 /* join the two smallest trees */
        struct node *a = take_smallest(list, &n);
        struct node *b = take_smallest(list, &n);
        list[n++] = new_node(-1, a->count + b->count, a, b);
    }

    long long bits = print_codes(list[0], code, 0);
    printf("Huffman: %lld bits, with 8 bits per letter: %d bits\n",
           bits, 8 * (int)strlen(text));
    free_tree(list[0]);
    return 0;
}
