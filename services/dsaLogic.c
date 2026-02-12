#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_NODES 100000
#define ALPHABET_SIZE 27

// --- PREFIX TRIE MEMORY (PERSISTENT VIA TMP FILE) ---
typedef struct {
    int children[ALPHABET_SIZE];
    int is_end;
} TrieNode;

TrieNode trie[MAX_NODES];
int next_node = 1;

int get_idx(char c) {
    if (c == ' ') return 26;
    if (c >= 'a' && c <= 'z') return c - 'a';
    if (c >= 'A' && c <= 'Z') return c - 'A';
    return -1;
}

void load_trie() {
    // Saves to current working directory (project root) instead of a hardcoded /tmp/ path
    FILE *f = fopen(".dsa_trie.bin", "rb");
    if (f) {
        fread(&next_node, sizeof(int), 1, f);
        fread(trie, sizeof(TrieNode), next_node, f);
        fclose(f);
    }
}

void save_trie() {
    FILE *f = fopen(".dsa_trie.bin", "wb");
    if (f) {
        fwrite(&next_node, sizeof(int), 1, f);
        fwrite(trie, sizeof(TrieNode), next_node, f);
        fclose(f);
    }
}

void insert(const char* word) {
    int curr = 0;
    for (int i = 0; word[i] != '\0'; i++) {
        int idx = get_idx(word[i]);
        if (idx == -1) continue;
        if (trie[curr].children[idx] == 0) {
            trie[curr].children[idx] = next_node++;
        }
        curr = trie[curr].children[idx];
    }
    trie[curr].is_end = 1;
}

void dfs(int node, char* path, int depth, int* count) {
    if (*count >= 8) return;
    if (trie[node].is_end) {
        path[depth] = '\0';
        if (*count > 0) printf(",");
        printf("\"%s\"", path);
        (*count)++;
    }
    for (int i = 0; i < ALPHABET_SIZE; i++) {
        if (trie[node].children[i] != 0) {
            path[depth] = (i == 26) ? ' ' : (i + 'a');
            dfs(trie[node].children[i], path, depth + 1, count);
        }
    }
}

void suggest(const char* prefix) {
    int curr = 0;
    for (int i = 0; prefix[i] != '\0'; i++) {
        int idx = get_idx(prefix[i]);
        if (idx == -1) { printf("[]\n"); return; }
        if (trie[curr].children[idx] == 0) { printf("[]\n"); return; }
        curr = trie[curr].children[idx];
    }
    
    printf("[");
    char path[256];
    strcpy(path, prefix);
    int count = 0;
    dfs(curr, path, strlen(prefix), &count);
    printf("]\n");
}

// --- MAX HEAP ENGINE (RANKING) ---
typedef struct {
    int score;
    char id[128];
} HeapItem;

HeapItem heap[1000];
int heap_size = 0;

void heap_rank(char* payload) {
    // Expected Payload: "score:id,score:id,..."
    char* token = strtok(payload, ",");
    while (token != NULL) {
        int score = 0;
        char id[128] = {0};
        sscanf(token, "%d:%127s", &score, id);
        
        if (strlen(id) > 0) {
            heap[heap_size].score = score;
            strcpy(heap[heap_size].id, id);
            
            // Bubble Up
            int idx = heap_size;
            while (idx > 0) {
                int parent = (idx - 1) / 2;
                if (heap[idx].score <= heap[parent].score) break;
                HeapItem temp = heap[idx];
                heap[idx] = heap[parent];
                heap[parent] = temp;
                idx = parent;
            }
            heap_size++;
        }
        token = strtok(NULL, ",");
    }
    
    // Dequeue all Max items sorting them sequentially
    printf("[");
    int first = 1;
    while (heap_size > 0) {
        if (!first) printf(",");
        printf("\"%s\"", heap[0].id);
        first = 0;
        
        heap[0] = heap[heap_size - 1];
        heap_size--;
        
        int idx = 0;
        while (1) {
            int left = 2 * idx + 1;
            int right = 2 * idx + 2;
            int largest = idx;
            
            if (left < heap_size && heap[left].score > heap[largest].score) largest = left;
            if (right < heap_size && heap[right].score > heap[largest].score) largest = right;
            if (largest == idx) break;
            
            HeapItem temp = heap[idx];
            heap[idx] = heap[largest];
            heap[largest] = temp;
            idx = largest;
        }
    }
    printf("]\n");
}

// --- MICRO-CONTROLLER ---
int main(int argc, char** argv) {
    if (argc < 3) {
        printf("[]\n");
        return 1;
    }
    
    char* action = argv[1];
    char* payload = argv[2];
    
    if (strcmp(action, "insert") == 0) {
        load_trie();
        insert(payload);
        save_trie();
        printf("{\"status\": \"inserted\"}\n");
    } 
    else if (strcmp(action, "suggest") == 0) {
        load_trie();
        suggest(payload);
    } 
    else if (strcmp(action, "heap_rank") == 0) {
        heap_rank(payload);
    } 
    else {
        printf("[]\n");
    }
    
    return 0;
}