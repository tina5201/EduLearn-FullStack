// =============================================================================
// AIChatbot.tsx – Floating AI assistant (Deloitte/enterprise style)
// Powered by Claude API — answers questions about courses, learning, platform
// =============================================================================
import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Loader2, Bot, User, Minimize2, Maximize2, Trash2 } from 'lucide-react';
import { cn } from '../utils/cn';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const WELCOME = `Hi! 👋 I'm **EduLearn Assistant** — your AI learning companion.

I can help you with:
• 📚 Course recommendations
• 💡 Concept explanations
• 🐛 Coding doubts & debugging
• 📝 Study tips & roadmaps
• 🔍 Finding the right course for your goals

What would you like to learn today?`;

const SUGGESTIONS = [
  'Suggest a roadmap for web development',
  'Explain React hooks with examples',
  'What is machine learning?',
  'How to start learning Python?',
];

// System prompt that focuses the AI on education
const SYSTEM_PROMPT = `You are EduLearn Assistant, a helpful AI tutor on EduLearn — an online learning platform. 
You help students with:
- Course recommendations based on their goals
- Explaining programming and tech concepts clearly  
- Debugging code and solving coding problems
- Study plans and learning roadmaps
- Questions about web development, data science, cloud computing, UI/UX design, and related tech topics

Be friendly, encouraging, and concise. Use markdown formatting (bold, bullet points, code blocks) to make responses clear.
When explaining code, always use proper code blocks with language tags.
Keep responses focused and under 300 words unless the user asks for a detailed explanation.
Always end with a follow-up question or encouraging note to keep the conversation going.`;

export const AIChatbot: React.FC = () => {
  const [isOpen, setIsOpen]       = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages]   = useState<Message[]>([
    { id: '0', role: 'assistant', content: WELCOME, timestamp: new Date() }
  ]);
  const [input, setInput]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto scroll to bottom on new messages
  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isMinimized]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && !isMinimized) {
      setTimeout(() => inputRef.current?.focus(), 100);
      setHasUnread(false);
    }
  }, [isOpen, isMinimized]);

  const sendMessage = async (text: string) => {
    const content = text.trim();
    if (!content || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      // Build conversation history for the API (last 10 messages for context)
      const history = [...messages, userMsg]
        .filter(m => m.id !== '0') // skip welcome
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content }));

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: history.length > 0 ? history : [{ role: 'user', content }],
        }),
      });

      const data = await response.json();
      const reply = data?.content?.[0]?.text || 'Sorry, I could not get a response. Please try again.';

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: reply,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMsg]);

      // Show unread badge if chat is minimized/closed
      if (!isOpen || isMinimized) setHasUnread(true);

    } catch (err) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '⚠️ Connection error. Please check your internet and try again.',
        timestamp: new Date(),
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const clearChat = () => {
    setMessages([{ id: '0', role: 'assistant', content: WELCOME, timestamp: new Date() }]);
  };

  // Render markdown-like formatting (bold, code, bullet points)
  const renderContent = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, i) => {
      // Code block
      if (line.startsWith('```')) return null;

      // Inline code
      const parts = line.split(/(`[^`]+`)/g);
      const rendered = parts.map((part, j) => {
        if (part.startsWith('`') && part.endsWith('`')) {
          return <code key={j} className="bg-slate-100 text-indigo-700 px-1.5 py-0.5 rounded text-xs font-mono">{part.slice(1,-1)}</code>;
        }
        // Bold
        const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
        return boldParts.map((bp, k) =>
          bp.startsWith('**') && bp.endsWith('**')
            ? <strong key={k} className="font-semibold">{bp.slice(2,-2)}</strong>
            : <span key={k}>{bp}</span>
        );
      });

      return (
        <p key={i} className={cn('leading-relaxed', i > 0 && line === '' ? 'mt-2' : '')}>
          {rendered}
        </p>
      );
    }).filter(Boolean);
  };

  return (
    <>
      {/* ── Floating Button ─────────────────────────────────────────────── */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 w-14 h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-lg hover:shadow-xl transition-all z-50 flex items-center justify-center group"
          title="EduLearn AI Assistant"
        >
          <MessageSquare className="w-6 h-6" />
          {hasUnread && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-white animate-pulse" />
          )}
          {/* Tooltip */}
          <span className="absolute right-16 bg-slate-900 text-white text-xs px-3 py-1.5 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            Ask EduLearn AI
          </span>
        </button>
      )}

      {/* ── Chat Window ─────────────────────────────────────────────────── */}
      {isOpen && (
        <div className={cn(
          'fixed right-6 z-50 flex flex-col bg-white rounded-2xl shadow-2xl border border-slate-200 transition-all duration-300',
          isMinimized
            ? 'bottom-6 w-72 h-14'
            : 'bottom-6 w-80 sm:w-96 h-[560px]'
        )}>
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 bg-indigo-600 rounded-t-2xl text-white shrink-0">
            <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm">EduLearn Assistant</p>
              {!isMinimized && (
                <p className="text-xs text-indigo-200 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-green-400 rounded-full inline-block" />
                  AI-powered · Always online
                </p>
              )}
            </div>
            <div className="flex items-center gap-1">
              {!isMinimized && (
                <button onClick={clearChat} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors" title="Clear chat">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button onClick={() => setIsMinimized(!isMinimized)} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors">
                {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>
              <button onClick={() => { setIsOpen(false); setIsMinimized(false); }} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 scroll-smooth">
                {messages.map(msg => (
                  <div key={msg.id} className={cn('flex gap-2.5', msg.role === 'user' ? 'flex-row-reverse' : 'flex-row')}>
                    {/* Avatar */}
                    <div className={cn(
                      'w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                      msg.role === 'assistant' ? 'bg-indigo-100' : 'bg-slate-200'
                    )}>
                      {msg.role === 'assistant'
                        ? <Bot className="w-4 h-4 text-indigo-600" />
                        : <User className="w-4 h-4 text-slate-600" />}
                    </div>
                    {/* Bubble */}
                    <div className={cn(
                      'max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm',
                      msg.role === 'assistant'
                        ? 'bg-slate-50 border border-slate-100 text-slate-800 rounded-tl-sm'
                        : 'bg-indigo-600 text-white rounded-tr-sm'
                    )}>
                      <div className="space-y-1">
                        {renderContent(msg.content)}
                      </div>
                      <p className={cn(
                        'text-[10px] mt-1.5',
                        msg.role === 'assistant' ? 'text-slate-400' : 'text-indigo-200'
                      )}>
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}

                {/* Loading animation */}
                {loading && (
                  <div className="flex gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-indigo-600" />
                    </div>
                    <div className="bg-slate-50 border border-slate-100 rounded-2xl rounded-tl-sm px-4 py-3">
                      <div className="flex gap-1 items-center h-4">
                        <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick suggestions (only show at start) */}
              {messages.length <= 1 && (
                <div className="px-4 pb-2">
                  <p className="text-xs text-slate-400 mb-2">Quick questions:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGGESTIONS.map(s => (
                      <button key={s} onClick={() => sendMessage(s)}
                        className="text-xs bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-1 rounded-full hover:bg-indigo-100 transition-colors text-left">
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Input */}
              <div className="px-3 pb-3 pt-2 border-t border-slate-100 shrink-0">
                <div className="flex gap-2 items-end">
                  <input
                    ref={inputRef}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask me anything..."
                    disabled={loading}
                    className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none bg-slate-50 disabled:opacity-60"
                  />
                  <button
                    onClick={() => sendMessage(input)}
                    disabled={loading || !input.trim()}
                    className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center hover:bg-indigo-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 text-center mt-1.5">
                  Powered by Claude AI · Press Enter to send
                </p>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};