
export interface SearchResult {
  id: string;
  title: string;
  url: string;
  snippet: string;
  score: number;
  domain: string;
  isCredible: boolean;
}

export interface TrieNode {
  children: { [key: string]: TrieNode };
  isEndOfWord: boolean;
  historyCount: number;
}

export interface HashNode {
  key: string;
  timestamp: number;
  results: SearchResult[];
  aiAnalysis: string | null;
  next: HashNode | null;
}

export type SearchMode = 'all' | 'web' | 'ai';
export type AppView = 'search' | 'history' | 'chat';

export interface StackFrame {
  functionName: string;
  params: Record<string, any>;
  returnValue?: any;
  isActive: boolean;
  depth: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  parts: { text?: string; inlineData?: { data: string; mimeType: string } }[];
}
