/* Union-find with union by rank and path compression. Commands:
   u a b (join), s a b (same set?), q (end). */
#include <stdio.h>
#define MAX 1000

static int parent[MAX], rank_of[MAX];

static int find(int x)
{
    if (parent[x] != x)
        parent[x] = find(parent[x]);        /* path compression */
    return parent[x];
}

static int unite(int a, int b)              /* 1 if two sets were joined */
{
    a = find(a);
    b = find(b);
    if (a == b)
        return 0;
    if (rank_of[a] < rank_of[b]) {          /* a must have the larger rank */
        int t = a;
        a = b;
        b = t;
    }
    parent[b] = a;
    if (rank_of[a] == rank_of[b])
        rank_of[a]++;
    return 1;
}

int main(void)
{
    int n, sets, a, b;
    char c;

    if (scanf("%d", &n) != 1 || n < 1 || n > MAX) {
        printf("Wrong input: n must be from 1 to %d\n", MAX);
        return 1;
    }
    for (int i = 0; i < n; i++)
        parent[i] = i;                      /* n sets with one element */
    sets = n;
    while (scanf(" %c", &c) == 1 && c != 'q') {
        if ((c != 'u' && c != 's') || scanf("%d %d", &a, &b) != 2 || a < 0
            || a >= n || b < 0 || b >= n) {
            printf("Wrong input\n");
            return 1;
        }
        if (c == 's') {
            printf("%d and %d: %s\n", a, b,
                   find(a) == find(b) ? "same set" : "different sets");
        } else {
            sets -= unite(a, b);
            printf("Sets: %d\n", sets);
        }
    }
    return 0;
}
