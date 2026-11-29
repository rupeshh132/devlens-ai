import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Textarea } from '../../../components/ui/textarea';
import { generateInterview, evaluateInterview } from '../api/interviewApi';
import type { InterviewSession, InterviewSessionData, InterviewQuestion, InterviewEvaluationResponse } from '../types';
import { Loader2, Mic, Eye, EyeOff, MessageSquare, CheckCircle, BrainCircuit, Info } from 'lucide-react';
import { getApiErrorMessage } from '../../../utils/apiError';
import { toast } from 'sonner';

import { useQueryClient } from '@tanstack/react-query';

const PRESET_INTERVIEW_ROLES = [
  'Software Engineer',
  'Frontend React Engineer',
  'Backend Java Engineer',
  'Full Stack Developer',
  'DevOps Engineer',
];

interface InterviewSimulatorProps {
  initialSession: InterviewSession | null;
  onSessionGenerated: (session: InterviewSession) => void;
}

export const InterviewSimulator: React.FC<InterviewSimulatorProps> = ({ initialSession, onSessionGenerated }) => {
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role')?.trim() || '';
  const [isGenerating, setIsGenerating] = useState(false);
  const [targetRole, setTargetRole] = useState(roleParam || initialSession?.targetRole || 'Software Engineer');
  const [error, setError] = useState<string | null>(null);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState<InterviewEvaluationResponse | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (roleParam) {
      setTargetRole(roleParam);
    } else if (initialSession?.targetRole) {
      setTargetRole(initialSession.targetRole);
    }
  }, [roleParam, initialSession?.targetRole]);

  useEffect(() => {
    setCurrentQuestionIndex(0);
    setShowAnswer(false);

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
  }, [initialSession?.id, initialSession?.evaluationData]);

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanRole = targetRole.trim();
    if (!cleanRole) return;
    try {
      setIsGenerating(true);
      setError(null);
      const data = await generateInterview({ targetRole: cleanRole });
      onSessionGenerated(data);
      setCurrentQuestionIndex(0);
      setShowAnswer(false);
      setUserAnswers({});
      setEvaluationResult(null);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Failed to generate interview questions. Please try again.'));
    } finally {
      setIsGenerating(false);
    }
  };

  const hasAnyAnswer = Object.values(userAnswers).some((val) => typeof val === 'string' && val.trim().length > 0);

  const handleEvaluate = async (sessionData: InterviewSessionData) => {
    if (!hasAnyAnswer) {
      toast.error('Please type at least one answer before submitting.');
      return;
    }
    try {
      setIsEvaluating(true);
      setError(null);
      const payload = {
        sessionId: initialSession?.id,
        answers: sessionData.questions.map((q, index) => ({
          question: q.question,
          expectedAnswer: q.expectedAnswer,
          userAnswer: userAnswers[index] || '',
        })),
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
          const diff = q.difficulty === 'Easy' || q.difficulty === 'Medium' || q.difficulty === 'Hard'
            ? q.difficulty
            : 'Medium';
          return {
            question: String(q.question).trim(),
            expectedAnswer: typeof q.expectedAnswer === 'string' && q.expectedAnswer.trim()
              ? q.expectedAnswer
              : 'Explain the core concepts, trade-offs, and provide a practical example.',
            difficulty: diff,
          };
        });
      return {
        questions,
        isTemplateFallback: Boolean(parsed?.isTemplateFallback),
      };
    } catch {
      return null;
    }
  };

  const data = parseSession(initialSession);
  const safeQuestionIndex = data && data.questions.length > 0
    ? Math.min(currentQuestionIndex, data.questions.length - 1)
    : 0;
  const activeQuestion = data?.questions[safeQuestionIndex];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mic className="h-5 w-5 text-primary" />
            AI Interview Simulator
          </CardTitle>
          <CardDescription>
            Practice technical interviews tailored to your target role, resume, connected repos, and skill gaps.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-3">
            <Input
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Backend Developer"
              className="flex-1"
            />
            <Button type="submit" disabled={isGenerating || !targetRole.trim()} className="w-full sm:w-auto shrink-0">
              {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              {initialSession ? 'Regenerate Questions' : 'Start Mock Interview'}
            </Button>
          </form>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground mr-1">Quick roles:</span>
            {PRESET_INTERVIEW_ROLES.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTargetRole(preset)}
                className="text-xs px-2.5 py-1 rounded-full bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>
          {error && <p className="text-destructive mt-2 text-sm">{error}</p>}
        </CardContent>
      </Card>

      {data && data.isTemplateFallback && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          <Info className="h-4 w-4 mt-0.5 shrink-0" />
          <span>
            AI question generation was temporarily unavailable, so a curated starter interview set for{' '}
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
                  <h4 className="font-medium flex-1">Q{idx + 1}: {item.question}</h4>
                  <span className="font-bold text-primary whitespace-nowrap">Score: {item.score}/100</span>
                </div>
                <div className="text-sm space-y-2 mt-4">
                  <p><span className="font-semibold text-muted-foreground">Your Answer:</span> {userAnswers[idx] || 'No answer provided'}</p>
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
      ) : data && data.questions.length > 0 && activeQuestion && (
        <Card className="border-primary/20 shadow-lg relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-secondary">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${((safeQuestionIndex + 1) / data.questions.length) * 100}%` }}
            />
          </div>
          <CardHeader>
            <div className="flex flex-wrap justify-between items-center gap-3 text-sm text-muted-foreground mb-2 mt-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span>Question {safeQuestionIndex + 1} of {data.questions.length}</span>
                <div className="flex items-center gap-1 ml-1">
                  {data.questions.map((_, qIdx) => {
                    const answered = Boolean(userAnswers[qIdx]?.trim());
                    const active = qIdx === safeQuestionIndex;
                    return (
                      <button
                        key={qIdx}
                        type="button"
                        onClick={() => {
                          setCurrentQuestionIndex(qIdx);
                          setShowAnswer(false);
                        }}
                        className={`h-6 w-6 rounded-full text-xs font-medium transition-colors border ${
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
              <span className={`px-3 py-1 rounded-full text-xs font-semibold border
                ${activeQuestion.difficulty === 'Easy' ? 'bg-green-500/10 text-green-600 border-green-500/20' : ''}
                ${activeQuestion.difficulty === 'Medium' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' : ''}
                ${activeQuestion.difficulty === 'Hard' ? 'bg-red-500/10 text-red-600 border-red-500/20' : ''}
              `}>
                {activeQuestion.difficulty}
              </span>
            </div>
            <CardTitle className="text-2xl mt-4 leading-relaxed flex gap-3">
              <MessageSquare className="h-6 w-6 mt-1 text-primary shrink-0" />
              {activeQuestion.question}
            </CardTitle>
          </CardHeader>
          <CardContent className="mt-6 min-h-[200px]">
            {showAnswer ? (
              <div className="p-8 bg-card rounded-2xl border border-border animate-in fade-in zoom-in-95 duration-200 mb-6">
                <h4 className="font-bold tracking-tight text-foreground mb-4 flex items-center gap-2">
                  <div className="w-2.5 h-2.5 bg-primary mt-0.5" /> Expected Answer Strategy:
                </h4>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {activeQuestion.expectedAnswer}
                </p>
              </div>
            ) : null}
            <div className="flex flex-col h-full space-y-4 py-4">
              <Textarea
                value={userAnswers[safeQuestionIndex] || ''}
                onChange={(e) => setUserAnswers({ ...userAnswers, [safeQuestionIndex]: e.target.value })}
                placeholder="Type your answer here..."
                className="min-h-[150px] resize-y"
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col sm:flex-row gap-4 justify-between border-t border-border/50 pt-6 bg-card/50">
            <Button
              variant="outline"
              onClick={() => {
                setCurrentQuestionIndex(Math.max(0, safeQuestionIndex - 1));
                setShowAnswer(false);
              }}
              disabled={safeQuestionIndex === 0}
              className="w-full sm:w-auto order-2 sm:order-1"
            >
              Previous
            </Button>

            <Button
              variant={showAnswer ? 'secondary' : undefined}
              onClick={() => setShowAnswer(!showAnswer)}
              className="min-w-[140px] w-full sm:w-auto order-1 sm:order-2"
            >
              {showAnswer ? (
                <><EyeOff className="h-4 w-4 mr-2" /> Hide Answer</>
              ) : (
                <><Eye className="h-4 w-4 mr-2" /> Reveal Answer</>
              )}
            </Button>

            {safeQuestionIndex === data.questions.length - 1 ? (
              <Button
                onClick={() => handleEvaluate(data)}
                disabled={isEvaluating || !hasAnyAnswer}
                className="w-full sm:w-auto order-3"
                title={!hasAnyAnswer ? 'Answer at least one question to submit' : undefined}
              >
                {isEvaluating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                Submit Interview
              </Button>
            ) : (
              <Button
                onClick={() => {
                  setCurrentQuestionIndex(Math.min(data.questions.length - 1, safeQuestionIndex + 1));
                  setShowAnswer(false);
                }}
                className="w-full sm:w-auto order-3"
              >
                Next
              </Button>
            )}
          </CardFooter>
        </Card>
      )}
    </div>
  );
};

