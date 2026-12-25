/* Rabin-Karp: compare hash values first, letters only if needed. */
#include <stdio.h>
#include <string.h>
#define MAX 1000
#define BASE 256                    /* a char is a digit 0 to 255 */
#define Q 101                       /* a small prime number */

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
    int found = 0, false_alarms = 0;

    if (!read_line(text, sizeof text)
        || !read_line(pattern, sizeof pattern)) {
        printf("Wrong input: one line text, one line pattern\n");
        return 1;
    }
    int n = strlen(text), m = strlen(pattern);
    const unsigned char *t = (const unsigned char *)text;
    const unsigned char *p = (const unsigned char *)pattern;

    int hash_p = 0, hash_t = 0, high = 1;       /* high = BASE^(m-1) */
    for (int i = 0; i < m && m <= n; i++) {
        hash_p = (hash_p * BASE + p[i]) % Q;
        hash_t = (hash_t * BASE + t[i]) % Q;
        if (i > 0)
            high = high * BASE % Q;
    }
    for (int s = 0; s <= n - m; s++) {
        if (hash_p == hash_t) {
            if (memcmp(t + s, p, m) == 0) {
                printf("Found at position %d\n", s);
                found++;
            } else {
                false_alarms++;
            }
        }
        if (s < n - m) {            /* roll the hash one place on */
            hash_t = (hash_t - t[s] * high % Q + Q) % Q;
            hash_t = (hash_t * BASE + t[s + m]) % Q;
        }
    }
    printf("Matches: %d, false alarms: %d\n", found, false_alarms);
    return 0;
}
