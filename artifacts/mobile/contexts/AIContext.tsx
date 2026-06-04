import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { analyzeConversation, analyzeConflict, type AnalysisResult, type ConflictAdvice } from '@/services/aiAnalysis';
import { useAuth } from './AuthContext';
import { usePartner } from './PartnerContext';

interface AIContextType {
  analysisResult: AnalysisResult | null;
  conflictAdvice: ConflictAdvice | null;
  isAnalyzing: boolean;
  isAnalyzingConflict: boolean;
  runAnalysis: () => void;
  runConflictAnalysis: () => void;
  clearConflictAdvice: () => void;
  modelStatus: 'unavailable' | 'regex';
}

const AIContext = createContext<AIContextType | null>(null);

export function AIProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { messages } = usePartner();
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [conflictAdvice, setConflictAdvice] = useState<ConflictAdvice | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isAnalyzingConflict, setIsAnalyzingConflict] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-analyze with 2s debounce when messages change
  useEffect(() => {
    if (!user || messages.length === 0) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setIsAnalyzing(true);
      // Run synchronously (regex is fast)
      try {
        const result = analyzeConversation(messages, user.uid);
        setAnalysisResult(result);
      } catch (e) {
        console.warn('AI analysis error:', e);
      } finally {
        setIsAnalyzing(false);
      }
    }, 2000);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [messages, user]);

  const runAnalysis = useCallback(() => {
    if (!user || messages.length === 0) return;
    setIsAnalyzing(true);
    try {
      const result = analyzeConversation(messages, user.uid);
      setAnalysisResult(result);
    } catch (e) {
      console.warn('AI analysis error:', e);
    } finally {
      setIsAnalyzing(false);
    }
  }, [messages, user]);

  const runConflictAnalysis = useCallback(() => {
    if (!user || messages.length === 0) return;
    setIsAnalyzingConflict(true);
    try {
      const advice = analyzeConflict(messages, user.uid);
      setConflictAdvice(advice);
    } catch (e) {
      console.warn('Conflict analysis error:', e);
    } finally {
      setIsAnalyzingConflict(false);
    }
  }, [messages, user]);

  const clearConflictAdvice = useCallback(() => setConflictAdvice(null), []);

  return (
    <AIContext.Provider value={{
      analysisResult,
      conflictAdvice,
      isAnalyzing,
      isAnalyzingConflict,
      runAnalysis,
      runConflictAnalysis,
      clearConflictAdvice,
      modelStatus: 'regex',
    }}>
      {children}
    </AIContext.Provider>
  );
}

export function useAI(): AIContextType {
  const ctx = useContext(AIContext);
  if (!ctx) throw new Error('useAI must be used inside AIProvider');
  return ctx;
}
