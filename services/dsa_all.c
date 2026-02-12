
/* 
 * SMART_ENGINE CONSOLIDATED CORE DSA - C IMPLEMENTATION
 * Manual Memory Management & Pointer-based Data Structures
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define ALPHABET_SIZE 27 // 26 letters + space character
#define HEAP_SIZE 1000
#define HASH_TABLE_SIZE 37

// --- STRUCTURES ---

typedef struct TrieNode {
    struct TrieNode* children[ALPHABET_SIZE];
    int is_end;
    int weight;
} TrieNode;

typedef struct SearchResult {
    char title[128];
    int score;
} SearchResult;

typedef struct MaxHeap {
    SearchResult data[HEAP_SIZE];
    int size;
} MaxHeap;

typedef struct HashNode {
    char key[256];
    long timestamp;
    struct HashNode* next;
} HashNode;

typedef struct HistoryMap {
    HashNode* table[HASH_TABLE_SIZE];
} HistoryMap;

// --- TRIE IMPLEMENTATION (Suggestions) ---

TrieNode* create_trie_node() {
    TrieNode* node = (TrieNode*)malloc(sizeof(TrieNode));
    node->is_end = 0;
    node->weight = 0;
    for (int i = 0; i < ALPHABET_SIZE; i++) node->children[i] = NULL;
    return node;
}

int get_char_idx(char c) {
    if (c == ' ') return 26;
    if (c >= 'a' && c <= 'z') return c - 'a';
    if (c >= 'A' && c <= 'Z') return c - 'A';
    return -1;
}

void trie_insert(TrieNode* root, const char* word) {
    TrieNode* curr = root;
    for (int i = 0; word[i] != '\0'; i++) {
        int idx = get_char_idx(word[i]);
        if (idx < 0 || idx >= ALPHABET_SIZE) continue;
        if (!curr->children[idx]) curr->children[idx] = create_trie_node();
        curr = curr->children[idx];
    }
    curr->is_end = 1;
    curr->weight++;
}

// --- HEAP IMPLEMENTATION (Ranking) ---

void heap_swap(SearchResult* a, SearchResult* b) {
    SearchResult temp = *a;
    *a = *b;
    *b = temp;
}

void heap_bubble_up(MaxHeap* h, int idx) {
    while (idx > 0) {
        int parent = (idx - 1) / 2;
        if (h->data[idx].score <= h->data[parent].score) break;
        heap_swap(&h->data[idx], &h->data[parent]);
        idx = parent;
    }
}

void heap_insert(MaxHeap* h, const char* title, int score) {
    if (h->size >= HEAP_SIZE) return;
    SearchResult res;
    strncpy(res.title, title, 127);
    res.score = score;
    h->data[h->size] = res;
    heap_bubble_up(h, h->size);
    h->size++;
}

// --- HASH TABLE IMPLEMENTATION (History Cache) ---

unsigned int polynomial_hash(const char* key) {
    unsigned int h = 0;
    while (*key) {
        h = (h << 5) - h + *(key++);
    }
    return h % HASH_TABLE_SIZE;
}

void history_put(HistoryMap* hm, const char* key, long ts) {
    unsigned int idx = polynomial_hash(key);
    HashNode* curr = hm->table[idx];
    while (curr) {
        if (strcmp(curr->key, key) == 0) {
            curr->timestamp = ts;
            return;
        }
        curr = curr->next;
    }
    HashNode* newNode = (HashNode*)malloc(sizeof(HashNode));
    strncpy(newNode->key, key, 255);
    newNode->timestamp = ts;
    newNode->next = hm->table[idx];
    hm->table[idx] = newNode;
}

// --- MAIN DEMO ---

int main() {
    // 1. Trie Demo
    TrieNode* root = create_trie_node();
    trie_insert(root, "systems programming");
    printf("Trie Node Allocated: %p\n", root);

    // 2. Heap Demo
    MaxHeap heap = {.size = 0};
    heap_insert(&heap, "Kernel Architecture 101", 95);
    heap_insert(&heap, "Memory Management Guide", 88);
    printf("Heap Root: %s (Score: %d)\n", heap.data[0].title, heap.data[0].score);

    // 3. Hash Map Demo
    HistoryMap hm = {0};
    history_put(&hm, "query_0xFA", 1700000000);
    printf("Hash Table Index for 'query_0xFA': %u\n", polynomial_hash("query_0xFA"));

    return 0;
}
