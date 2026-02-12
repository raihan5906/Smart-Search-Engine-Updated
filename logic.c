
/* 
 * SMART_ENGINE CORE LOGIC - SYSTEMS IMPLEMENTATION (C)
 * Manual Memory Management & Pointer-based Data Structures
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_CHILDREN 27 // 26 letters + space character
#define HEAP_SIZE 100

typedef struct TrieNode {
    struct TrieNode* children[MAX_CHILDREN];
    int is_end;
    int weight;
} TrieNode;

typedef struct {
    char title[100];
    int score;
} SearchResult;

typedef struct {
    SearchResult data[HEAP_SIZE];
    int size;
} MaxHeap;

// Manual Heap Management
void swap(SearchResult* a, SearchResult* b) {
    SearchResult temp = *a;
    *a = *b;
    *b = temp;
}

void heapify_up(MaxHeap* h, int idx) {
    if (idx == 0) return;
    int parent = (idx - 1) / 2;
    if (h->data[idx].score > h->data[parent].score) {
        swap(&h->data[idx], &h->data[parent]);
        heapify_up(h, parent);
    }
}

void insert_heap(MaxHeap* h, SearchResult res) {
    if (h->size >= HEAP_SIZE) return;
    h->data[h->size] = res;
    heapify_up(h, h->size);
    h->size++;
}

// Manual Trie Management
TrieNode* create_node() {
    TrieNode* node = (TrieNode*)malloc(sizeof(TrieNode));
    node->is_end = 0;
    node->weight = 0;
    for (int i = 0; i < MAX_CHILDREN; i++) node->children[i] = NULL;
    return node;
}

int get_char_idx(char c) {
    if (c == ' ') return 26;
    if (c >= 'A' && c <= 'Z') return c - 'A';
    if (c >= 'a' && c <= 'z') return c - 'a';
    return -1;
}

void insert_trie(TrieNode* root, const char* word) {
    TrieNode* curr = root;
    for (int i = 0; word[i] != '\0'; i++) {
        int idx = get_char_idx(word[i]);
        if (idx < 0 || idx >= MAX_CHILDREN) continue;
        if (!curr->children[idx]) curr->children[idx] = create_node();
        curr = curr->children[idx];
    }
    curr->is_end = 1;
    curr->weight++;
}
