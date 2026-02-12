import React, { useState, useEffect } from 'react';
import { StackFrame } from '../types';

interface PreviewProps {
  activeStage?: number;
}

export const CodeExecutionPreview: React.FC<PreviewProps> = ({ activeStage = 0 }) => {
  const [internalStep, setInternalStep] = useState(0);

  // If activeStage is provided by parent (App.tsx during search), use it.
  // Otherwise, idle in a loop to show system readiness.
  const currentStep = activeStage > 0 ? activeStage : internalStep;

  const frames: StackFrame[] = [
    { functionName: 'SYSTEM_IDLE', params: { status: 'READY' }, isActive: currentStep === 0, depth: 0 },
    { functionName: 'FETCHING_API', params: { source: 'SERPER_GEMINI' }, isActive: currentStep === 1, depth: 0.5 },
    { functionName: 'TRIE_INDEXING', params: { nodes: 'PREFIX_SUGGEST' }, isActive: currentStep === 2, depth: 1 },
    { functionName: 'HEAP_RANKING', params: { sorting: 'MAX_WEIGHT' }, isActive: currentStep === 3, depth: 1.5 },
    { functionName: 'AI_REFINING', params: { model: 'GEMINI_3_FLASH' }, isActive: currentStep === 4, depth: 1 },
    { functionName: 'PERSISTING', params: { storage: 'HASH_MAP' }, isActive: currentStep === 5, depth: 0.5 },
  ];

  useEffect(() => {
    // Only idle-loop if not searching
    if (activeStage === 0) {
      const interval = setInterval(() => setInternalStep(s => (s + 1) % 6), 3000);
      return () => clearInterval(interval);
    }
  }, [activeStage]);

  return (
    <div className="flex flex-col-reverse gap-3 w-full relative">
      <div className="absolute left-1 top-0 bottom-0 w-px bg-blue-500/20 ml-2"></div>
      
      {frames.map((f, i) => (
        <div 
          key={i} 
          style={{ 
            marginLeft: `${f.depth * 6}px`, 
            opacity: f.isActive ? 1 : 0.2,
            transform: f.isActive ? 'scale(1.01)' : 'scale(1)'
          }}
          className={`relative p-4 border font-mono text-[11px] transition-all duration-700 rounded-2xl flex justify-between items-center group gap-2 min-w-0 ${
            f.isActive 
              ? 'bg-blue-600 border-blue-400 text-white shadow-[0_10px_30px_rgba(37,99,235,0.4)] z-10' 
              : 'bg-white/5 border-white/5 text-slate-500'
          }`}
        >
          {f.isActive && (
            <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 bg-blue-500 rounded-full border-2 border-slate-950"></div>
          )}
          
          <div className="flex items-center gap-3 min-w-0 flex-1 overflow-hidden">
            <span className="opacity-40 text-[9px] font-black shrink-0">{String(i).padStart(2, '0')}</span>
            <span className="font-black tracking-tighter truncate uppercase">{f.functionName}</span>
          </div>
          
          <div className={`px-2.5 py-1.5 rounded-xl text-[8px] font-black border transition-colors shrink-0 whitespace-nowrap overflow-hidden max-w-[100px] text-ellipsis ${
            f.isActive 
              ? 'bg-white/20 border-white/20 text-white' 
              : 'bg-white/5 border-white/5 text-slate-600'
          }`}>
             {Object.values(f.params)[0]}
          </div>
        </div>
      ))}
      
      {activeStage > 0 && (
        <div className="absolute -top-10 right-0 animate-pulse text-[10px] font-black text-blue-500 uppercase tracking-widest bg-blue-500/10 px-4 py-1.5 rounded-full border border-blue-500/20">
          EXECUTION_IN_PROGRESS
        </div>
      )}
    </div>
  );
};
