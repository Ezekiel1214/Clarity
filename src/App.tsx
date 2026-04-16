import { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, User, Bot, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { createChatSession } from './services/geminiService';
import { cn } from './lib/utils';

type Message = {
  id: string;
  role: 'user' | 'model';
  content: string;
};

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      content: "Hi, I'm Clarity. I'm here to help you make a decision. What are you trying to decide on today?",
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatSession, setChatSession] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function initChat() {
      try {
        const session = await createChatSession();
        setChatSession(session);
      } catch (error) {
        console.error("Failed to initialize chat session:", error);
      }
    }
    initChat();
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !chatSession || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const response = await chatSession.sendMessage({ message: userMessage });
      setMessages(prev => [...prev, { 
        id: (Date.now() + 1).toString(), 
        role: 'model', 
        content: response.text || "I'm sorry, I couldn't generate a response." 
      }]);
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages(prev => [...prev, { 
        id: (Date.now() + 1).toString(), 
        role: 'model', 
        content: "Sorry, I encountered an error while trying to think. Please try again." 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col font-sans text-white relative overflow-hidden">
      {/* Background Accent */}
      <div className="absolute w-[500px] h-[500px] bg-[radial-gradient(circle,rgba(242,125,38,0.15)_0%,transparent_70%)] top-[100px] right-[-100px] z-0 pointer-events-none" />

      {/* Header */}
      <header className="bg-transparent border-b border-white/10 sticky top-0 z-10 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 h-20 flex items-center gap-4">
          <div className="w-10 h-10 rounded-none bg-[#F27D26] flex items-center justify-center text-black">
            <Sparkles size={20} />
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-[0.65rem] text-[#F27D26] font-bold uppercase tracking-[0.2em] mb-0.5">Decision Assistant</p>
            <h1 className="font-black text-2xl leading-none tracking-[-0.05em] uppercase">Clarity.</h1>
          </div>
        </div>
      </header>

      {/* Chat Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 flex flex-col gap-6 overflow-y-auto relative z-10">
        <div className="flex-1 flex flex-col gap-8 py-4">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex gap-4 max-w-[85%]",
                  msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
                )}
              >
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-1",
                  msg.role === 'user' ? "bg-white/10 text-white" : "bg-[#F27D26]/20 text-[#F27D26]"
                )}>
                  {msg.role === 'user' ? <User size={18} /> : <Bot size={18} />}
                </div>
                <div className={cn(
                  "px-6 py-5 rounded-none",
                  msg.role === 'user' 
                    ? "bg-[#F27D26] text-black font-medium" 
                    : "bg-white/5 border border-white/10 text-white"
                )}>
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-wrap text-[0.95rem]">{msg.content}</p>
                  ) : (
                    <div className="prose prose-sm max-w-none prose-invert prose-p:leading-relaxed prose-pre:bg-white/5 prose-pre:border prose-pre:border-white/10 prose-strong:text-white prose-a:text-[#F27D26]">
                      <Markdown>{msg.content}</Markdown>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4 max-w-[85%]"
            >
              <div className="w-10 h-10 rounded-full bg-[#F27D26]/20 text-[#F27D26] flex items-center justify-center shrink-0 mt-1">
                <Bot size={18} />
              </div>
              <div className="px-6 py-5 rounded-none bg-white/5 border border-white/10 flex items-center gap-3 text-white/50">
                <Loader2 size={18} className="animate-spin text-[#F27D26]" />
                <span className="text-sm font-bold uppercase tracking-widest">Thinking...</span>
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Area */}
      <div className="bg-[#050505] border-t border-white/10 p-6 sticky bottom-0 z-10">
        <div className="max-w-4xl mx-auto">
          <form 
            onSubmit={handleSubmit}
            className="flex items-end gap-3 bg-transparent border border-white/20 rounded-none p-2 focus-within:border-[#F27D26] transition-colors"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="TYPE YOUR MESSAGE..."
              className="flex-1 max-h-32 min-h-[44px] bg-transparent border-0 focus:ring-0 focus:outline-none resize-none py-3 px-4 text-sm text-white placeholder:text-white/30 placeholder:tracking-widest font-medium"
              rows={1}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading || !chatSession}
              className="h-12 w-12 shrink-0 bg-[#F27D26] hover:bg-[#d96b1f] disabled:bg-white/5 disabled:text-white/20 disabled:cursor-not-allowed text-black rounded-none flex items-center justify-center transition-colors"
            >
              <Send size={20} className="ml-0.5" />
            </button>
          </form>
          <div className="text-center mt-4">
            <p className="text-[0.65rem] text-white/50 uppercase tracking-[0.2em] font-bold">
              Clarity helps you decide by asking the right questions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
