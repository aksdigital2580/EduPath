import React, { useState } from 'react';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Book, 
  Search, 
  Loader2, 
  ExternalLink, 
  ChevronRight,
  AlertCircle,
  Download
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface SyllabusViewerProps {
  initialExam?: 'CHSE' | 'OU' | 'CPET';
}

export const SyllabusViewer: React.FC<SyllabusViewerProps> = ({ initialExam }) => {
  const [selectedExam, setSelectedExam] = useState<'CHSE' | 'OU' | 'CPET' | null>(initialExam || null);
  const [subject, setSubject] = useState('');
  const [syllabusData, setSyllabusData] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sources, setSources] = useState<{ title: string; uri: string }[]>([]);

  const fetchSyllabus = async () => {
    if (!selectedExam || !subject.trim()) return;

    setIsLoading(true);
    setError(null);
    setSyllabusData(null);
    setSources([]);

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error('API key not found');

      const ai = new GoogleGenAI({ apiKey });
      
      const examSpecificContext = {
        'CHSE': 'Focus on the Council of Higher Secondary Education (CHSE) Odisha pattern, including theory (70/80/100 marks) and practical/project components.',
        'OU': 'Focus on the Choice Based Credit System (CBCS) pattern followed by Odisha State Universities, including Core, GE, AECC, and SEC paper structures.',
        'CPET': 'Focus on the Common PG Entrance Test (CPET) Odisha pattern, including MCQ distribution, subject-specific weightage, and entrance exam duration.'
      }[selectedExam];

      const prompt = `Provide the detailed syllabus and exam pattern for ${selectedExam} Odisha for the subject: ${subject}. 
      
      ${examSpecificContext}

      Please include:
      1. Detailed Unit-wise topics and chapters.
      2. Comprehensive Exam Pattern:
         - Question paper structure (MCQs, Short Answer, Long Answer).
         - Marks distribution per unit/section.
         - Duration of the exam.
         - Practical/Internal assessment details if applicable.
      3. Marking scheme and grading system.
      4. Recommended textbooks (specifically Bureau textbooks for CHSE or standard university references for OU/CPET).
      
      Format the output clearly using Markdown with professional headings.`;

      const response: GenerateContentResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          tools: [{ googleSearch: {} }],
          temperature: 0.2, // Lower temperature for more factual output
        },
      });

      setSyllabusData(response.text || "No syllabus data found.");
      
      // Extract grounding sources
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (chunks) {
        const extractedSources = chunks
          .filter(chunk => chunk.web)
          .map(chunk => ({
            title: chunk.web!.title || 'Source',
            uri: chunk.web!.uri
          }));
        setSources(extractedSources);
      }

    } catch (err: any) {
      console.error('Syllabus Fetch Error:', err);
      setError(err.message || "Failed to fetch syllabus. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const exams = [
    { id: 'CHSE', label: '+2 CHSE', description: 'Council of Higher Secondary Education' },
    { id: 'OU', label: '+3 University', description: 'Odisha State Universities (CBCS)' },
    { id: 'CPET', label: 'CPET Odisha', description: 'Common PG Entrance Test' },
  ] as const;

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold text-brand-primary">Syllabus Explorer</h2>
        <p className="text-slate-500 font-serif italic">Access the latest academic curriculum for Odisha</p>
      </div>

      {/* Exam Selection */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {exams.map((exam) => (
          <button
            key={exam.id}
            onClick={() => setSelectedExam(exam.id)}
            className={cn(
              "p-6 rounded-2xl border-2 transition-all text-left group",
              selectedExam === exam.id 
                ? "bg-brand-primary border-brand-primary text-white shadow-lg" 
                : "bg-white border-slate-100 hover:border-brand-primary/30 text-slate-800 shadow-sm"
            )}
          >
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-colors",
              selectedExam === exam.id ? "bg-white/20" : "bg-brand-primary/10 text-brand-primary"
            )}>
              <Book size={20} />
            </div>
            <h3 className="font-bold text-lg">{exam.label}</h3>
            <p className={cn(
              "text-xs mt-1",
              selectedExam === exam.id ? "text-white/70" : "text-slate-500"
            )}>
              {exam.description}
            </p>
          </button>
        ))}
      </div>

      {/* Search Input */}
      <AnimatePresence>
        {selectedExam && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 space-y-4"
          >
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={`Enter subject (e.g., Physics, Botany, Odia)...`}
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all"
                  onKeyDown={(e) => e.key === 'Enter' && fetchSyllabus()}
                />
              </div>
              <button
                onClick={fetchSyllabus}
                disabled={isLoading || !subject.trim()}
                className="px-8 py-4 bg-brand-primary text-white rounded-2xl font-bold shadow-lg hover:bg-brand-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
              >
                {isLoading ? <Loader2 className="animate-spin" size={20} /> : "View Syllabus"}
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-4 bg-red-50 text-red-600 rounded-xl text-sm border border-red-100">
                <AlertCircle size={18} />
                {error}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Syllabus Content */}
      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-20 space-y-4"
          >
            <div className="relative">
              <div className="w-16 h-16 border-4 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Book className="text-brand-primary animate-pulse" size={24} />
              </div>
            </div>
            <p className="text-slate-500 font-medium animate-pulse">Fetching latest syllabus from official sources...</p>
          </motion.div>
        ) : syllabusData ? (
          <motion.div
            key="content"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-6 opacity-5">
                <Book size={120} />
              </div>
              
              <div className="flex justify-between items-start mb-8">
                <div>
                  <div className="flex items-center gap-2 text-brand-primary font-bold text-sm uppercase tracking-widest mb-1">
                    <ChevronRight size={14} />
                    {selectedExam} Odisha
                  </div>
                  <h3 className="text-3xl font-bold text-slate-900">{subject} Syllabus</h3>
                </div>
                <button 
                  onClick={() => window.print()}
                  className="p-3 bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
                  title="Print Syllabus"
                >
                  <Download size={20} />
                </button>
              </div>

              <div className="markdown-body">
                <ReactMarkdown>{syllabusData}</ReactMarkdown>
              </div>

              {sources.length > 0 && (
                <div className="mt-12 pt-8 border-t border-slate-100">
                  <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <ExternalLink size={14} />
                    Official Sources & References
                  </h4>
                  <div className="flex flex-wrap gap-3">
                    {sources.map((source, idx) => (
                      <a
                        key={idx}
                        href={source.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-brand-primary/5 text-brand-primary rounded-lg text-xs font-semibold hover:bg-brand-primary/10 transition-colors flex items-center gap-2"
                      >
                        {source.title}
                        <ExternalLink size={12} />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
