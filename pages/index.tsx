import React, { useState, useMemo, useEffect } from 'react';
import Head from 'next/head';
import { NativeTrie, NativeMaxHeap, NativeHistoryMap } from '../services/dsaLogic';
import { SearchResult, SearchMode, AppView } from '../types';
import { HeapVisualizer } from '../components/HeapVisualizer';
import { CodeExecutionPreview } from '../components/CodeExecutionPreview';
import { WebResultSkeleton, AiAnalysisSkeleton } from '../components/Skeleton';
import { getDeepAnalysis } from '../services/geminiService';
import { AiChat } from '../components/AiChat';

const INITIAL_SUGGESTIONS = [
  "Artificial intelligence advancements",
  "Blockchain scalability solutions",
  "Cybersecurity threat landscape",
  "Decentralized finance innovations",
  "Edge computing applications",
  "Future of fintech platforms",
  "Generative AI use cases",
  "Human-computer interaction trends",
  "Internet of Things security",
  "JavaScript performance optimization",
  "Knowledge graph applications",
  "Low-code development platforms",
  "Machine learning model interpretability",
  "Next-generation wireless networks",
  "Open-source contribution guide",
  "Predictive analytics in healthcare",
  "Quantum computing breakthroughs",
  "Robotics process automation",
  "Sustainable smart cities",
  "Trustworthy AI frameworks",
  "User experience design principles",
  "Virtual reality in education",
  "Web3 ecosystem growth",
  "Explainable AI techniques",
  "Yield optimization strategies",
  "Zero-trust security architecture",
  "Current state of LLM reasoning", 
  "Quantum advantage in 2024", 
  "Next-gen semiconductor manufacturing", 
  "Sustainable energy storage breakthroughs", 
  "Bio-digital interface research", 
  "Autonomous systems safety protocols",
  "Tuna fish",
  "Autonomous systems safety protocols",
  "Bio-digital interface research",
  "Current state of LLM reasoning",
  "Decentralized ledger scalability limits",
  "Exascale computing architecture shifts",
  "Fusion plasma containment stability",
  "Genomic editing ethical frameworks",
  "High-room-temperature superconductivity",
  "Ion-trap quantum computing fidelity",
  "Just-in-time neural architecture search",
  "Kinetic energy recovery optimization",
  "Liquid-metal cooling in microchips",
  "Multimodal transformer latent spaces",
  "Next-gen semiconductor manufacturing",
  "Optical computing interconnect speeds",
  "Photonic integrated circuit design",
  "Quantum advantage in 2024",
  "Robotic swarm coordination dynamics",
  "Sustainable energy storage breakthroughs",
  "Tuna fish",
  "Unsupervised representation learning depth",
  "Vector database retrieval efficiency",
  "Wide-bandgap power electronics",
  "Xenotransplantation vascular integration",
  "Yoctosecond laser pulse applications",
  "Zero-knowledge proof implementation costs"
];

const TECHNICAL_DOMAINS = [
  'github.com', 'stackoverflow.com', 'docs.microsoft.com', 
  'developer.mozilla.org', 'arxiv.org', 'medium.com', 'leetcode.com',
  'dev.to', 'nvidia.com', 'google.dev', 'openai.com', 
  'python.org', 'rust-lang.org', 'aws.amazon.com', 'azure.microsoft.com'
];

const calculateTechnicalWeight = (item: any, query: string, index: number): number => {
  let score = 70 - index;
  const hostname = new URL(item.link).hostname.toLowerCase();
  if (TECHNICAL_DOMAINS.some(d => hostname.includes(d))) {
    score += 25;
  }
  const qWords = query.toLowerCase().split(/\s+/);
  const title = item.title.toLowerCase();
  const snippet = item.snippet.toLowerCase();
  qWords.forEach(word => {
    if (word.length < 3) return;
    if (title.includes(word)) score += 5;
    if (snippet.includes(word)) score += 2;
  });
  return Math.min(Math.max(score, 10), 99);
};

const refineAiText = (text: string | undefined): string => {
  if (!text) return "";
  return text
    .replace(/^(Subject|Date|Reference Date|Classification|Research Briefing|Briefing Summary|Metadata|Topic|Title|Author|Classification Level)[\s:-].*$/gim, '')
    .replace(/^---$/gm, '')
    .replace(/\$\$/g, '')
    .replace(/\$/g, '')
    .replace(/\\\(|\\\)/g, '')
    .replace(/\\\[|\\\]/g, '')
    .trim();
};

const CodeBlock = ({ code, language }: { code: string; language?: string }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="relative my-8 group">
      <div className="absolute right-4 top-4 flex items-center gap-2 z-20">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest bg-slate-900/80 backdrop-blur px-2.5 py-1 rounded-lg border border-white/10">
          {language || 'code'}
        </span>
        <button 
          onClick={handleCopy}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg active:scale-95"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.3)] bg-[#0d1117]">
        <pre className="p-8 overflow-x-auto font-mono text-[16px] leading-relaxed text-slate-200">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};

const FormattedAiResponse = ({ text, query, isPreview = false, onToggleExpand, onStartChat }: { text: string; query: string; isPreview?: boolean; onToggleExpand?: () => void, onStartChat?: () => void }) => {
  const [copiedAll, setCopiedAll] = useState(false);
  const isErrorMessage = text.startsWith("AI_SYSTEM_FAULT") || text.startsWith("ERROR_") || text.startsWith("FATAL_");
  const parts = text.split(/(```[\s\S]*?```)/g);
  const handleCopyAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };
  return (
    <div className={`bg-white p-10 rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-200/40 relative transition-all ${isPreview ? 'max-h-[32rem] overflow-hidden' : ''} ${isErrorMessage ? 'border-red-100 bg-red-50/20' : ''}`}>
      {!isPreview && !isErrorMessage && (
        <div className="absolute top-8 right-10 z-10 flex gap-3">
          <button onClick={onStartChat} className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] transition-all hover:bg-blue-700 shadow-xl active:scale-95">DIVE DEEPER</button>
          <button onClick={handleCopyAll} className="flex items-center gap-2 bg-slate-950 text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] transition-all hover:bg-blue-600 shadow-xl active:scale-95">{copiedAll ? 'COPIED' : ' COPY '}</button>
        </div>
      )}
      <div className="space-y-6">
        {isErrorMessage ? (
          <div className="flex flex-col items-center justify-center py-10 text-center animate-fade-in">
            <div className="w-20 h-20 bg-red-100 text-red-600 rounded-[2rem] flex items-center justify-center mb-8 shadow-inner">
               <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
               </svg>
            </div>
            <h3 className="text-red-900 font-black text-2xl mb-4 uppercase tracking-tighter">AI Node Connection Fault</h3>
            <div className="bg-white border border-red-50 p-8 rounded-[2.5rem] shadow-xl max-w-xl mx-auto">
              <p className="text-red-600 font-mono text-[14px] leading-relaxed font-bold break-words">{text}</p>
            </div>
          </div>
        ) : parts.map((part, i) => {
          if (part.startsWith('```')) {
            const match = part.match(/```(\w+)?\n([\s\S]*?)```/);
            const lang = match ? match[1] : '';
            const code = match ? match[2] : part.replace(/```/g, '');
            return isPreview ? null : <CodeBlock key={i} code={code} language={lang} />;
          }
          const refined = refineAiText(part);
          if (!refined) return null;
          const lines = refined.split('\n');
          return (
            <div key={i} className="space-y-4">
              {lines.map((line, lineIdx) => {
                const headerMatch = line.match(/^(#+)\s+(.*)$/);
                if (headerMatch) {
                  const level = headerMatch[1].length;
                  const content = headerMatch[2].replace(/\*\*/g, '');
                  return (
                    <h3 key={lineIdx} className={`text-blue-600 font-black uppercase tracking-tight mt-10 mb-4 leading-tight flex items-center gap-4 ${level <= 2 ? 'text-[24px]' : 'text-[20px]'}`}>
                      <span className="h-6 w-1.5 bg-blue-600 rounded-full shrink-0"></span>
                      {content}
                    </h3>
                  );
                }
                const listMatch = line.match(/^[\*\-]\s+(.*)$/);
                if (listMatch) {
                  const content = listMatch[1];
                  const formattedContent = content.split(/(\*\*.*?\*\*)/g).map((inner, pIdx) => {
                    if (inner.startsWith('**') && inner.endsWith('**')) {
                      return <strong key={pIdx} className="font-black text-slate-950 uppercase text-[14px] tracking-tight">{inner.slice(2, -2)}</strong>;
                    }
                    return inner;
                  });
                  return (
                    <div key={lineIdx} className="flex gap-4 items-start ml-2 group">
                      <div className="w-2 h-2 rounded-full bg-blue-200 mt-2.5 shrink-0 group-hover:bg-blue-600 transition-colors" />
                      <div className="text-[17px] font-medium text-slate-800 leading-relaxed">{formattedContent}</div>
                    </div>
                  );
                }
                const inlineParts = line.split(/(\*\*.*?\*\*)/g);
                const hasContent = line.trim().length > 0;
                if (!hasContent) return <div key={lineIdx} className="h-3" />;
                return (
                  <p key={lineIdx} className="text-[17px] font-medium text-slate-800 leading-relaxed">
                    {inlineParts.map((inner, pIdx) => {
                      if (inner.startsWith('**') && inner.endsWith('**')) {
                        return <strong key={pIdx} className="font-black text-slate-950 uppercase text-[14px] tracking-tight">{inner.slice(2, -2)}</strong>;
                      }
                      return inner;
                    })}
                  </p>
                );
              })}
            </div>
          );
        })}
      </div>
      {isPreview && onToggleExpand && !isErrorMessage && (
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-white via-white/95 to-transparent flex items-end justify-center pb-10 gap-4">
            <button onClick={onToggleExpand} className="bg-slate-950 text-white px-10 py-3.5 rounded-full text-[11px] font-black uppercase tracking-widest hover:bg-blue-600 transition-all shadow-2xl active:scale-95">Expand Briefing</button>
            <button onClick={onStartChat} className="bg-blue-600 text-white px-10 py-3.5 rounded-full text-[11px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-2xl active:scale-95">Open AI Chat</button>
        </div>
      )}
    </div>
  );
};

export default function Home() {
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [visibleResultsCount, setVisibleResultsCount] = useState(10);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchMode, setSearchMode] = useState<SearchMode>('all');
  const [currentView, setCurrentView] = useState<AppView>('search');
  const [isAiExpanded, setIsAiExpanded] = useState(false);
  const [searchStage, setSearchStage] = useState<number>(0);
  const [hiddenSuggestions, setHiddenSuggestions] = useState<Set<string>>(new Set());

  // Using the Native Engines (C-Simulation)
  const historyMap = useMemo(() => new NativeHistoryMap(), []);

  useEffect(() => {
    INITIAL_SUGGESTIONS.forEach(s => NativeTrie.insert(s));
    historyMap.get_all().forEach(item => NativeTrie.insert(item.key));
  }, [historyMap]);

  const serperKey = (process.env.SERPER_API_KEY || '').trim();

  const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    if (val.length > 0) {
      const sugs = await NativeTrie.suggest(val);
      setSuggestions(sugs.filter((s: string) => !hiddenSuggestions.has(s)));
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleRemoveSuggestion = (e: React.MouseEvent, suggestionToRemove: string) => {
    e.stopPropagation();
    setHiddenSuggestions(prev => {
      const next = new Set(prev);
      next.add(suggestionToRemove);
      return next;
    });
    setSuggestions(prev => prev.filter(s => s !== suggestionToRemove));
    historyMap.remove(suggestionToRemove);
  };

  const executeSearch = async (searchTerm: string = query) => {
    const finalTerm = searchTerm.trim();
    if (!finalTerm) return;
    
    setQuery(finalTerm);
    setIsSearching(true);
    setVisibleResultsCount(10);
    setSearchStage(1); 
    setHasSearched(true);
    setShowSuggestions(false);
    setAiAnalysis(null);
    setResults([]);
    setCurrentView('search');
    setIsAiExpanded(false);

    // Find cache using case-insensitive matching
    const cached = historyMap.get_all().find(item => item.key.toLowerCase() === finalTerm.toLowerCase());
    
    // Check if the cache is actually fulfilling the required search mode
    const isMissingWeb = (searchMode === 'all' || searchMode === 'web') && (!cached?.results || cached.results.length === 0);
    const isMissingAi = (searchMode === 'all' || searchMode === 'ai') && !cached?.aiAnalysis;

    // Only skip fetching if the cache exists AND has the data we need for the active tab
    if (cached && !isMissingWeb && !isMissingAi) {
      setSearchStage(5); 
      setTimeout(() => {
        setResults(cached.results || []);
        setAiAnalysis(cached.aiAnalysis || null);
        setIsSearching(false);
        setSearchStage(0);
      }, 500);
      return;
    }

    NativeTrie.insert(finalTerm);

    try {
      let serperPromise = Promise.resolve({ organic: [] });
      let geminiPromise: Promise<string> = Promise.resolve('');

      if (searchMode === 'all' || searchMode === 'web') {
        if (!serperKey || serperKey === 'api_key') {
           console.warn("SERPER_API_KEY missing");
        } else {
          serperPromise = fetch('https://google.serper.dev/search', {
            method: 'POST',
            headers: { 'X-API-KEY': serperKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({ q: finalTerm, num: 40 }) 
          }).then(res => res.json());
        }
      }

      if (searchMode === 'all' || searchMode === 'ai') {
        geminiPromise = getDeepAnalysis(finalTerm);
      }

      const [serperData, aiText] = await Promise.all([
        serperPromise.catch(() => ({ organic: [] })),
        geminiPromise.catch((err) => `AI_SYSTEM_FAULT: ${err.message || 'Connection lost.'}`)
      ]);

      setSearchStage(2); 

      let finalResults: SearchResult[] = [];
      if (serperData.organic) {
        setSearchStage(3); 
        const heap = new NativeMaxHeap();
        serperData.organic.forEach((item: any, idx: number) => {
          const technicalWeight = calculateTechnicalWeight(item, finalTerm, idx);
          heap.insert({
            id: `serper-${idx}`,
            title: item.title,
            url: item.link,
            snippet: item.snippet,
            score: technicalWeight,
            domain: new URL(item.link).hostname,
            isCredible: true
          });
        });
        finalResults = await heap.get_sorted();
        setResults(finalResults);
      }

      setSearchStage(4); 
      setAiAnalysis(aiText || null);
      setSearchStage(5); 
      
      // Merge new fetch with existing cache (prevents wiping AI data if only Web was fetched)
      const finalSavedResults = finalResults.length > 0 ? finalResults : (cached?.results || []);
      const finalSavedAi = aiText ? aiText : (cached?.aiAnalysis || null);
      
      historyMap.put(cached ? cached.key : finalTerm, finalSavedResults, finalSavedAi);

    } catch (e: any) {
      console.error(e);
      setAiAnalysis(`FATAL_SYSTEM_FAULT: ${e.message}`);
    } finally {
      setTimeout(() => {
        setIsSearching(false);
        setSearchStage(0);
      }, 800);
    }
  };

  const startChatMode = (q: string = query, context: string | null = aiAnalysis) => {
    setQuery(q);
    setAiAnalysis(context);
    setCurrentView('chat');
  };

  const ModeTabs = () => (
    <div className="bg-slate-100 p-1.5 rounded-2xl flex gap-1 w-fit shadow-inner">
      {(['all', 'web', 'ai'] as SearchMode[]).map(mode => (
        <button
          key={mode}
          onClick={() => setSearchMode(mode)}
          className={`px-10 py-3 rounded-xl text-xs font-black uppercase tracking-[0.1em] transition-all duration-300 ${searchMode === mode ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
        >
          {mode}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <Head>
        <title>Smart Search Engine</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%232563eb'%3E%3Cpath d='M12 0C12 6.627 17.373 12 24 12C17.373 12 12 17.373 12 24C12 17.373 6.627 12 0 12C6.627 12 12 6.627 12 0Z' /%3E%3C/svg%3E" />
      </Head>
      <div className="min-h-screen bg-[#fafbfc] selection:bg-blue-100 flex flex-col font-sans">
        <header className="py-4 px-10 flex justify-between items-center z-50">
          <div onClick={() => { setHasSearched(false); setCurrentView('search'); }} className="flex items-center gap-3 cursor-pointer group">
            <h2 className="text-xl font-black tracking-tight text-slate-900"> <span className="text-blue-600">Smart Search Engine</span></h2>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => { setCurrentView('search'); setHasSearched(false); }} className={`px-6 py-2 rounded-full font-bold text-[11px] uppercase tracking-widest transition-all ${currentView === 'search' && !hasSearched ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}>HOME</button>
            <button onClick={() => { setCurrentView('history'); setHasSearched(true); }} className={`px-6 py-2 rounded-full font-bold text-[11px] uppercase tracking-widest transition-all ${currentView === 'history' ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-100 text-slate-400'}`}>HISTORY</button>
          </div>
        </header>

        {currentView === 'chat' ? (
          <div className="flex-1 px-10 py-6 overflow-hidden">
            <AiChat initialQuery={query} initialContext={aiAnalysis || undefined} onBack={() => setCurrentView(hasSearched ? 'search' : 'history')} />
          </div>
        ) : currentView === 'history' ? (
          <HistoryPage onExecute={executeSearch} onOpenChat={startChatMode} historyMap={historyMap} />
        ) : hasSearched ? (
          <div className="flex-1 overflow-y-auto px-10 py-6">
            <div className="max-w-7xl mx-auto w-full px-4 lg:px-8">
              <div className="flex flex-col items-center gap-6 mb-16">
                <div className="w-full relative group max-w-4xl">
                  <div className="flex items-center bg-white border border-slate-200 rounded-full px-8 py-2.5 shadow-2xl shadow-slate-200/40 focus-within:ring-8 focus-within:ring-blue-50 transition-all">
                    <input type="text" value={query} onChange={handleInputChange} onKeyDown={(e) => e.key === 'Enter' && executeSearch()} onFocus={() => query.length > 0 && setShowSuggestions(true)} className="flex-1 bg-transparent outline-none text-slate-900 text-[18px] font-bold py-3" />
                    <button onClick={() => executeSearch()} className="bg-slate-900 text-white px-10 py-3.5 rounded-full font-black text-[11px] uppercase tracking-widest active:scale-95 transition-all ml-4">SEARCH</button>
                  </div>
                  {showSuggestions && suggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-4 bg-white border border-slate-100 rounded-[2.5rem] shadow-2xl overflow-hidden py-4 animate-fade-in z-50">
                      {suggestions.map((s, i) => (
                        <div key={i} onClick={() => executeSearch(s)} className="w-full text-left px-10 py-3.5 hover:bg-slate-50 text-[16px] font-black text-slate-800 flex items-center justify-between transition-all group cursor-pointer">
                          <span className="tracking-tight">{s}</span>
                          <button 
                            onClick={(e) => handleRemoveSuggestion(e, s)}
                            className="text-slate-300 hover:text-red-500 p-2 rounded-full hover:bg-red-50 transition-colors"
                            title="Remove suggestion"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <ModeTabs />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                <div className={`${searchMode === 'all' ? 'col-span-12 lg:col-span-8' : 'col-span-12'} space-y-12`}>
                    {(searchMode === 'all' || searchMode === 'ai') && (
                      <div className="animate-fade-in w-full">
                        {isSearching ? <AiAnalysisSkeleton /> : aiAnalysis ? (
                          <FormattedAiResponse text={aiAnalysis} query={query} isPreview={searchMode === 'all' && !isAiExpanded} onToggleExpand={() => setIsAiExpanded(true)} onStartChat={() => startChatMode(query, aiAnalysis)} />
                        ) : (
                          <div className="p-20 text-center bg-white border-2 border-dashed border-slate-100 rounded-[2.5rem] flex flex-col items-center justify-center">
                            <p className="text-slate-300 font-black uppercase tracking-[0.5em] text-xs">Analysis Node Unavailable</p>
                          </div>
                        )}
                      </div>
                    )}

                    {(searchMode === 'all' || searchMode === 'web') && (
                      <div className="space-y-10 animate-fade-in w-full">
                         <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.4em] border-b border-slate-100 pb-3">Indexed Knowledge Nodes</h4>
                         {isSearching ? <div className="space-y-10"><WebResultSkeleton /></div> : (
                            <div className="flex flex-col space-y-10">
                              <div className="space-y-12">
                                {results.slice(0, visibleResultsCount).map((res, idx) => (
                                    <div key={res.id} className="group transition-all">
                                      <div className="flex items-center gap-3 mb-2">
                                        <span className="bg-slate-100 text-slate-500 font-black text-[9px] px-2 py-0.5 rounded-md border border-slate-200 uppercase tracking-widest">RANK_{idx + 1}</span>
                                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-tight">{res.domain}</span>
                                      </div>
                                      <a href={res.url} target="_blank" className="text-[22px] font-bold text-slate-950 hover:text-blue-600 block mb-3 leading-tight tracking-tight transition-colors">{res.title}</a>
                                      <p className="text-slate-600 text-[16px] font-medium leading-relaxed line-clamp-3 opacity-90 max-w-3xl">{res.snippet}</p>
                                    </div>
                                ))}
                              </div>
                              {results.length > visibleResultsCount && (
                                <div className="pt-10 pb-10 flex justify-center">
                                  <button onClick={() => setVisibleResultsCount(p => p + 10)} className="bg-slate-950 hover:bg-blue-600 text-white px-16 py-4 rounded-full font-black text-[11px] uppercase tracking-[0.3em] transition-all shadow-xl active:scale-95">Load More Nodes</button>
                                </div>
                              )}
                            </div>
                         )}
                      </div>
                    )}
                </div>
                {searchMode === 'all' && (
                  <aside className="col-span-12 lg:col-span-4 space-y-10">
                    <div className="sticky top-10 space-y-10">
                      <HeapVisualizer results={results} />
                      <div className="bg-slate-950 p-8 rounded-[2.5rem] shadow-[0_40px_100px_-20px_rgba(0,0,0,0.4)] border border-white/5 relative overflow-hidden">
                        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-10 relative z-10 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping"></span>
                          C-Engine Flow
                        </h3>
                        <CodeExecutionPreview activeStage={searchStage} />
                      </div>
                    </div>
                  </aside>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 animate-fade-in">
            <div className="text-center mb-10">
              <h1 className="text-6xl font-black tracking-tighter text-slate-900 mb-12 scale-y-95 leading-none"> <span className="text-blue-600">Smart Search Engine</span></h1>
            </div>
            <div className="w-full max-w-4xl flex flex-col items-center gap-10">
              <ModeTabs />
              <div className="w-full relative group">
                <div className="flex items-center bg-white border border-slate-200 rounded-full px-8 py-2.5 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] focus-within:ring-8 focus-within:ring-blue-50 transition-all hover:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.1)]">
                  <svg className="w-6 h-6 text-slate-200 mr-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  <input autoFocus type="text" value={query} onChange={handleInputChange} onKeyDown={(e) => e.key === 'Enter' && executeSearch()} onFocus={() => query.length > 0 && setShowSuggestions(true)} placeholder="Initialize systems research search..." className="flex-1 bg-transparent outline-none text-slate-900 text-[18px] font-black py-4 placeholder:text-slate-200" />
                  <button onClick={() => executeSearch()} className="bg-[#0f172a] text-white px-10 py-4 rounded-full font-black text-[11px] uppercase tracking-[0.2em] hover:bg-black transition-all shadow-2xl active:scale-95 whitespace-nowrap ml-6">SEARCH</button>
                </div>
                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-4 bg-white border border-slate-100 rounded-[2.5rem] shadow-2xl overflow-hidden py-4 animate-fade-in z-50">
                    {suggestions.map((s, i) => (
                      <div key={i} onClick={() => executeSearch(s)} className="w-full text-left px-10 py-3.5 hover:bg-slate-50 text-[16px] font-black text-slate-800 flex items-center justify-between transition-all group cursor-pointer">
                        <span className="tracking-tight">{s}</span>
                        <button 
                          onClick={(e) => handleRemoveSuggestion(e, s)}
                          className="text-slate-300 hover:text-red-500 p-2 rounded-full hover:bg-red-50 transition-colors"
                          title="Remove suggestion"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        <footer className="py-10 text-center text-[11px] font-black text-slate-300 uppercase tracking-[0.5em] mt-auto">DSA-Powered Smart Search Engine</footer>
        <style>{`@keyframes fade-in { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }.animate-fade-in { animation: fade-in 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }`}</style>
      </div>
    </>
  );
}

const HistoryPage = ({ onExecute, onOpenChat, historyMap }: { onExecute: (q: string) => void, onOpenChat: (q: string, context: string | null) => void, historyMap: NativeHistoryMap }) => {
  const [filter, setFilter] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  
  const all = useMemo(() => historyMap.get_all(), [refreshTrigger, historyMap]);
  const filtered = useMemo(() => all.filter(e => e.key.toLowerCase().includes(filter.toLowerCase())), [all, filter]);

  const handleDelete = (key: string) => {
    historyMap.remove(key);
    setRefreshTrigger(p => p + 1);
  };

  return (
    <div className="max-w-6xl mx-auto px-6 sm:px-10 py-16 animate-fade-in flex-1 overflow-y-auto">
      <div className="flex flex-col md:flex-row justify-between items-center mb-12 border-b border-slate-100 pb-10 gap-8">
        <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter w-full md:w-auto">Previously Searched</h2>
        <div className="relative w-full md:w-96">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input 
            type="text" 
            placeholder="Filter history..." 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)} 
            className="w-full pl-12 pr-6 py-3.5 bg-white border border-slate-100 rounded-full text-sm font-bold text-slate-700 outline-none shadow-sm focus:ring-4 focus:ring-blue-50 focus:border-blue-100 transition-all placeholder:text-slate-300" 
          />
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {filtered.length > 0 ? filtered.map((item, idx) => (
          <div key={idx} className="p-8 bg-white border border-slate-50 rounded-[2rem] hover:shadow-xl hover:-translate-y-1 transition-all duration-300 shadow-sm flex flex-col gap-2 relative group">
            <div className="flex justify-between items-center w-full mb-2">
              <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">BLOCK {idx}</span>
              <div className="flex gap-2 items-center">
                <button onClick={() => onExecute(item.key)} className="bg-blue-50 text-blue-600 px-4 py-1.5 rounded-full font-black text-[9px] uppercase hover:bg-blue-100 transition-colors tracking-widest active:scale-95">SEARCH</button>
                <button onClick={() => onOpenChat(item.key, item.aiAnalysis)} className="bg-[#0f172a] text-white px-4 py-1.5 rounded-full font-black text-[9px] uppercase hover:bg-black transition-colors tracking-widest active:scale-95">AI MODE</button>
                <button onClick={() => handleDelete(item.key)} className="bg-red-50 text-red-500 hover:bg-red-100 hover:text-red-600 w-7 h-7 flex items-center justify-center rounded-full transition-colors active:scale-95" title="Delete Record">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            </div>
            
            <h3 className="text-[22px] font-black text-slate-900 tracking-tight leading-snug mb-6 pr-4">{item.key}</h3>
            
            <div className="flex justify-between items-center mt-auto pt-4">
              <span className="text-[11px] font-bold text-slate-400">{new Date(item.timestamp).toLocaleDateString()}</span>
              <span className="bg-slate-50 text-slate-400 px-3 py-1 rounded-full text-[9px] font-bold tracking-widest uppercase">{item.results ? item.results.length : 0} NODES</span>
            </div>
          </div>
        )) : (
          <div className="py-20 text-center bg-slate-50/50 rounded-[2.5rem] col-span-full border border-dashed border-slate-200">
            <span className="text-slate-300 font-black uppercase tracking-[0.6em] text-xs">Cache Empty</span>
          </div>
        )}
      </div>
    </div>
  );
};