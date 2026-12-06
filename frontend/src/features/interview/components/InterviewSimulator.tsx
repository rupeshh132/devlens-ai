import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Textarea } from '../../../components/ui/textarea';
import { generateInterview, evaluateInterview } from '../api/interviewApi';
import type { InterviewSession, InterviewSessionData, InterviewQuestion, InterviewEvaluationResponse } from '../types';
import { Loader2, Mic, Eye, EyeOff, MessageSquare, CheckCircle, BrainCircuit, Info, Layers, Code2, Lightbulb, RotateCcw } from 'lucide-react';
import { getApiErrorMessage } from '../../../utils/apiError';
import { toast } from 'sonner';

import { useQueryClient } from '@tanstack/react-query';

type SimulatorMode = 'ROLE' | 'DSA';
type CodeLang = 'java' | 'python' | 'js';

const PRESET_INTERVIEW_ROLES = [
  'Software Engineer',
  'Frontend React Engineer',
  'Backend Java Engineer',
  'Full Stack Developer',
  'DevOps Engineer',
  'Golang & Distributed Systems',
  'AI / LLM Engineer',
  'Data Analyst & SQL',
  'QA Automation & SDET',
  'Cybersecurity Engineer',
];

const ROLE_QUESTION_COUNTS = [10, 15, 25, 50] as const;
const DSA_QUESTION_COUNTS = [10, 25, 50, 60] as const;

const ROUND_OPTIONS = [
  'All Rounds',
  'Core Internals',
  'DSA & Logic',
  'System Design',
  'Debugging & Production',
  'Architecture & Behavioral',
] as const;

const DSA_PATTERNS = [
  'All Patterns',
  'Arrays & Hashing',
  'Two Pointers & Sliding Window',
  'Stack & Queue',
  'Binary Search',
  'Linked List',
  'Trees & Trie',
  'Heap / Priority Queue',
  'Graphs & Topo Sort',
  'Dynamic Programming',
  'Backtracking & Greedy',
] as const;

const DSA_DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'] as const;

const PRACTICE_SETS: Array<{ label: string; value: number | null }> = [
  { label: 'Fresh Mix', value: null },
  { label: 'Test Set 1', value: 1 },
  { label: 'Test Set 2', value: 2 },
  { label: 'Test Set 3', value: 3 },
  { label: 'Test Set 4', value: 4 },
];

const getStarterCodeForLang = (q: InterviewQuestion | undefined, lang: CodeLang): string => {
  if (!q) return '';
  if (lang === 'python') return q.starterPython || '';
  if (lang === 'js') return q.starterJs || '';
  return q.starterJava || '';
};

const isUnmodifiedStarter = (q: InterviewQuestion | undefined, val: string | undefined): boolean => {
  if (!q || !val) return false;
  const trimmed = val.trim();
  if (!trimmed) return true;
  return (
    trimmed === (q.starterJava || '').trim() ||
    trimmed === (q.starterPython || '').trim() ||
    trimmed === (q.starterJs || '').trim()
  );
};

interface InterviewSimulatorProps {
  initialSession: InterviewSession | null;
  onSessionGenerated: (session: InterviewSession) => void;
}

export const InterviewSimulator: React.FC<InterviewSimulatorProps> = ({ initialSession, onSessionGenerated }) => {
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role')?.trim() || '';
  const [mode, setMode] = useState<SimulatorMode>('ROLE');
  const [isGenerating, setIsGenerating] = useState(false);
  const [targetRole, setTargetRole] = useState(roleParam || initialSession?.targetRole || 'Software Engineer');
  const [questionCount, setQuestionCount] = useState<number>(15);
  const [roundFocus, setRoundFocus] = useState<string>('All Rounds');
  const [dsaPattern, setDsaPattern] = useState<string>('All Patterns');
  const [dsaDifficulty, setDsaDifficulty] = useState<string>('All');
  const [practiceSet, setPracticeSet] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [codeLang, setCodeLang] = useState<CodeLang>('java');

  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState<InterviewEvaluationResponse | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (roleParam) {
      setTargetRole(roleParam);
    } else if (initialSession?.targetRole && !initialSession.targetRole.startsWith('DSA')) {
      setTargetRole(initialSession.targetRole);
    }
  }, [roleParam, initialSession?.targetRole]);

  useEffect(() => {
    setCurrentQuestionIndex(0);
    setShowAnswer(false);
    setShowHint(false);

    if (initialSession?.sessionData) {
      try {
        const parsedMeta = JSON.parse(initialSession.sessionData);
        if (parsedMeta?.mode === 'DSA' || parsedMeta?.source === 'dsa_series') {
          setMode('DSA');
        }
      } catch {
        // ignore metadata parse issues
      }
    }

    if (initialSession?.evaluationData) {
      try {
        const saved = JSON.parse(initialSession.evaluationData);
        if (saved && typeof saved.overallScore === 'number' && Array.isArray(saved.feedback)) {
          setEvaluationResult({
            overallScore: saved.overallScore,
            isFallbackEvaluation: Boolean(saved.isFallbackEvaluation),
            feedback: saved.feedback,
          });
        } else {
          setEvaluationResult(null);
        }
        if (saved && saved.userAnswers && typeof saved.userAnswers === 'object') {
          setUserAnswers(saved.userAnswers);
        } else {
          setUserAnswers({});
        }
      } catch {
        setEvaluationResult(null);
        setUserAnswers({});
      }
    } else {
      setEvaluationResult(null);
      setUserAnswers({});
    }
  }, [initialSession?.id, initialSession?.evaluationData, initialSession?.sessionData]);

  const handleModeChange = (nextMode: SimulatorMode) => {
    setMode(nextMode);
    if (nextMode === 'DSA' && questionCount < 25) {
      setQuestionCount(50);
    } else if (nextMode === 'ROLE' && questionCount > 50) {
      setQuestionCount(50);
    }
  };

  const handleGenerate = async (e?: React.FormEvent, overrides?: {
    mode?: SimulatorMode;
    role?: string;
    count?: number;
    round?: string;
    difficulty?: string;
    setNo?: number | null;
  }) => {
    if (e) e.preventDefault();
    const effectiveMode = overrides?.mode ?? mode;
    const cleanRole =
      effectiveMode === 'DSA'
        ? dsaPattern === 'All Patterns'
          ? 'DSA Coding Test Series'
          : `DSA: ${dsaPattern}`
        : (overrides?.role ?? targetRole).trim();
    if (effectiveMode === 'ROLE' && !cleanRole) return;
    try {
      setIsGenerating(true);
      setError(null);
      const data = await generateInterview({
        mode: effectiveMode,
        targetRole: cleanRole,
        questionCount: overrides?.count ?? questionCount,
        roundFocus: effectiveMode === 'DSA' ? (overrides?.round ?? dsaPattern) : (overrides?.round ?? roundFocus),
        difficultyFilter: effectiveMode === 'DSA' ? (overrides?.difficulty ?? dsaDifficulty) : undefined,
        practiceSet: overrides && 'setNo' in overrides ? overrides.setNo : practiceSet,
      });
      onSessionGenerated(data);
      setCurrentQuestionIndex(0);
      setShowAnswer(false);
      setShowHint(false);
      setUserAnswers({});
      setEvaluationResult(null);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Failed to generate interview questions. Please try again.'));
    } finally {
      setIsGenerating(false);
    }
  };

  const parseSession = (session: InterviewSession | null): InterviewSessionData | null => {
    if (!session || !session.sessionData) return null;
    try {
      const cleaned = session.sessionData
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      const parsed = JSON.parse(cleaned) as Partial<InterviewSessionData>;
      const rawQuestions: Partial<InterviewQuestion>[] = Array.isArray(parsed?.questions) ? parsed.questions : [];
      const questions: InterviewQuestion[] = rawQuestions
        .filter((q) => Boolean(q && typeof q.question === 'string' && q.question.trim()))
        .map((q) => {
          const diff =
            q.difficulty === 'Easy' || q.difficulty === 'Medium' || q.difficulty === 'Hard'
              ? q.difficulty
              : 'Medium';
          return {
            id: typeof q.id === 'string' && q.id.trim() ? q.id.trim() : undefined,
            title: typeof q.title === 'string' && q.title.trim() ? q.title.trim() : undefined,
            question: String(q.question).trim(),
            expectedAnswer:
              typeof q.expectedAnswer === 'string' && q.expectedAnswer.trim()
                ? q.expectedAnswer
                : 'Explain the core concepts, trade-offs, and provide a practical example.',
            difficulty: diff,
            round: typeof q.round === 'string' && q.round.trim() ? q.round.trim() : undefined,
            hint: typeof q.hint === 'string' && q.hint.trim() ? q.hint.trim() : undefined,
            starterJava: typeof q.starterJava === 'string' && q.starterJava.trim() ? q.starterJava : undefined,
            starterPython: typeof q.starterPython === 'string' && q.starterPython.trim() ? q.starterPython : undefined,
            starterJs: typeof q.starterJs === 'string' && q.starterJs.trim() ? q.starterJs : undefined,
          };
        });
      return {
        questions,
        isTemplateFallback: Boolean(parsed?.isTemplateFallback),
        source: typeof parsed?.source === 'string' ? parsed.source : undefined,
        mode: typeof parsed?.mode === 'string' ? parsed.mode : undefined,
        roundFocus: typeof parsed?.roundFocus === 'string' ? parsed.roundFocus : undefined,
        difficultyFilter: typeof parsed?.difficultyFilter === 'string' ? parsed.difficultyFilter : undefined,
        practiceSet: typeof parsed?.practiceSet === 'number' ? parsed.practiceSet : undefined,
      };
    } catch {
      return null;
    }
  };

  const data = parseSession(initialSession);
  const safeQuestionIndex =
    data && data.questions.length > 0 ? Math.min(currentQuestionIndex, data.questions.length - 1) : 0;
  const activeQuestion = data?.questions[safeQuestionIndex];
  const hasDsaStarter = Boolean(
    activeQuestion?.starterJava || activeQuestion?.starterPython || activeQuestion?.starterJs
  );

  const isQuestionAnswered = (idx: number): boolean => {
    const val = userAnswers[idx];
    if (typeof val !== 'string' || val.trim().length === 0) return false;
    const q = data?.questions[idx];
    return !isUnmodifiedStarter(q, val);
  };

  const answeredCount = data
    ? data.questions.reduce((acc, _q, idx) => acc + (isQuestionAnswered(idx) ? 1 : 0), 0)
    : Object.values(userAnswers).filter((val) => typeof val === 'string' && val.trim().length > 0).length;
  const hasAnyAnswer = answeredCount > 0;

  const handleEvaluate = async (sessionData: InterviewSessionData) => {
    if (!hasAnyAnswer) {
      toast.error('Please write at least one answer or solution before submitting.');
      return;
    }
    try {
      setIsEvaluating(true);
      setError(null);
      const payload = {
        sessionId: initialSession?.id,
        answers: sessionData.questions.map((q, index) => {
          const raw = userAnswers[index] || '';
          return {
            question: q.question,
            expectedAnswer: q.expectedAnswer,
            userAnswer: isUnmodifiedStarter(q, raw) ? '' : raw,
          };
        }),
      };
      const result = await evaluateInterview(payload);
      setEvaluationResult({
        overallScore: result.overallScore ?? 0,
        isFallbackEvaluation: Boolean(result.isFallbackEvaluation),
        feedback: Array.isArray(result.feedback) ? result.feedback : [],
      });
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Failed to evaluate interview.'));
    } finally {
      setIsEvaluating(false);
    }
  };

  const activeEditorValue =
    userAnswers[safeQuestionIndex] !== undefined
      ? userAnswers[safeQuestionIndex]
      : hasDsaStarter
        ? getStarterCodeForLang(activeQuestion, codeLang)
        : '';

  const activeCountOptions = mode === 'DSA' ? DSA_QUESTION_COUNTS : ROLE_QUESTION_COUNTS;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="px-5 pt-5 pb-3">
          <CardTitle className="flex items-center gap-2">
            {mode === 'DSA' ? (
              <Code2 className="h-5 w-5 text-primary" />
            ) : (
              <Mic className="h-5 w-5 text-primary" />
            )}
            Technical Interview &amp; Test Series Simulator
          </CardTitle>
          <CardDescription>
            {mode === 'DSA'
              ? 'Solve LeetCode-style DSA coding problems across core patterns with starter templates, hints, and complexity rubrics.'
              : 'Practice curated role-specific engineering questions (up to 50 Qs) + personalized resume/repo deep-dives.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-5 pb-5 space-y-3">
          {/* Mode Switcher */}
          <div className="flex flex-wrap items-center gap-2 pb-1">
            <button
              type="button"
              onClick={() => handleModeChange('ROLE')}
              className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                mode === 'ROLE'
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground border-border'
              }`}
            >
              <Mic className="h-3.5 w-3.5" /> Role Mock Interview
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('DSA')}
              className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                mode === 'DSA'
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground border-border'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" /> DSA Coding Test Series (64 Problems)
            </button>
          </div>

          {mode === 'ROLE' ? (
            <>
              <form onSubmit={(e) => handleGenerate(e)} className="flex flex-col sm:flex-row gap-3">
                <Input
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. Backend Java Engineer, Golang, Frontend React..."
                  className="flex-1"
                />
                <Button type="submit" disabled={isGenerating || !targetRole.trim()} className="w-full sm:w-auto shrink-0">
                  {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                  {initialSession ? 'Start / Regenerate Set' : 'Start Mock Interview'}
                </Button>
              </form>

              {/* Role Presets */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground mr-1">Target roles:</span>
                {PRESET_INTERVIEW_ROLES.map((preset) => {
                  const isSelected = targetRole.trim().toLowerCase() === preset.toLowerCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTargetRole(preset)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground border-border'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border/70 bg-secondary/30 px-4 py-3">
              <div className="text-sm">
                <span className="font-medium text-foreground">LeetCode-Style DSA Series:</span>{' '}
                <span className="text-muted-foreground">
                  {dsaPattern} &bull; {dsaDifficulty} Difficulty &bull; {questionCount} Coding Problems
                </span>
              </div>
              <Button
                type="button"
                disabled={isGenerating}
                onClick={() => handleGenerate(undefined, { mode: 'DSA' })}
                className="w-full sm:w-auto shrink-0"
              >
                {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                Start / Regenerate DSA Series
              </Button>
            </div>
          )}

          {/* Test-Series Controls: Test Set & Question Count */}
          <div className="pt-2 border-t border-border/60 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground mr-1 flex items-center gap-1">
                <Layers className="h-3.5 w-3.5" /> Test Series:
              </span>
              {PRACTICE_SETS.map((setOption) => {
                const active = practiceSet === setOption.value;
                return (
                  <button
                    key={setOption.label}
                    type="button"
                    onClick={() => setPracticeSet(setOption.value)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                      active
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground border-border'
                    }`}
                  >
                    {setOption.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground mr-1">Length:</span>
              {activeCountOptions.map((cnt) => {
                const active = questionCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                      active
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground border-border'
                    }`}
                  >
                    {cnt} Qs
                  </button>
                );
              })}
            </div>
          </div>

          {mode === 'ROLE' ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground mr-1">Round focus:</span>
              {ROUND_OPTIONS.map((round) => {
                const active = roundFocus === round;
                return (
                  <button
                    key={round}
                    type="button"
                    onClick={() => setRoundFocus(round)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                      active
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground border-border'
                    }`}
                  >
                    {round}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground mr-1">DSA Pattern:</span>
                {DSA_PATTERNS.map((pattern) => {
                  const active = dsaPattern === pattern;
                  return (
                    <button
                      key={pattern}
                      type="button"
                      onClick={() => setDsaPattern(pattern)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground border-border'
                      }`}
                    >
                      {pattern}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground mr-1">Difficulty:</span>
                {DSA_DIFFICULTIES.map((diff) => {
                  const active = dsaDifficulty === diff;
                  return (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setDsaDifficulty(diff)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground border-border'
                      }`}
                    >
                      {diff}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {error && <p className="text-destructive mt-2 text-sm">{error}</p>}
        </CardContent>
      </Card>

      {data && data.isTemplateFallback && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          <Info className="h-4 w-4 mt-0.5 shrink-0" />
          <span>
            AI generation was temporarily unavailable for this custom role, so a curated engineering question set for{' '}
            <strong>{initialSession?.targetRole || targetRole}</strong> is loaded below.
          </span>
        </div>
      )}

      {evaluationResult ? (
        <Card className="border-primary/20 shadow-lg">
          <CardHeader className="text-center pb-8 border-b">
            <div className="flex items-center justify-center mb-4">
              <CheckCircle className="h-14 w-14 text-primary" strokeWidth={1.5} />
            </div>
            <CardTitle className="text-3xl font-bold">Interview Completed</CardTitle>
            <CardDescription className="text-lg mt-2">
              Overall Score: <span className="font-bold text-primary">{evaluationResult.overallScore}/100</span>
            </CardDescription>
            {evaluationResult.isFallbackEvaluation && (
              <p className="text-xs text-amber-700 dark:text-amber-300 mt-2">
                Evaluated offline using keyword-overlap scoring because AI evaluation was temporarily unavailable.
              </p>
            )}
          </CardHeader>
          <CardContent className="pt-6 space-y-8">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-primary" /> Detailed Feedback
            </h3>
            {(Array.isArray(evaluationResult.feedback) ? evaluationResult.feedback : []).map((item, idx) => (
              <div key={idx} className="space-y-3 p-6 bg-secondary/30 rounded-lg border border-border/50">
                <div className="flex justify-between items-start gap-4">
                  <h4 className="font-medium flex-1">
                    Q{idx + 1}: {item.question}
                  </h4>
                  <span className="font-bold text-primary whitespace-nowrap">Score: {item.score}/100</span>
                </div>
                <div className="text-sm space-y-2 mt-4">
                  <p>
                    <span className="font-semibold text-muted-foreground">Your Answer:</span>{' '}
                    {userAnswers[idx] || 'No answer provided'}
                  </p>
                  <div className="p-4 bg-background rounded-md border mt-3">
                    <p className="font-semibold mb-1 flex items-center gap-2 text-primary">
                      {evaluationResult.isFallbackEvaluation ? 'Keyword-Overlap Feedback' : 'AI Feedback'}
                    </p>
                    <p className="text-muted-foreground">{item.feedback}</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
          <CardFooter className="justify-center border-t pt-6 pb-6">
            <Button onClick={() => setEvaluationResult(null)} variant="outline">
              Review Answers
            </Button>
          </CardFooter>
        </Card>
      ) : (
        data &&
        data.questions.length > 0 &&
        activeQuestion && (
          <Card className="border-primary/20 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-secondary">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${((safeQuestionIndex + 1) / data.questions.length) * 100}%` }}
              />
            </div>
            <CardHeader className="px-5 pt-5 pb-3">
              <div className="flex flex-wrap justify-between items-center gap-3 text-sm text-muted-foreground mb-1 mt-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span>
                    Question {safeQuestionIndex + 1} of {data.questions.length}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-secondary border border-border text-secondary-foreground">
                    {answeredCount}/{data.questions.length} answered
                  </span>
                  {data.practiceSet && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-secondary border border-border text-secondary-foreground">
                      Test Set {data.practiceSet}
                    </span>
                  )}
                  <div className="flex items-center flex-wrap gap-1 ml-1 max-h-24 overflow-y-auto py-0.5 pr-1">
                    {data.questions.map((_, qIdx) => {
                      const answered = isQuestionAnswered(qIdx);
                      const active = qIdx === safeQuestionIndex;
                      return (
                        <button
                          key={qIdx}
                          type="button"
                          onClick={() => {
                            setCurrentQuestionIndex(qIdx);
                            setShowAnswer(false);
                            setShowHint(false);
                          }}
                          className={`h-6 w-6 rounded-full text-xs font-medium transition-colors border cursor-pointer shrink-0 ${
                            active
                              ? 'bg-primary text-primary-foreground border-primary'
                              : answered
                                ? 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30'
                                : 'bg-secondary text-secondary-foreground border-border hover:bg-secondary/80'
                          }`}
                          title={`Jump to Question ${qIdx + 1}`}
                        >
                          {qIdx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {activeQuestion.round && (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground border border-border">
                      {activeQuestion.round}
                    </span>
                  )}
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold border
                      ${activeQuestion.difficulty === 'Easy' ? 'bg-green-500/10 text-green-600 border-green-500/20' : ''}
                      ${activeQuestion.difficulty === 'Medium' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' : ''}
                      ${activeQuestion.difficulty === 'Hard' ? 'bg-red-500/10 text-red-600 border-red-500/20' : ''}
                    `}
                  >
                    {activeQuestion.difficulty}
                  </span>
                </div>
              </div>

              {activeQuestion.title && (
                <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-primary">
                  <Code2 className="h-4 w-4 shrink-0" />
                  <span>
                    {activeQuestion.id ? `${activeQuestion.id}: ` : ''}
                    {activeQuestion.title}
                  </span>
                </div>
              )}

              <CardTitle className="text-xl sm:text-2xl mt-2 leading-relaxed flex gap-3">
                <MessageSquare className="h-6 w-6 mt-1 text-primary shrink-0" />
                <span>{activeQuestion.question}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-5 pt-2 min-h-[200px] space-y-3">
              {showHint && activeQuestion.hint ? (
                <div className="p-4 bg-secondary/40 rounded-xl border border-border text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground mr-1.5">Approach Hint:</span>
                  {activeQuestion.hint}
                </div>
              ) : null}

              {showAnswer ? (
                <div className="p-6 bg-card rounded-2xl border border-border animate-in fade-in zoom-in-95 duration-200 mb-2">
                  <h4 className="font-bold tracking-tight text-foreground mb-3 flex items-center gap-2">
                    <div className="w-2.5 h-2.5 bg-primary mt-0.5" />
                    {hasDsaStarter ? 'Optimal Solution & Complexity:' : 'Expected Answer Strategy:'}
                  </h4>
                  <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {activeQuestion.expectedAnswer}
                  </p>
                </div>
              ) : null}

              {hasDsaStarter && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-muted-foreground mr-1">Language:</span>
                    {(
                      [
                        { id: 'java', label: 'Java' },
                        { id: 'python', label: 'Python' },
                        { id: 'js', label: 'JavaScript' },
                      ] as const
                    ).map((langOpt) => (
                      <button
                        key={langOpt.id}
                        type="button"
                        onClick={() => {
                          const currentVal = userAnswers[safeQuestionIndex];
                          if (currentVal !== undefined && isUnmodifiedStarter(activeQuestion, currentVal)) {
                            const updated = { ...userAnswers };
                            delete updated[safeQuestionIndex];
                            setUserAnswers(updated);
                          }
                          setCodeLang(langOpt.id);
                        }}
                        className={`text-xs px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                          codeLang === langOpt.id
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground border-border'
                        }`}
                      >
                        {langOpt.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...userAnswers };
                      delete updated[safeQuestionIndex];
                      setUserAnswers(updated);
                    }}
                    className="text-xs px-2.5 py-1 rounded-full border border-border bg-secondary hover:bg-secondary/80 text-secondary-foreground flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset Starter
                  </button>
                </div>
              )}

              <div className="flex flex-col h-full space-y-4 py-1">
                <Textarea
                  value={activeEditorValue}
                  onChange={(e) => setUserAnswers({ ...userAnswers, [safeQuestionIndex]: e.target.value })}
                  placeholder={hasDsaStarter ? 'Write your DSA solution code + time/space complexity here...' : 'Type your answer here...'}
                  className={`resize-y ${hasDsaStarter ? 'min-h-[220px] font-mono text-sm' : 'min-h-[150px]'}`}
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col sm:flex-row gap-4 justify-between border-t border-border/50 pt-6 bg-card/50">
              <Button
                variant="outline"
                onClick={() => {
                  setCurrentQuestionIndex(Math.max(0, safeQuestionIndex - 1));
                  setShowAnswer(false);
                  setShowHint(false);
                }}
                disabled={safeQuestionIndex === 0}
                className="w-full sm:w-auto order-2 sm:order-1"
              >
                Previous
              </Button>

              <div className="flex flex-wrap items-center justify-center gap-2 order-1 sm:order-2 w-full sm:w-auto">
                {activeQuestion.hint && (
                  <Button
                    variant={showHint ? 'secondary' : 'outline'}
                    onClick={() => setShowHint(!showHint)}
                    className="w-full sm:w-auto"
                  >
                    <Lightbulb className="h-4 w-4 mr-2" />
                    {showHint ? 'Hide Hint' : 'Show Hint'}
                  </Button>
                )}

                <Button
                  variant={showAnswer ? 'secondary' : undefined}
                  onClick={() => setShowAnswer(!showAnswer)}
                  className="min-w-[140px] w-full sm:w-auto"
                >
                  {showAnswer ? (
                    <>
                      <EyeOff className="h-4 w-4 mr-2" /> Hide Solution
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4 mr-2" /> {hasDsaStarter ? 'Reveal Solution' : 'Reveal Answer'}
                    </>
                  )}
                </Button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto order-3">
                {safeQuestionIndex < data.questions.length - 1 ? (
                  <Button
                    onClick={() => {
                      setCurrentQuestionIndex(Math.min(data.questions.length - 1, safeQuestionIndex + 1));
                      setShowAnswer(false);
                      setShowHint(false);
                    }}
                    className="w-full sm:w-auto"
                  >
                    Next
                  </Button>
                ) : null}
                {(safeQuestionIndex === data.questions.length - 1 || hasAnyAnswer) && (
                  <Button
                    onClick={() => handleEvaluate(data)}
                    disabled={isEvaluating || !hasAnyAnswer}
                    variant={safeQuestionIndex === data.questions.length - 1 ? 'primary' : 'outline'}
                    className="w-full sm:w-auto"
                    title={!hasAnyAnswer ? 'Answer at least one question to submit' : undefined}
                  >
                    {isEvaluating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                    Submit Interview
                  </Button>
                )}
              </div>
            </CardFooter>
          </Card>
        )
      )}
    </div>
  );
};
