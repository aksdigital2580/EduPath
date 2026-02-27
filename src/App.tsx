import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  BookOpen, 
  GraduationCap, 
  Sparkles, 
  User, 
  Bot,
  ChevronRight,
  Info,
  History,
  Trash2,
  LayoutDashboard,
  MessageSquare,
  Search as SearchIcon
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { SyllabusViewer } from './components/SyllabusViewer';

// Helper for tailwind class merging
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Types
type UserPath = '+2' | '+3' | null;
type ActiveTab = 'chat' | 'syllabus';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const getSystemInstruction = (path: UserPath) => {
  const base = `You are EduPath, a specialized AI study assistant for students in Odisha, India.`;
  
  if (path === '+2') {
    return `${base} 
Your current focus is CHSE Odisha (+2) Students (Science, Commerce, and Arts).
Expertise:
- Detailed explanation of CHSE syllabus topics.
- Guidance on Council of Higher Secondary Education, Odisha exam patterns.
- Help with MIL (Odia), English, Physics, Chemistry, Math, Biology, Economics, etc.
- Guidance for entrance exams relevant to +2 students (NEET, JEE, OUAT).

Guidelines:
- Use CHSE-specific terminology.
- Mention 'Bureau' textbooks which are standard for CHSE.
- Provide answers aligned with the +2 marking scheme.`;
  }

  if (path === '+3') {
    return `${base}
Your current focus is Odisha University (+3) Students (Undergraduate).
Expertise:
- Odisha University CBCS (Choice Based Credit System) patterns.
- Core, Generic Elective (GE), AECC, and SEC subjects.
- Specific guidance for Utkal, Sambalpur, Berhampur, Ravenshaw, and other state universities.
- Intensive preparation help for CPET Odisha (Common PG Entrance Test).

Guidelines:
- Focus on semester-wise preparation.
- Provide guidance on seminar topics and project work.
- Help students understand the transition from UG to PG (CPET).`;
  }

  return base;
};

export default function App() {
  const [userPath, setUserPath] = useState<UserPath>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize chat when path is selected
  useEffect(() => {
    if (userPath) {
      const savedHistory = localStorage.getItem(`edupath_history_${userPath}`);
      if (savedHistory) {
        try {
          const parsed = JSON.parse(savedHistory);
          // Convert string timestamps back to Date objects
          const messagesWithDates = parsed.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
          }));
          setMessages(messagesWithDates);
        } catch (e) {
          console.error('Failed to parse history', e);
          setDefaultWelcome();
        }
      } else {
        setDefaultWelcome();
      }
    }
  }, [userPath]);

  const setDefaultWelcome = () => {
    setMessages([
      {
        id: '1',
        role: 'assistant',
        content: userPath === '+2' 
          ? "Namaskar! Welcome to the **+2 CHSE** section. I can help you with your Science, Arts, or Commerce subjects. What are we studying today?"
          : "Namaskar! Welcome to the **+3 University** section. I'm ready to help with your CBCS syllabus, Core subjects, or CPET preparation. How can I assist you?",
        timestamp: new Date(),
      },
    ]);
  };

  // Save history whenever messages change
  useEffect(() => {
    if (userPath && messages.length > 0) {
      localStorage.setItem(`edupath_history_${userPath}`, JSON.stringify(messages));
    }
  }, [messages, userPath]);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, activeTab]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('Gemini API key not found. Please set it in the Secrets panel.');
      }

      const ai = new GoogleGenAI({ apiKey });
      
      // Use gemini-2.5-flash-lite for fast responses as requested
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash-lite",
        contents: [
          { role: 'user', parts: [{ text: userMessage.content }] }
        ],
        config: {
          systemInstruction: getSystemInstruction(userPath),
          temperature: 0.7,
        },
      });

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.text || "I'm sorry, I couldn't generate a response. Please try again.",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error: any) {
      console.error('Chat Error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Error: ${error.message || 'Something went wrong. Please check your connection or API key.'}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    if (window.confirm('Are you sure you want to clear the conversation?')) {
      if (userPath) {
        localStorage.removeItem(`edupath_history_${userPath}`);
      }
      setUserPath(null);
      setMessages([]);
      setActiveTab('chat');
    }
  };

  const quickPrompts = userPath === '+2' 
    ? ["CHSE Physics Syllabus", "MIL Odia Important Topics", "How to score in Chemistry?", "Bureau Textbook List"]
    : ["CPET Exam Pattern", "CBCS Core Subject Notes", "Utkal University GE Syllabus", "PG Entrance Preparation"];

  if (!userPath) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl w-full space-y-8 text-center"
        >
          <div className="space-y-4">
            <div className="w-20 h-20 bg-brand-primary rounded-3xl flex items-center justify-center text-white shadow-2xl mx-auto mb-6">
              <GraduationCap size={48} />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-brand-primary">EduPath Odisha</h1>
            <p className="text-lg text-slate-600 font-serif italic">Your personalized academic companion</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mt-12">
            <button
              onClick={() => setUserPath('+2')}
              className="group relative p-8 bg-white rounded-3xl border-2 border-transparent hover:border-brand-primary shadow-xl transition-all text-left overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <BookOpen size={80} />
              </div>
              <div className="relative z-10">
                <div className="w-12 h-12 bg-brand-primary/10 text-brand-primary rounded-xl flex items-center justify-center mb-4">
                  <span className="text-xl font-bold">+2</span>
                </div>
                <h2 className="text-2xl font-bold text-slate-800 mb-2">CHSE Odisha</h2>
                <p className="text-slate-500 text-sm">Science, Arts, & Commerce streams. Focus on Council exams and MIL Odia.</p>
                <div className="mt-6 flex items-center text-brand-primary font-bold text-sm">
                  Get Started <ChevronRight size={16} className="ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </button>

            <button
              onClick={() => setUserPath('+3')}
              className="group relative p-8 bg-white rounded-3xl border-2 border-transparent hover:border-brand-secondary shadow-xl transition-all text-left overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <Sparkles size={80} />
              </div>
              <div className="relative z-10">
                <div className="w-12 h-12 bg-brand-secondary/10 text-brand-secondary rounded-xl flex items-center justify-center mb-4">
                  <span className="text-xl font-bold">+3</span>
                </div>
                <h2 className="text-2xl font-bold text-slate-800 mb-2">University</h2>
                <p className="text-slate-500 text-sm">CBCS Syllabus, Core Subjects, and CPET Odisha PG Entrance preparation.</p>
                <div className="mt-6 flex items-center text-brand-secondary font-bold text-sm">
                  Get Started <ChevronRight size={16} className="ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </button>
          </div>

          <p className="text-slate-400 text-xs uppercase tracking-widest pt-8">
            Empowering Odisha's Future Leaders
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen max-h-screen bg-brand-bg">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 bg-white border-b border-slate-200 shadow-sm z-10">
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg transition-colors",
            userPath === '+2' ? "bg-brand-primary" : "bg-brand-secondary"
          )}>
            <GraduationCap size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-brand-primary leading-tight">EduPath {userPath}</h1>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
              {userPath === '+2' ? 'CHSE Odisha Assistant' : 'University & CPET Assistant'}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            onClick={() => setActiveTab('chat')}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2",
              activeTab === 'chat' 
                ? "bg-white text-brand-primary shadow-sm" 
                : "text-slate-500 hover:text-slate-700"
            )}
          >
            <MessageSquare size={16} />
            Chat
          </button>
          <button
            onClick={() => setActiveTab('syllabus')}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2",
              activeTab === 'syllabus' 
                ? "bg-white text-brand-primary shadow-sm" 
                : "text-slate-500 hover:text-slate-700"
            )}
          >
            <BookOpen size={16} />
            Syllabus
          </button>
        </nav>

        <div className="flex items-center gap-2">
          <button 
            onClick={clearChat}
            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
            title="Switch Path / Clear"
          >
            <History size={20} />
          </button>
          <div className={cn(
            "hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold",
            userPath === '+2' ? "bg-brand-primary/10 text-brand-primary" : "bg-brand-secondary/10 text-brand-secondary"
          )}>
            <Sparkles size={14} />
            {userPath === '+2' ? 'CHSE Expert' : 'CBCS Expert'}
          </div>
        </div>
      </header>

      {/* Mobile Navigation */}
      <div className="md:hidden flex items-center justify-around bg-white border-b border-slate-100 p-2">
        <button
          onClick={() => setActiveTab('chat')}
          className={cn(
            "flex-1 py-2 flex flex-col items-center gap-1 text-[10px] font-bold uppercase tracking-widest transition-all",
            activeTab === 'chat' ? "text-brand-primary" : "text-slate-400"
          )}
        >
          <MessageSquare size={18} />
          Chat
        </button>
        <button
          onClick={() => setActiveTab('syllabus')}
          className={cn(
            "flex-1 py-2 flex flex-col items-center gap-1 text-[10px] font-bold uppercase tracking-widest transition-all",
            activeTab === 'syllabus' ? "text-brand-primary" : "text-slate-400"
          )}
        >
          <BookOpen size={18} />
          Syllabus
        </button>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {activeTab === 'chat' ? (
            <motion.div
              key="chat"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="p-4 md:p-6 space-y-6"
            >
              <div className="max-w-4xl mx-auto space-y-6">
                <AnimatePresence initial={false}>
                  {messages.map((msg) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "flex gap-3 md:gap-4",
                        msg.role === 'user' ? "flex-row-reverse" : "flex-row"
                      )}
                    >
                      <div className={cn(
                        "w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm",
                        msg.role === 'user' ? "bg-brand-secondary text-white" : "bg-brand-primary text-white"
                      )}>
                        {msg.role === 'user' ? <User size={18} /> : <Bot size={18} />}
                      </div>
                      <div className={cn(
                        "max-w-[85%] md:max-w-[75%] px-4 py-3 rounded-2xl shadow-sm",
                        msg.role === 'user' 
                          ? "bg-brand-primary text-white rounded-tr-none" 
                          : "bg-white text-slate-800 rounded-tl-none border border-slate-100"
                      )}>
                        <div className={cn(
                          "markdown-body",
                          msg.role === 'user' ? "text-white" : ""
                        )}>
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                        <div className={cn(
                          "text-[10px] mt-2 opacity-50",
                          msg.role === 'user' ? "text-right" : "text-left"
                        )}>
                          {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                
                {isLoading && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex gap-4 items-center"
                  >
                    <div className="w-10 h-10 rounded-full bg-brand-primary text-white flex items-center justify-center animate-pulse">
                      <Bot size={18} />
                    </div>
                    <div className="flex gap-1.5">
                      <span className="w-2 h-2 bg-brand-primary/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-brand-primary/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-brand-primary/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </motion.div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="syllabus"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <SyllabusViewer initialExam={userPath === '+2' ? 'CHSE' : 'OU'} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Input Area (Only for Chat) */}
      {activeTab === 'chat' && (
        <footer className="p-4 md:p-6 bg-white border-t border-slate-200">
          <div className="max-w-4xl mx-auto space-y-4">
            {/* Quick Prompts */}
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => {
                      setInput(prompt);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-full hover:bg-brand-primary hover:text-white hover:border-brand-primary transition-all flex items-center gap-1"
                  >
                    <BookOpen size={12} />
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSendMessage} className="relative group">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about CHSE, +3, or CPET Odisha..."
                className="w-full pl-4 pr-14 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-slate-800"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className={cn(
                  "absolute right-2 top-2 bottom-2 px-4 rounded-xl flex items-center justify-center transition-all",
                  input.trim() && !isLoading 
                    ? "bg-brand-primary text-white shadow-md hover:bg-brand-primary/90" 
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"
                )}
              >
                <Send size={20} />
              </button>
            </form>
            
            <div className="flex items-center justify-center gap-4 text-[10px] text-slate-400 font-medium uppercase tracking-widest">
              <div className="flex items-center gap-1">
                <Info size={10} />
                Syllabus Aligned
              </div>
              <div className="w-1 h-1 bg-slate-200 rounded-full" />
              <div className="flex items-center gap-1">
                <History size={10} />
                Odisha Focused
              </div>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

