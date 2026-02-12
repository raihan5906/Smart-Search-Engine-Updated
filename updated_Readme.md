# Smart Search Engine: Systems-Oriented Research Platform

This is a comprehensive technical breakdown of our **Smart Search Engine** project. Built as a high-performance research platform, it bridges the gap between traditional web search and deep architectural AI analysis.

Unlike standard search engines that prioritize broad relevance, this system focuses on **Systems Engineering and Architecture**, providing users with technical briefings, complexity analysis, ranked knowledge nodes, and an interactive AI chat layer to dive deeper into technical topics.

---

## 🚀 Core Features

- **Architectural Analysis (Neural Node)**: Uses Google's `gemini-3-pro-preview` model with a max thinking budget (32,768) to generate deep-dive technical reports, scalability metrics, and system constraints.
- **Interactive AI Chat**: A dedicated contextual chat interface (`AiChat.tsx`) allowing users to ask follow-up questions, upload images/documents, and interrogate the generated research briefings.
- **High-Performance Web Ranking**: Queries the Serper.dev API for high-credibility organic results and ranks them using a custom **Max Heap** algorithm, prioritizing technical domains (GitHub, StackOverflow, arXiv).
- **C-Engine Simulation & Execution**: Uses native C binaries (`dsaLogic.c`), compiled and executed on the fly via Node.js `child_process`, to handle computationally heavy data structures (Tries & Heaps).
- **Low-Latency Suggestions**: Utilizes a persistent Prefix Trie to provide instant, real-time search suggestions.
- **Offline History Cache**: Implements a custom Hash Map (Chaining method) over `localStorage` to store and instantly retrieve previous research blocks without unnecessary API calls.

---

## 🛠️ Tech Stack & Architecture

### Frontend Layer
- **Framework**: React 19 / Next.js 14
- **Styling**: Tailwind CSS (with custom keyframe animations like shimmering skeleton loaders and execution flows).
- **UI Details**: Features a modern, systems-oriented UI with an embedded SVG Gemini Sparkle favicon.

### AI & API Layer
- **AI SDK**: `@google/genai` (Google Gemini API).
- **Model**: `gemini-3-pro-preview` optimized for objective, professional, and Markdown-formatted technical briefings.
- **Web Search**: Serper API for real-time organic web indexing.

### Systems/Native Layer (C & Node.js)
- **Trie Indexing**: A flat-array based Prefix Trie written in C, state-persisted via binary files (`.dsa_trie.bin`).
- **Heap Ranking**: A C-based Max Heap implementation that ranks serialized web results.
- **Execution Bridge**: Next.js API Routes (`pages/api/dsa.ts`) act as a bridge, compiling C code via `gcc` and executing it securely to return JSON back to the frontend.

---

## 🧠 Data Structures Used

| Data Structure | Implementation Detail | Purpose |
| :--- | :--- | :--- |
| **Prefix Trie** | C-based flat array with 27-way branching and DFS. | Real-time search suggestions and auto-completion. |
| **Max Heap** | Binary tree stored in a contiguous array with bubble-up/down logic (C Native). | Ranking search results based on credibility and technical relevance. |
| **Hash Table** | Chaining method (Linked List) with a polynomial rolling hash function (TypeScript). | Persistent offline history storage (Research Cache). |

---

## 💻 Getting Started (Local Development)

### Prerequisites
1. **Node.js** (v18 or higher)
2. **GCC (GNU Compiler Collection)**: Required to compile the C-engine logic (`dsaLogic.c`). 
   - *Windows*: Install via MinGW/MSYS2.
   - *Mac*: `xcode-select --install`
   - *Linux*: `sudo apt install build-essential`

### 1. Clone & Install
```bash
git clone https://github.com/your-username/smart-engine.git
cd smart-engine
npm install
```

### 2. Environment Variables
Create a `.env.local` file in the root directory and add your API keys:
```env
# Google Gemini API Key
API_KEY=your_gemini_api_key_here

# Serper.dev API Key (Google Search)
SERPER_API_KEY=your_serper_api_key_here
```

### 3. Run the Development Server
```bash
npm run dev
```
The app will be available at `http://localhost:3000`. The first search will automatically compile the C binaries in the background.

---

## 🔍 UI / UX Highlights

- **Code Execution Preview**: A visually simulated C-runtime stack (`CodeExecutionPreview.tsx`) that shows the user exactly how their data is moving through the engine (e.g., `fetch_organic_api`, `trie_insert_node`, `heap_bubble_up`).
- **Markdown Parsing**: Custom regex-based sanitization formats AI output into clean, highly readable technical headers, removing raw LaTeX artifacts or unwanted AI preambles.
- **Cache-First Architecture**: Searching for a previously queried term will instantly load results from the `NativeHistoryMap` cache, bypassing network latency and API costs.

---

## 🔮 Future Enhancements

- **WebAssembly (WASM) Integration**: Cross-compiling the C implementation directly to WASM to run the DSA logic securely in the browser without relying on Node.js `child_process`.
- **Graph Visualization**: Implementing a Node/Edge graph to visualize relationships between different saved research topics.
- **Multi-Modal Briefings**: Expanding the AI Chat to dynamically generate architectural diagrams directly in the chat window.

---
*Engine Core v6.6 // Technical Context Optimized*
