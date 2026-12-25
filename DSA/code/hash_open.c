/* Hash table with open addressing: linear probing, quadratic probing
   or double hashing. The keys are whole numbers >= 0. */
#include <stdio.h>
#define MAX 100
#define EMPTY -1

/* The slot of try number i for this key. */
static int slot(int key, int i, int m, int method)
{
    int h = key % m;
    if (method == 1)
        return (h + i) % m;                     /* linear */
    if (method == 2)
        return (h + i * i) % m;                 /* quadratic */
    return (h + i * (1 + key % (m - 1))) % m;   /* double hashing */
}

/* Returns the slot of the new key, or -1 if no slot was found. */
static int insert(int table[], int m, int method, int key)
{
    for (int i = 0; i < m; i++) {
        int s = slot(key, i, m, method);
        if (table[s] == EMPTY) {
            table[s] = key;
            return s;
        }
    }
    return -1;
}

/* Returns the slot of the key, or -1 if it is not in the table. */
static int search(const int table[], int m, int method, int key)
{
    for (int i = 0; i < m; i++) {
        int s = slot(key, i, m, method);
        if (table[s] == key)
            return s;
        if (table[s] == EMPTY)
            return -1;                          /* it cannot be later */
    }
    return -1;
}

int main(void)
{
    int table[MAX], m, method, n, key;

    if (scanf("%d %d %d", &method, &m, &n) != 3 || method < 1
        || method > 3 || m < 2 || m > MAX || n < 0) {
        printf("Wrong input: method 1-3, table size 2-%d, n\n", MAX);
        return 1;
    }
    for (int s = 0; s < m; s++)
        table[s] = EMPTY;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &key) != 1 || key < 0) {
            printf("Wrong input: the keys must be 0 or larger\n");
            return 1;
        }
        int s = insert(table, m, method, key);
        if (s >= 0)
            printf("%d -> slot %d\n", key, s);
        else
            printf("%d -> no free slot found\n", key);
    }
    if (scanf("%d", &key) == 1 && key >= 0) {
        int s = search(table, m, method, key);
        if (s >= 0)
            printf("Search %d: found in slot %d\n", key, s);
        else
            printf("Search %d: not found\n", key);
    }
    return 0;
}
