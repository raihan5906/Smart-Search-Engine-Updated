
import React from 'react';
import { SearchResult } from '../types';

export const HeapVisualizer: React.FC<{ results: SearchResult[] }> = ({ results }) => {
  return (
    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/20 space-y-6 overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-slate-50 pb-5">
        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] whitespace-nowrap">
          Logic Heap Analysis
        </h3>
        <div className="flex items-center gap-2 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-100 w-fit">
          <div className="w-1 h-1 bg-blue-600 rounded-full animate-pulse"></div>
          <span className="text-[8px] text-blue-600 font-black tracking-widest uppercase">
            Node Weights
          </span>
        </div>
      </div>
      
      <div className="space-y-8">
        {results.length > 0 ? (
          results.slice(0, 5).map((res, i) => (
            <div key={res.id} className="space-y-2.5 group">
              <div className="flex justify-between items-end gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[8px] font-black text-slate-300 font-mono">{i + 1}</span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase truncate block">
                      {res.domain}
                    </span>
                  </div>
                  <h4 className="text-[13px] font-black text-slate-900 group-hover:text-blue-600 transition-colors truncate tracking-tight">
                    {res.title}
                  </h4>
                </div>
                <div className="text-right shrink-0">
                  <div className="flex items-baseline justify-end">
                    <span className="text-[18px] text-slate-950 font-black font-mono leading-none tracking-tighter">{res.score}</span>
                    <span className="text-[8px] text-slate-400 font-black uppercase tracking-widest ml-1">.</span>
                  </div>
                </div>
              </div>
              
              <div className="relative h-1.5 bg-slate-50 rounded-full overflow-hidden border border-slate-50 shadow-inner">
                <div 
                  className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full transition-all duration-1000 ease-out relative" 
                  style={{ width: `${res.score}%` }} 
                >
                  <div className="absolute top-0 right-0 bottom-0 w-8 bg-white/20 skew-x-[-20deg] animate-shine"></div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="py-12 flex flex-col items-center justify-center text-[9px] text-slate-300 font-black uppercase tracking-[0.4em] bg-slate-50/50 rounded-[2rem] border-2 border-dashed border-slate-100">
            Node_Buffer_Empty
          </div>
        )}
      </div>

      <style>{`
        @keyframes shine {
          0% { transform: translateX(-300%) skewX(-20deg); }
          100% { transform: translateX(400%) skewX(-20deg); }
        }
        .animate-shine {
          animation: shine 5s infinite linear;
        }
      `}</style>
    </div>
  );
};
