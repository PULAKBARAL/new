/* Naive string matching: finds every place of a pattern in a text. */
#include <stdio.h>
#include <string.h>
#define MAX 1000

static int read_line(char s[], int size)
{
    if (fgets(s, size, stdin) == NULL)
        return 0;
    s[strcspn(s, "\r\n")] = '\0';
    return s[0] != '\0';
}

int main(void)
{
    char text[MAX + 2], pattern[MAX + 2];
    long long comparisons = 0;
    int found = 0;

    if (!read_line(text, sizeof text)
        || !read_line(pattern, sizeof pattern)) {
        printf("Wrong input: one line text, one line pattern\n");
        return 1;
    }
    int n = strlen(text), m = strlen(pattern);

    for (int s = 0; s <= n - m; s++) {          /* every shift */
        int k = 0;
        while (k < m) {
            comparisons++;
            if (text[s + k] != pattern[k])
                break;
            k++;
        }
        if (k == m) {
            printf("Found at position %d\n", s);
            found++;
        }
    }
    printf("Matches: %d, comparisons: %lld\n", found, comparisons);
    return 0;
}
