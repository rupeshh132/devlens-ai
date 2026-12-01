import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Sparkles, Clock, Layers, Check, Loader2, Lock, Play, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { learnApi } from '../../lib/learn-api';

interface CustomOptionsResponse {
  examGoal: string;
  subjects: string[];
  subjectQuestionCounts: Record<string, number>;
  chaptersBySubject: Record<string, string[]>;
  difficultyCounts: Record<string, number>;
  totalAvailableQuestions: number;
  isPaidUser: boolean;
  freeUsedToday: number;
  freeDailyLimit: number;
  quotaRemaining: number;
}

interface CustomPracticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  examGoal: string;
  isPremium: boolean;
  onCreated: (testId: string) => void;
  onUpgradeRequested: () => void;
}

const QUESTION_COUNTS = [10, 15, 20, 30];
const DIFFICULTIES = [
  { id: 'ALL', label: 'Mixed' },
  { id: 'EASY', label: 'Easy' },
  { id: 'MEDIUM', label: 'Medium' },
  { id: 'HARD', label: 'Hard' },
];

export function CustomPracticeModal({
  isOpen,
  onClose,
  examGoal,
  isPremium,
  onCreated,
  onUpgradeRequested,
}: CustomPracticeModalProps) {
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [options, setOptions] = useState<CustomOptionsResponse | null>(null);
  const [error, setError] = useState('');

  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedChapters, setSelectedChapters] = useState<string[]>([]);
  const [chapterSearch, setChapterSearch] = useState('');
  const [difficulty, setDifficulty] = useState<string>('ALL');
  const [questionCount, setQuestionCount] = useState<number>(15);
  const [durationMins, setDurationMins] = useState<number>(25);
  const [durationTouched, setDurationTouched] = useState<boolean>(false);

  const hasToken = Boolean(localStorage.getItem('learn_token') || localStorage.getItem('token'));

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSelectedSubjects([]);
    setSelectedChapters([]);
    setChapterSearch('');
    setDifficulty('ALL');
    setQuestionCount(15);
    setDurationMins(25);
    setDurationTouched(false);

    if (!hasToken) {
      setOptions(null);
      return;
    }

    let active = true;
    setLoading(true);
    learnApi
      .get('/tests/custom-options')
      .then((res) => {
        if (active) setOptions(res.data);
      })
      .catch((err: any) => {
        if (active) setError(err?.response?.data?.message || 'Could not load chapter bank options.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, hasToken]);

  useEffect(() => {
    if (!durationTouched) {
      setDurationMins(Math.max(10, Math.round(questionCount * 1.5)));
    }
  }, [questionCount, durationTouched]);

  const availableChapters = useMemo(() => {
    if (!options?.chaptersBySubject) return [];
    const subjectsToShow =
      selectedSubjects.length > 0 ? selectedSubjects : Object.keys(options.chaptersBySubject);
    const set = new Set<string>();
    for (const sub of subjectsToShow) {
      const chs = options.chaptersBySubject[sub] || [];
      chs.forEach((c) => set.add(c));
    }
    const q = chapterSearch.trim().toLowerCase();
    return Array.from(set)
      .filter((c) => !q || c.toLowerCase().includes(q))
      .sort((a, b) => a.localeCompare(b));
  }, [options, selectedSubjects, chapterSearch]);

  const toggleSubject = (sub: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(sub) ? prev.filter((s) => s !== sub) : [...prev, sub]
    );
    setSelectedChapters([]);
  };

  const toggleChapter = (chap: string) => {
    setSelectedChapters((prev) =>
      prev.includes(chap) ? prev.filter((c) => c !== chap) : [...prev, chap]
    );
  };

  const quotaBlocked =
    Boolean(options) && !isPremium && !options?.isPaidUser && (options?.quotaRemaining ?? 1) <= 0;

  const handleGenerate = async () => {
    if (!hasToken) {
      toast.error('Please sign in first to build a custom mini-test.');
      return;
    }
    if (quotaBlocked) {
      onClose();
      onUpgradeRequested();
      return;
    }
    setCreating(true);
    setError('');
    try {
      const res = await learnApi.post('/tests/custom-practice', {
        subjects: selectedSubjects,
        chapters: selectedChapters,
        difficulty,
        questionCount,
        durationMins,
      });
      const testId = res.data?.testId;
      if (testId) {
        try {
          sessionStorage.removeItem(`learn_mock_tests_cache_v3_${examGoal}`);
          if (options?.examGoal) {
            sessionStorage.removeItem(`learn_mock_tests_cache_v3_${options.examGoal}`);
          }
        } catch {}
        toast.success(`Custom Mini-Test ready (${res.data.questionCount} Qs)!`);
        onClose();
        onCreated(testId);
      }
    } catch (err: any) {
      const code = err?.response?.data?.code;
      if (err?.response?.status === 403 && code === 'FREE_CUSTOM_DRILL_LIMIT_REACHED') {
        onClose();
        onUpgradeRequested();
        return;
      }
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          'No questions matched those filters. Try selecting more chapters or Mixed difficulty.'
      );
    } finally {
      setCreating(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 bg-[#EAF1F6] border-b border-[#C9DAE6] text-[#16325C] flex items-start justify-between gap-4 shrink-0">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-white text-[#16325C] border border-[#C9DAE6] mb-1.5">
              <Sparkles className="w-3 h-3 text-[#4A7B9D]" /> {options?.examGoal || examGoal} Custom Builder
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#16325C]">
              Build Chapter / Topic Mini-Test
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Instant deterministic test directly from your active track&apos;s verified question bank.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white hover:bg-[#F4F7FA] text-slate-600 hover:text-[#16325C] border border-[#DCE5EC] transition-colors cursor-pointer"
            aria-label="Close custom builder"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {!hasToken ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center space-y-3">
              <Lock className="w-8 h-8 text-indigo-600 mx-auto" />
              <p className="text-sm font-bold text-slate-900">Sign in to build Custom Mini-Tests</p>
              <p className="text-xs text-slate-600">
                Free students get 1 custom chapter mini-test per day; Pro students unlock unlimited drills.
              </p>
            </div>
          ) : loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-7 h-7 animate-spin text-[#16325C]" />
              <p className="text-xs font-semibold">Loading syllabus chapters & question counts...</p>
            </div>
          ) : (
            <>
              {/* Quota banner */}
              {options && (
                <div
                  className={`rounded-2xl px-4 py-3 border text-xs flex items-center justify-between gap-3 ${
                    isPremium || options.isPaidUser
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : quotaBlocked
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <span className="font-bold">
                    {isPremium || options.isPaidUser
                      ? 'Pro Tier: Unlimited Custom Chapter Mini-Tests'
                      : quotaBlocked
                      ? `Daily Free Limit Reached (${options.freeUsedToday}/${options.freeDailyLimit} used today)`
                      : `Free Plan: ${options.quotaRemaining}/${options.freeDailyLimit} Custom Mini-Test remaining today`}
                  </span>
                  <span className="text-[11px] font-semibold opacity-80">
                    {options.totalAvailableQuestions} track Qs indexed
                  </span>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800">
                  {error}
                </div>
              )}

              {/* Subject selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-600" /> 1. Choose Subjects
                  </label>
                  {selectedSubjects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSubjects([]);
                        setSelectedChapters([]);
                      }}
                      className="text-[11px] font-bold text-indigo-600 hover:underline"
                    >
                      All Subjects
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {(options?.subjects || []).map((sub) => {
                    const active = selectedSubjects.includes(sub);
                    const count = options?.subjectQuestionCounts?.[sub] ?? 0;
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => toggleSubject(sub)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        <span>{sub}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                            active ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                  {(!options || options.subjects.length === 0) && (
                    <p className="text-xs text-slate-500">
                      No mock question bank found for this track yet.
                    </p>
                  )}
                </div>
              </div>

              {/* Chapter selector */}
              {options && Object.keys(options.chaptersBySubject || {}).length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                      2. Focus Chapters {selectedChapters.length > 0 ? `(${selectedChapters.length} selected)` : '(Optional)'}
                    </label>
                    <input
                      type="text"
                      value={chapterSearch}
                      onChange={(e) => setChapterSearch(e.target.value)}
                      placeholder="Filter chapters..."
                      className="text-xs px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 w-44 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="max-h-36 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5 flex flex-wrap gap-1.5">
                    {availableChapters.map((chap) => {
                      const active = selectedChapters.includes(chap);
                      return (
                        <button
                          key={chap}
                          type="button"
                          onClick={() => toggleChapter(chap)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                          {chap}
                        </button>
                      );
                    })}
                    {availableChapters.length === 0 && (
                      <span className="text-xs text-slate-400 px-1 py-2">
                        No chapters match &quot;{chapterSearch}&quot;.
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Difficulty, Question Count & Duration */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div className="space-y-2">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" /> Difficulty
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DIFFICULTIES.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDifficulty(d.id)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                          difficulty === d.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                    Questions
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {QUESTION_COUNTS.map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setQuestionCount(cnt)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                          questionCount === cnt
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {cnt} Qs
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-indigo-600" /> Time Limit (Mins)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={durationMins}
                    onChange={(e) => {
                      setDurationTouched(true);
                      setDurationMins(Math.max(5, Math.min(180, Number(e.target.value) || 10)));
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-[10px] text-slate-500">Recommended ~1.5 min/Q</p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70 transition-colors"
          >
            Cancel
          </button>
          {hasToken && (
            <button
              type="button"
              disabled={loading || creating || !options || options.totalAvailableQuestions === 0}
              onClick={handleGenerate}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all shadow-sm disabled:opacity-50 ${
                quotaBlocked
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {creating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating Test...
                </>
              ) : quotaBlocked ? (
                <>
                  <Lock className="w-3.5 h-3.5" /> Upgrade for Unlimited Custom Tests
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" fill="currentColor" /> Launch Custom Mini-Test
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
