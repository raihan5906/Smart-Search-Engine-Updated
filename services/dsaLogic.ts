import { SearchResult, HashNode as IHashNode } from '../types';

/**
 * C-ENGINE CLIENT WRAPPER
 * Bridges the TypeScript frontend with the compiled C backend via Next.js API.
 */

export const NativeTrie = {
    insert: (word: string) => {
        fetch('/api/dsa', { 
            method: 'POST', 
            headers: {'Content-Type': 'application/json'}, 
            body: JSON.stringify({ action: 'insert', payload: word }) 
        }).catch(console.error);
    },
    suggest: async (prefix: string): Promise<string[]> => {
        try {
            const res = await fetch('/api/dsa', { 
                method: 'POST', 
                headers: {'Content-Type': 'application/json'}, 
                body: JSON.stringify({ action: 'suggest', payload: prefix }) 
            });
            return await res.json();
        } catch { 
            return []; 
        }
    }
};

export class NativeMaxHeap {
    private elements: SearchResult[] = [];
    
    insert(res: SearchResult) { 
        this.elements.push(res); 
    }
    
    async get_sorted(): Promise<SearchResult[]> {
        if (this.elements.length === 0) return [];
        try {
            // Compress payload for C engine processing
            const payload = this.elements.map(i => `${Math.round(i.score)}:${i.id}`).join(',');
            const res = await fetch('/api/dsa', { 
                method: 'POST', 
                headers: {'Content-Type': 'application/json'}, 
                body: JSON.stringify({ action: 'heap_rank', payload }) 
            });
            const sortedIds: string[] = await res.json();
            
            // Map the sorted output IDs back to our complex objects
            return sortedIds.map(id => this.elements.find(e => e.id === id)!).filter(Boolean);
        } catch (e) {
            console.warn("C Engine unavailable, utilizing frontend sorting fallback.");
            return [...this.elements].sort((a, b) => b.score - a.score);
        }
    }

    clear() { 
        this.elements = []; 
    }
}

export class NativeHistoryMap {
    private table_size = 37;
    private table: (IHashNode | null)[] = new Array(this.table_size).fill(null);
    private CACHE_KEY = 'smart_engine_v6_native';

    constructor() { this.load(); }

    private hash(key: string): number {
        let h = 0;
        for (let i = 0; i < key.length; i++) {
            h = (h << 5) - h + key.charCodeAt(i);
            h |= 0;
        }
        return Math.abs(h % this.table_size);
    }

    put(key: string, results: SearchResult[], aiAnalysis: string | null) {
        const idx = this.hash(key);
        let curr = this.table[idx];
        while (curr) {
            if (curr.key === key) {
                curr.results = results;
                curr.aiAnalysis = aiAnalysis;
                curr.timestamp = Date.now();
                this.save();
                return;
            }
            curr = curr.next;
        }
        const newNode: IHashNode = {
            key,
            results,
            aiAnalysis,
            timestamp: Date.now(),
            next: this.table[idx]
        };
        this.table[idx] = newNode;
        this.save();
    }

    get(key: string): IHashNode | null {
        const idx = this.hash(key);
        let curr = this.table[idx];
        while (curr) {
            if (curr.key === key) return curr;
            curr = curr.next;
        }
        return null;
    }

    get_all(): IHashNode[] {
        const all: IHashNode[] = [];
        for (const head of this.table) {
            let curr = head;
            while (curr) {
                all.push(curr);
                curr = curr.next;
            }
        }
        return all.sort((a, b) => b.timestamp - a.timestamp);
    }

    remove(key: string): void {
        const idx = this.hash(key);
        let curr = this.table[idx];
        let prev: IHashNode | null = null;
        
        while (curr) {
            if (curr.key === key) {
                if (prev) {
                    prev.next = curr.next; // Detach node
                } else {
                    this.table[idx] = curr.next; // Head of list logic
                }
                this.save();
                return;
            }
            prev = curr;
            curr = curr.next;
        }
    }

    clear(): void {
        this.table = new Array(this.table_size).fill(null);
        this.save();
    }

    private save() {
        if (typeof window !== 'undefined') {
            localStorage.setItem(this.CACHE_KEY, JSON.stringify(this.get_all()));
        }
    }

    private load() {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem(this.CACHE_KEY);
            if (saved) {
                try {
                    const data: IHashNode[] = JSON.parse(saved);
                    data.forEach(item => this.put(item.key, item.results, item.aiAnalysis));
                } catch (e) {}
            }
        }
    }
}