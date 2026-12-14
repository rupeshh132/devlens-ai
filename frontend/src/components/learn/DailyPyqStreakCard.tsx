import { useState, useEffect, useMemo } from 'react';
import { 
  Flame, Award, CheckCircle2, 
  Share2, Bookmark, AlertCircle, Calendar
} from 'lucide-react';
import { 
  getStreakData, recordDailyChallengeComplete, 
  saveLockerItem, isItemSaved, subscribeToStreakUpdates,
  getTodayDateString, hasAuthToken, reconcileStreakWithServer, type StreakState
} from '../../lib/lockerStorage';
import { getDailyQuestion, type DailyQuestionItem } from '../../lib/dailyQuestionService';
import { learnApi } from '../../lib/learn-api';
import { toast } from 'sonner';

interface DailyPyqStreakCardProps {
  targetClass?: string;
  onOpenCalendar?: () => void;
}

export function DailyPyqStreakCard({ targetClass = 'Class 11', onOpenCalendar }: DailyPyqStreakCardProps) {
  const [streakData, setStreakData] = useState<StreakState>(() => getStreakData());
  const [savedToLocker, setSavedToLocker] = useState<boolean>(false);
  const [shareCopied, setShareCopied] = useState<boolean>(false);

  // Dynamic question of the day for the student's class (server-authoritative when signed in)
  const fallbackQuestion: DailyQuestionItem = useMemo(() => {
    return getDailyQuestion(targetClass);
  }, [targetClass]);
  const isAuthed = hasAuthToken();
  const [serverQuestion, setServerQuestion] = useState<DailyQuestionItem | null>(null);
  const [serverLoading, setServerLoading] = useState<boolean>(isAuthed);
  const [serverError, setServerError] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [serverResult, setServerResult] = useState<{ correct: boolean; correctOption: string; explanation?: string } | null>(null);

  const fetchServerDailyQuestion = () => {
    if (!hasAuthToken()) {
      setServerLoading(false);
      return;
    }
    setServerLoading(true);
    setServerError(false);
    learnApi.get('/leaderboard/daily-challenge')
      .then((res) => {
        const d = res.data;
        if (!d) return;
        const parsedOpts = typeof d.optionsJson === 'string' ? JSON.parse(d.optionsJson) : (d.optionsJson || []);
        const opts = Array.isArray(parsedOpts)
          ? parsedOpts.map((t: string, i: number) => ({ id: String.fromCharCode(65 + i), text: String(t) }))
          : Object.entries(parsedOpts).map(([id, text]) => ({ id, text: String(text) }));
        setServerQuestion({
          ...fallbackQuestion,
          id: d.questionId,
          subject: d.subject || fallbackQuestion.subject,
          topic: d.topic || fallbackQuestion.topic,
          question: d.questionText || fallbackQuestion.question,
          options: opts.length > 0 ? opts : fallbackQuestion.options,
          correctOption: d.correctOption || '',
          correctOptionLabel: d.correctOption || '',
          explanation: d.explanation || '',
        });
        if (d.alreadyClaimed) {
          setSelectedOption(d.selectedOption || d.correctOption || 'A');
          setShowExplanation(true);
          setServerResult({
            correct: !!d.correct,
            correctOption: d.correctOption || '',
            explanation: d.explanation,
          });
        }
      })
      .catch(() => setServerError(true))
      .finally(() => setServerLoading(false));
  };

  useEffect(() => {
    fetchServerDailyQuestion();
  }, [targetClass]);

  const todayQuestion: DailyQuestionItem = isAuthed ? (serverQuestion || fallbackQuestion) : fallbackQuestion;

  const todayStr = useMemo(() => getTodayDateString(), []);
  const todayRecord = streakData.activityHistory?.[todayStr];
  const isAlreadySolvedToday = streakData.solvedToday || !!todayRecord;

  // If already solved today, show the user's selected option or fallback to correct option
  const [selectedOption, setSelectedOption] = useState<string | null>(() => {
    if (todayRecord?.selectedOption) return todayRecord.selectedOption;
    return isAlreadySolvedToday ? todayQuestion.correctOption : null;
  });
  const [pendingOption, setPendingOption] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState<boolean>(() => {
    return isAlreadySolvedToday;
  });

  // Keep streak in sync with global store events
  useEffect(() => {
    const unsubscribe = subscribeToStreakUpdates((latest) => {
      setStreakData(latest);
      const today = getTodayDateString();
      const rec = latest.activityHistory?.[today];
      if (rec && rec.questionId === todayQuestion.id) {
        setSelectedOption(rec.selectedOption || todayQuestion.correctOption);
        setShowExplanation(true);
      } else if (latest.solvedToday && latest.lastSolvedDate === today) {
        setSelectedOption(todayQuestion.correctOption);
        setShowExplanation(true);
      } else {
        setSelectedOption(null);
        setShowExplanation(false);
      }
    });
    return unsubscribe;
  }, [todayQuestion.id, todayQuestion.correctOption]);

  useEffect(() => {
    setSavedToLocker(isItemSaved(todayQuestion.title));
  }, [todayQuestion.title]);

  // Sync state when targetClass or question changes
  useEffect(() => {
    const today = getTodayDateString();
    const rec = streakData.activityHistory?.[today];
    if (rec && rec.questionId === todayQuestion.id) {
      setSelectedOption(rec.selectedOption || todayQuestion.correctOption);
      setShowExplanation(true);
    } else if (streakData.solvedToday && streakData.lastSolvedDate === today) {
      setSelectedOption(rec?.selectedOption || todayQuestion.correctOption);
      setShowExplanation(true);
    } else if (!streakData.solvedToday || streakData.lastSolvedDate !== today) {
      setSelectedOption(null);
      setShowExplanation(false);
    }
  }, [todayQuestion.id, todayQuestion.correctOption, streakData]);

  // Verify real DB status on mount so stale browser localStorage never fakes today's completion
  useEffect(() => {
    if (!hasAuthToken()) return;
    let cancelled = false;
    learnApi.get('/leaderboard/me').then((res) => {
      if (!cancelled && res?.data) {
        reconcileStreakWithServer(res.data);
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectOption = (optId: string) => {
    if (selectedOption !== null) return;
    setPendingOption(optId);
  };

  const handleConfirmSubmit = async () => {
    if (!pendingOption || selectedOption !== null || submitting) return;
    const optId = pendingOption;

    if (!hasAuthToken()) {
      setSelectedOption(optId);
      setPendingOption(null);
      setShowExplanation(true);

      const isCorrect = optId === todayQuestion.correctOption;
      const xp = isCorrect ? 50 : 25;

      const res = recordDailyChallengeComplete({
        questionId: todayQuestion.id,
        subject: todayQuestion.subject,
        questionTitle: todayQuestion.title,
        xpEarned: xp,
        selectedOption: optId
      });

      setStreakData(prev => ({
        ...prev,
        streak: res.newStreak,
        longestStreak: res.longestStreak,
        solvedToday: true
      }));
      return;
    }

    setSubmitting(true);
    try {
      const response = await learnApi.post('/leaderboard/daily-challenge', {
        selectedOption: optId
      });
      const data = response.data;
      setSelectedOption(optId);
      setPendingOption(null);
      setShowExplanation(true);
      if (data) {
        setServerResult({
          correct: !!data.correct,
          correctOption: data.correctOption || '',
          explanation: data.explanation,
        });
        const res = recordDailyChallengeComplete({
          questionId: todayQuestion.id,
          subject: todayQuestion.subject,
          questionTitle: todayQuestion.title,
          xpEarned: data.awardedXp || 0,
          selectedOption: optId
        });
        setStreakData(prev => ({
          ...prev,
          streak: res.newStreak,
          longestStreak: res.longestStreak,
          solvedToday: true
        }));
        if (typeof data.totalXp === 'number') {
          if (data.awardedXp > 0) {
            toast.success(`⚡ +${data.awardedXp} XP added to your Profile!`);
          }
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('preplens_xp_updated', {
              detail: {
                totalXp: data.totalXp,
                awardedXp: data.awardedXp,
                alreadyAwarded: data.alreadyAwarded
              }
            }));
          }
        }
      }
    } catch (err) {
      toast.error('Could not submit Daily PYQ. Please retry.');
      console.warn('Could not sync Daily PYQ XP to server:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveToLocker = () => {
    saveLockerItem({
      type: 'QUESTION',
      title: todayQuestion.title,
      subtitle: `${todayQuestion.subject} — ${todayQuestion.topic}`,
      content: `${todayQuestion.question}\n\n**Correct Answer:** ${todayQuestion.correctOptionLabel}\n\n**Official Explanation:**\n${todayQuestion.explanation}\n\n**CBSE Step Marks:**\n${todayQuestion.stepMarks}`,
      tags: ['Daily PYQ', todayQuestion.subject, todayQuestion.topic, targetClass],
      personalNote: `High-yield ${todayQuestion.subject} question. Trap to remember: ${todayQuestion.commonTrap}`
    });
    setSavedToLocker(true);
  };

  const handleShareStreak = () => {
    const text = `🔥 I just solved today's ${todayQuestion.subject} Question ("${todayQuestion.title}") and reached a ${streakData.streak}-Day Streak on PrepLens Learn! Can you solve today's question?`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    }
  };

  const triggerOpenCalendar = () => {
    if (onOpenCalendar) {
      onOpenCalendar();
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('preplens_open_streak_modal'));
    }
  };

  const earnedXpLabel = todayRecord?.xpEarned ? `+${todayRecord.xpEarned} XP` : '+50 XP';

  return (
    <section
      data-daily-pyq-card="true"
      className="rounded-2xl bg-white text-slate-900 border border-slate-200/90 shadow-xs overflow-hidden"
    >
      {/* Subtle PrepLens brand accent rule */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#16325C] via-[#4A7B9D] to-[#8DB4C9]" />

      <div className="p-5 sm:p-6">
        {/* Card Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-600">Daily Practice · {targetClass}</span>
                <span className="text-slate-300">•</span>
                <span
                  className={`font-semibold px-2 py-0.5 rounded-md border text-[11px] ${
                    todayRecord?.xpEarned === 50
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200/80'
                  }`}
                >
                  {earnedXpLabel}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mt-0.5">
                Question of the Day
              </h2>
            </div>
          </div>

          {/* Streak Counter Pill (Clickable -> Opens Streak Calendar Modal) */}
          <button
            onClick={triggerOpenCalendar}
            type="button"
            title="View full activity streak calendar"
            className="group inline-flex items-center gap-3 bg-slate-50 hover:bg-amber-50/60 active:scale-[0.98] px-3.5 py-2 rounded-xl border border-slate-200 hover:border-amber-300 transition-colors text-left cursor-pointer self-start sm:self-auto"
          >
            <Flame
              className={`w-5 h-5 shrink-0 ${
                streakData.solvedToday ? 'text-amber-500 fill-amber-500' : 'text-slate-400 group-hover:text-amber-500'
              }`}
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-slate-900 leading-none">
                  {streakData.streak} Day{streakData.streak !== 1 ? 's' : ''}
                </span>
                <Calendar className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-600 transition-colors" />
              </div>
              <div className="text-[11px] text-slate-500 font-medium leading-none mt-1">
                {streakData.solvedToday ? 'Streak saved today' : 'Solve today to start streak'}
              </div>
            </div>
          </button>
        </div>

        {/* Question Content */}
        <div className="pt-4 space-y-4">
          {/* Calm Editorial Metadata Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50/80 border border-slate-200/70 rounded-xl px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold text-slate-800">{todayQuestion.subject}</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-600 font-medium">{todayQuestion.topic}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 font-medium">
              <span>{todayQuestion.marks}</span>
              <span className="text-slate-300">·</span>
              <span>Resets midnight</span>
            </div>
          </div>

          {/* Question Text */}
          {serverLoading ? (
            <div className="h-16 rounded-xl bg-slate-100 animate-pulse" />
          ) : serverError && !serverQuestion ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
              <span className="text-xs text-amber-900 font-medium">Could not load today's server challenge.</span>
              <button type="button" onClick={fetchServerDailyQuestion} className="px-3 py-1.5 rounded-lg bg-[#16325C] text-white text-xs font-bold cursor-pointer">
                Retry
              </button>
            </div>
          ) : (
          <p className="text-[15px] sm:text-base font-semibold text-slate-900 leading-relaxed">
            {todayQuestion.question}
          </p>
          )}

          {/* MCQ Interactive Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
            {todayQuestion.options.map((opt) => {
              const effectiveCorrect = serverResult?.correctOption || todayQuestion.correctOption;
              const isSelected = selectedOption === opt.id;
              const isPending = selectedOption === null && pendingOption === opt.id;
              const isCorrect = !!effectiveCorrect && opt.id === effectiveCorrect;

              let btnClass =
                'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800';
              let letterClass = 'bg-slate-100 text-slate-600 border-slate-200';

              if (showExplanation || selectedOption !== null) {
                if (isCorrect) {
                  btnClass = 'bg-emerald-50/70 border-emerald-400 text-emerald-950 font-semibold';
                  letterClass = 'bg-emerald-600 text-white border-emerald-600';
                } else if (isSelected && !isCorrect) {
                  btnClass = 'bg-rose-50/70 border-rose-300 text-rose-900';
                  letterClass = 'bg-rose-600 text-white border-rose-600';
                } else {
                  btnClass = 'bg-slate-50/50 border-slate-200/80 text-slate-500';
                  letterClass = 'bg-slate-100 text-slate-400 border-slate-200/80';
                }
              } else if (isPending) {
                btnClass = 'bg-[#EAF1F6] border-[#16325C] text-[#16325C] font-semibold ring-1 ring-[#16325C]/20';
                letterClass = 'bg-[#16325C] text-white border-[#16325C]';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={selectedOption !== null}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`p-3.5 rounded-xl border text-left text-xs sm:text-sm transition-colors flex items-start gap-3 ${
                    selectedOption === null ? 'cursor-pointer' : 'cursor-default'
                  } ${btnClass}`}
                >
                  <span
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 ${letterClass}`}
                  >
                    {opt.id}
                  </span>
                  <span className="leading-snug pt-0.5">{opt.text}</span>
                </button>
              );
            })}
          </div>

          {selectedOption === null && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-slate-500">
                {pendingOption
                  ? `Option ${pendingOption} selected — click Submit Answer to lock in your Daily PYQ.`
                  : 'Select an option above, then submit to earn XP & save today’s streak.'}
              </p>
              <button
                type="button"
                disabled={!pendingOption}
                onClick={handleConfirmSubmit}
                className="px-4 py-2 rounded-xl bg-[#16325C] hover:bg-[#0F2445] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                Submit Answer (+50 XP)
              </button>
            </div>
          )}

          {/* Explanation & Marking Scheme Reveal */}
          {selectedOption !== null && (
            <div className="bg-slate-50/90 rounded-2xl p-4 sm:p-5 border border-slate-200/90 space-y-3.5 animate-in slide-in-from-top-2 duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                  {(serverResult ? serverResult.correct : selectedOption === todayQuestion.correctOption) ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      Correct answer (+50 XP earned, streak saved)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-amber-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      Good try (+25 XP, streak saved) · Correct option: {serverResult?.correctOption || todayQuestion.correctOptionLabel}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowExplanation((prev) => !prev)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 underline-offset-2 hover:underline cursor-pointer self-start sm:self-auto"
                >
                  {showExplanation ? 'Hide solution' : 'Show solution'}
                </button>
              </div>

              {showExplanation && (
                <>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {serverResult?.explanation || todayQuestion.explanation}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="bg-white border border-slate-200/90 rounded-xl p-3 text-xs text-slate-600 space-y-1">
                      <div className="font-semibold flex items-center gap-1.5 text-indigo-700">
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        <span>Marking Scheme</span>
                      </div>
                      <p className="leading-relaxed">{todayQuestion.stepMarks}</p>
                    </div>

                    <div className="bg-white border border-slate-200/90 rounded-xl p-3 text-xs text-slate-600 space-y-1">
                      <div className="font-semibold flex items-center gap-1.5 text-amber-700">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Common Mistake to Avoid</span>
                      </div>
                      <p className="leading-relaxed">{todayQuestion.commonTrap}</p>
                    </div>
                  </div>
                </>
              )}

              {/* Quick Actions after solving */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-200/80">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveToLocker}
                    disabled={savedToLocker}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      savedToLocker
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 cursor-pointer'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {savedToLocker ? 'Saved in Locker' : 'Save to Locker'}
                  </button>

                  <button
                    type="button"
                    onClick={triggerOpenCalendar}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5 text-amber-600" />
                    Streak Calendar
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleShareStreak}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  {shareCopied ? 'Copied to clipboard' : `Share ${streakData.streak}-Day Streak`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
