import React from 'react';

export const WebResultSkeleton = () => (
  <div className="space-y-4 animate-pulse">
    <div className="flex items-center gap-3">
      <div className="h-2.5 w-10 bg-slate-200 rounded"></div>
      <div className="h-2.5 w-20 bg-slate-200 rounded"></div>
    </div>
    <div className="h-5 w-3/4 bg-slate-200 rounded-lg"></div>
    <div className="space-y-2">
      <div className="h-3 w-full bg-slate-100 rounded"></div>
      <div className="h-3 w-5/6 bg-slate-100 rounded"></div>
    </div>
  </div>
);

export const AiAnalysisSkeleton = () => (
  <div className="space-y-5 animate-pulse p-6 border rounded-3xl bg-slate-50/50">
    <div className="flex items-center gap-3 mb-6">
      <div className="w-1.5 h-1.5 bg-slate-200 rounded-full"></div>
      <div className="h-2.5 w-24 bg-slate-200 rounded"></div>
    </div>
    <div className="space-y-4">
      <div className="h-3 w-full bg-slate-100 rounded"></div>
      <div className="h-3 w-full bg-slate-100 rounded"></div>
      <div className="h-3 w-4/5 bg-slate-100 rounded"></div>
      <div className="h-24 w-full bg-white rounded-2xl border border-slate-100 mt-4"></div>
    </div>
  </div>
);
