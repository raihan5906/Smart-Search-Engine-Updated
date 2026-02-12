
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { ChatMessage } from '../types';

interface AiChatProps {
  initialQuery: string;
  initialContext?: string;
  onBack: () => void;
}

const refineMessageText = (text: string): string => {
  return text
    .replace(/^(Subject|Date|Reference Date|Classification|Research Briefing|Briefing Summary|Metadata|Topic|Title|Author|Classification Level)[\s:-].*$/gim, '')
    .replace(/^---$/gm, '')
    .replace(/\$\$/g, '')         // Remove double dollar signs
    .replace(/\$/g, '')          // Remove single dollar signs
    .replace(/\\\(|\\\)/g, '')   // Remove escaped parens
    .replace(/\\\[|\\\]/g, '')   // Remove escaped brackets
    .trim();
};

const FormattedMessagePart = ({ text, isUser }: { text: string; isUser: boolean }) => {
  if (isUser) return <div className="whitespace-pre-line text-[15px] font-medium leading-relaxed">{text}</div>;

  const refined = refineMessageText(text);
  const lines = refined.split('\n');

  return (
    <div className="space-y-4">
      {lines.map((line, idx) => {
        // Detect Headers (### Header)
        const headerMatch = line.match(/^(#+)\s+(.*)$/);
        if (headerMatch) {
          const level = headerMatch[1].length;
          const content = headerMatch[2].replace(/\*\*/g, ''); // Remove bold from headers
          return (
            <div key={idx} className={`font-black uppercase tracking-tight text-blue-600 mt-6 mb-2 ${level === 1 ? 'text-xl' : 'text-lg'}`}>
              {content}
            </div>
          );
        }

        // Detect List Items (* Item or - Item)
        const listMatch = line.match(/^[\*\-]\s+(.*)$/);
        if (listMatch) {
          const content = listMatch[1];
          // Handle bold within list items
          const formattedContent = content.split(/(\*\*.*?\*\*)/g).map((part, pIdx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={pIdx} className="font-black text-slate-950 uppercase text-[13px]">{part.slice(2, -2)}</strong>;
            }
            return part;
          });

          return (
            <div key={idx} className="flex gap-3 items-start ml-2">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2 shrink-0" />
              <div className="text-[15px] font-medium text-slate-700 leading-relaxed">
                {formattedContent}
              </div>
            </div>
          );
        }

        // Standard Text with Inline Bold
        const parts = line.split(/(\*\*.*?\*\*)/g);
        const hasContent = line.trim().length > 0;

        if (!hasContent) return <div key={idx} className="h-2" />;

        return (
          <p key={idx} className="text-[15px] font-medium text-slate-800 leading-relaxed">
            {parts.map((part, pIdx) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={pIdx} className="font-black text-slate-950 uppercase text-[13px]">{part.slice(2, -2)}</strong>;
              }
              return part;
            })}
          </p>
        );
      })}
    </div>
  );
};

export const AiChat: React.FC<AiChatProps> = ({ initialQuery, initialContext, onBack }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [attachedFile, setAttachedFile] = useState<{ data: string; mimeType: string; name: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize chat context
  useEffect(() => {
    const initialMessages: ChatMessage[] = [];
    if (initialContext) {
      initialMessages.push({
        role: 'model',
        parts: [{ text: `System Context Initialized for: "${initialQuery}"\n\nI have loaded the research briefing. How can I help you dive deeper into this topic?` }]
      });
    } else {
      initialMessages.push({
        role: 'model',
        parts: [{ text: `Connection established for: "${initialQuery}". Awaiting technical instructions.` }]
      });
    }
    setMessages(initialMessages);
  }, [initialQuery, initialContext]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = (event.target?.result as string).split(',')[1];
      setAttachedFile({
        data: base64,
        mimeType: file.type,
        name: file.name
      });
    };
    reader.readAsDataURL(file);
  };

  const sendMessage = async () => {
    if ((!input.trim() && !attachedFile) || isSending) return;

    const userMessage: ChatMessage = {
      role: 'user',
      parts: [
        ...(attachedFile ? [{ inlineData: { data: attachedFile.data, mimeType: attachedFile.mimeType } }] : []),
        ...(input.trim() ? [{ text: input }] : [])
      ]
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setAttachedFile(null);
    setIsSending(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const chat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          systemInstruction: `You are the SmartEngine Technical Specialist. 
          Respond in a professional, technical, and architectural tone. 
          Use clear technical formatting. When providing examples or lists, use standard markdown bullets.
          Maintain context of the research topic: ${initialQuery}.`
        },
        history: messages.map(m => ({
          role: m.role,
          parts: m.parts
        }))
      });

      const result = await chat.sendMessage({
        message: userMessage.parts
      });
      
      const responseText = result.text;
      if (responseText) {
        setMessages(prev => [...prev, { role: 'model', parts: [{ text: responseText }] }]);
      }
    } catch (error: any) {
      setMessages(prev => [...prev, { 
        role: 'model', 
        parts: [{ text: `PROTOCOL_ERROR: ${error.message || 'Buffer Fault'}` }] 
      }]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] max-w-5xl mx-auto w-full bg-white rounded-[3rem] border border-slate-100 shadow-2xl overflow-hidden animate-fade-in">
      {/* Chat Header */}
      <div className="p-6 bg-slate-950 text-white flex justify-between items-center border-b border-white/10">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <div>
            <h2 className="text-lg font-black tracking-tight uppercase">AI Chat</h2>
            <p className="text-[10px] font-mono text-blue-400 font-bold tracking-widest uppercase">Topic: {initialQuery.slice(0, 100).toUpperCase()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
           <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
           <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Session_Live</span>
        </div>
      </div>

      {/* Messages Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-8 bg-slate-50/30">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
            <div className={`max-w-[85%] ${msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-100 text-slate-900 shadow-xl shadow-slate-200/50'} p-8 rounded-[2.5rem] shadow-sm`}>
              {msg.parts.map((part, pIdx) => (
                <div key={pIdx}>
                  {part.inlineData && (
                    <div className="mb-4 rounded-2xl overflow-hidden border border-slate-100">
                      <img 
                        src={`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`} 
                        alt="Uploaded" 
                        className="max-h-72 w-auto object-cover"
                      />
                    </div>
                  )}
                  {part.text && (
                    <FormattedMessagePart text={part.text} isUser={msg.role === 'user'} />
                  )}
                </div>
              ))}
              <div className={`text-[9px] mt-6 font-black uppercase tracking-[0.2em] opacity-30 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                {msg.role === 'user' ? 'User Request' : 'AI Output'}
              </div>
            </div>
          </div>
        ))}
        {isSending && (
          <div className="flex justify-start animate-pulse">
            <div className="bg-white border border-slate-100 p-6 rounded-[2rem] flex items-center gap-3">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce"></div>
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:0.4s]"></div>
              </div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">THINKING...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-6 bg-white border-t border-slate-100">
        {attachedFile && (
          <div className="mb-4 flex items-center gap-3 bg-blue-50 p-3 rounded-2xl border border-blue-100 animate-fade-in">
             <div className="p-2 bg-blue-600 text-white rounded-lg">
               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
             </div>
             <div className="flex-1">
               <p className="text-[10px] font-black uppercase text-blue-600 tracking-wider">Payload_Attached</p>
               <p className="text-[12px] font-bold text-slate-700 truncate">{attachedFile.name}</p>
             </div>
             <button onClick={() => setAttachedFile(null)} className="text-blue-400 hover:text-blue-600">
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
             </button>
          </div>
        )}
        
        <div className="flex items-center gap-4">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
            accept="image/*,application/pdf"
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="p-4 bg-slate-50 hover:bg-slate-100 text-slate-400 rounded-full transition-all group"
          >
            <svg className="w-6 h-6 group-hover:text-blue-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
          </button>
          
          <div className="flex-1 relative">
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Ask follow-up instructions..."
              className="w-full bg-slate-50 border border-slate-200 rounded-full px-8 py-4 text-[16px] font-bold outline-none focus:ring-4 focus:ring-blue-50 transition-all"
            />
          </div>
          
          <button 
            onClick={sendMessage}
            disabled={isSending || (!input.trim() && !attachedFile)}
            className="bg-slate-950 hover:bg-blue-600 disabled:opacity-30 disabled:hover:bg-slate-950 text-white px-10 py-4 rounded-full font-black text-[11px] uppercase tracking-widest transition-all shadow-xl active:scale-95 flex items-center gap-2"
          >
            <span>ASK</span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
};
