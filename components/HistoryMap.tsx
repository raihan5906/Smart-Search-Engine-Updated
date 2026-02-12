
import React from 'react';

interface HistoryMapProps {
  history: string[];
}

export const HistoryMap: React.FC<HistoryMapProps> = ({ history }) => {
  if (history.length === 0) return null;

  return (
    <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Semantic Search Path</h3>
      <div className="flex flex-wrap items-center gap-2">
        {history.slice(0, 10).reverse().map((item, idx) => (
          <React.Fragment key={idx}>
            <div className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-sm font-medium border border-indigo-100 animate-float" style={{ animationDelay: `${idx * 0.2}s` }}>
              {item}
            </div>
            {idx < history.slice(0, 10).length - 1 && (
              <svg className="w-4 h-4 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
