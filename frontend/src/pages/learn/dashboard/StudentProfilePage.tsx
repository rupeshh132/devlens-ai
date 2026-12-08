import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Target, CreditCard, Calendar, Clock, Award, CheckCircle, Loader2, Zap, ArrowRight, ShieldCheck, Trophy, BrainCircuit, X, Check, RefreshCw, AlertTriangle, Pencil, History, ExternalLink, FileText } from 'lucide-react';
import { learnApi, fetchLearnProfileCached, invalidateLearnProfileCache, readCachedLearnProfileSnapshot, getLearnAuthToken } from '../../../lib/learn-api';
import { reconcileStreakWithServer, isItemSaved, startRedemptionDrillWithQuota } from '../../../lib/lockerStorage';
import { saveMistakeToLocker } from '../../../lib/rankPredictor';
import { MistakeRedemptionModal, type RedemptionQuestionItem } from '../../../components/learn/MistakeRedemptionModal';
import { PaywallModal } from '../../../components/learn/PaywallModal';
import { ScoreTrendChart } from '../../../components/learn/ScoreTrendChart';
import { ExamCountdownCard } from '../../../components/learn/ExamCountdownCard';
import { WeeklyDigestModal } from '../../../components/learn/WeeklyDigestModal';
import { toast } from 'sonner';
import { DashboardWorkspaceSkeleton } from '@/components/ui/PageSkeletons';
import { Skeleton } from '@/components/ui/skeleton';

interface Transaction {
  id: string;
  date: string;
  plan: string;
  amount: number;
  status: string;
}

interface UserProfile {
  fullName: string;
  email: string;
  phone?: string | null;
  examGoal: string;
  targetExamDate?: string | null;
  daysRemaining?: number | null;
  subscriptionPlan: string;
  subscribedUntil: string | null;
  paidUser?: boolean;
  isPaidUser?: boolean;
  joinedDate: string;
  totalTestsTaken: number;
  averageAccuracy: number;
  studyHours: number;
  studyMinutes?: number;
  studyTimeFormatted?: string;
  globalRank: string;
  xpPoints: number;
  transactions: Transaction[];
}


// --- Advanced Analytics Widget ---
function AdvancedAnalyticsWidget({ isPremium, testsTaken, examGoal }: { isPremium: boolean; testsTaken: number; examGoal?: string }) {
  const [heatmap, setHeatmap] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [generatingTopic, setGeneratingTopic] = useState<string | null>(null);
  const [showPractice, setShowPractice] = useState<{topic: string, q: string} | null>(null);

  useEffect(() => {
    if (!isPremium || testsTaken === 0) return;
    const fetchHeatmap = async () => {
      try {
        setLoading(true);
        const res = await learnApi.get('/profile/analytics/heatmap');
        setHeatmap(res.data || []);
      } catch (e) {
        console.error("Heatmap fetch error", e);
      } finally {
        setLoading(false);
      }
    };
    fetchHeatmap();
  }, [isPremium, testsTaken]);

  const generatePractice = async (topic: string) => {
    try {
      setGeneratingTopic(topic);
      toast.info("AI is generating a targeted practice set for " + topic + "...");
      const res = await learnApi.post('/ai/generate-practice', { topic });
      setShowPractice({ topic, q: res.data.practiceSet });
      toast.success("Practice set ready for " + topic + "!");
    } catch(e) {
      toast.error("Failed to generate practice set.");
    } finally {
      setGeneratingTopic(null);
    }
  };

  if (isPremium && testsTaken === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#DCE5EC] shadow-xs p-8 text-center">
        <div className="flex flex-col items-center justify-center">
          <div className="w-14 h-14 bg-[#EAF1F6] border border-[#C9DAE6] text-[#16325C] rounded-2xl flex items-center justify-center mb-3.5">
            <BrainCircuit className="w-7 h-7 text-[#4A7B9D]" />
          </div>
          <h3 className="text-lg font-extrabold text-[#16325C] mb-1.5">Deep Weakness Analytics</h3>
          <p className="text-slate-600 text-sm max-w-md mx-auto">
            Take your first Mock Test to unlock your topic-level accuracy heatmap and custom remedial practice sets.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-[#DCE5EC] shadow-xs overflow-hidden">
      <div className="px-5 sm:px-6 py-4 border-b border-[#C9DAE6] flex flex-wrap items-center justify-between gap-3 bg-[#EAF1F6]/70">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white border border-[#C9DAE6] rounded-xl flex items-center justify-center shrink-0">
            <BrainCircuit className="w-5 h-5 text-[#16325C]" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#16325C] flex items-center gap-2">
              Deep Weakness Analytics
              <span className="bg-[#16325C] text-amber-300 text-[10px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wider">Pro</span>
            </h3>
            <p className="text-xs text-slate-600 font-medium">Topic accuracy heatmap & targeted remedial drills</p>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {!isPremium ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            {/* Clean Structured Capability Highlights (No Blurry Placeholder Slabs) */}
            <div className="md:col-span-7 space-y-2.5">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F4F7FA] border border-[#DCE5EC]">
                <div className="w-8 h-8 rounded-lg bg-white border border-[#C9DAE6] flex items-center justify-center shrink-0">
                  <Target className="w-4 h-4 text-[#16325C]" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[#16325C]">Chapter & Topic Accuracy Heatmap</p>
                  <p className="text-xs text-slate-600 mt-0.5">Pinpoints exact weak and critical concepts across your mock test attempts.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F4F7FA] border border-[#DCE5EC]">
                <div className="w-8 h-8 rounded-lg bg-white border border-[#C9DAE6] flex items-center justify-center shrink-0">
                  <BrainCircuit className="w-4 h-4 text-[#4A7B9D]" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[#16325C]">Custom AI Remedial Drills</p>
                  <p className="text-xs text-slate-600 mt-0.5">Generate instant targeted practice questions specifically for your lowest-scoring chapters.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F4F7FA] border border-[#DCE5EC]">
                <div className="w-8 h-8 rounded-lg bg-white border border-[#C9DAE6] flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[#16325C]">Exam-Calibrated Improvement Plan</p>
                  <p className="text-xs text-slate-600 mt-0.5">Prioritize high-weightage {examGoal || 'exam'} topics where accuracy gains lift scores fastest.</p>
                </div>
              </div>
            </div>

            {/* Clean Executive Upgrade Box */}
            <div className="md:col-span-5 bg-[#F4F7FA] border border-[#C9DAE6] rounded-2xl p-5 text-center space-y-3">
              <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-extrabold text-[#16325C]">Unlock Pro Analytics</h4>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  See your live topic heatmap and generate unlimited custom AI weakness drills.
                </p>
              </div>
              <a
                href="/learn/pricing"
                className="inline-flex items-center justify-center gap-2 bg-[#16325C] hover:bg-[#0F2445] text-white px-5 py-2.5 rounded-xl text-xs font-bold w-full transition-colors shadow-xs"
              >
                <span>Upgrade to Pro</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-2" role="status" aria-label="Analyzing topic performance">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="border border-[#DCE5EC] rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-36 rounded-md" />
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>
                <Skeleton className="h-2.5 w-full rounded-full" />
                <Skeleton className="h-3 w-2/3 rounded-md" />
              </div>
            ))}
          </div>
        ) : heatmap.length === 0 ? (
          <div className="text-center py-8 text-slate-500 font-medium">
            <BrainCircuit className="w-10 h-10 text-[#4A7B9D] mx-auto mb-2 opacity-70" />
            <p className="text-sm">Complete your submitted mock tests to generate topic-level analytics.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {heatmap.map((item, idx) => (
              <div key={idx} className="border border-[#DCE5EC] rounded-xl p-4 flex flex-col justify-between bg-[#F4F7FA]/60 hover:bg-[#F4F7FA] transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex flex-col">
                    <span className="font-bold text-[#16325C] text-sm">{item.topic}</span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs font-semibold" style={{color: item.color}}>{item.status} ({item.accuracy}%)</span>
                      {item.totalQuestions > 0 && (
                        <span className="text-[11px] text-slate-500 font-medium">
                          • {item.correctQuestions}/{item.totalQuestions} correct
                        </span>
                      )}
                    </div>
                  </div>
                  {item.status === 'WEAK' || item.status === 'CRITICAL' ? (
                    <button
                      onClick={() => generatePractice(item.topic)}
                      disabled={generatingTopic === item.topic}
                      className="bg-[#16325C] hover:bg-[#0F2445] text-white text-xs font-bold px-3 py-1.5 rounded-lg disabled:opacity-50 flex items-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                      {generatingTopic === item.topic ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Generating...</span>
                        </>
                      ) : (
                        <span>Fix Weakness</span>
                      )}
                    </button>
                  ) : (
                    <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{backgroundColor: item.color + '20'}}>
                      <CheckCircle className="w-4 h-4" style={{color: item.color}} />
                    </div>
                  )}
                </div>
                <div className="w-full bg-slate-200/80 rounded-full h-1.5 mt-1 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(5, item.accuracy))}%`,
                      backgroundColor: item.color
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {showPractice && (
          <div className="mt-5 p-5 bg-[#EAF1F6] border border-[#C9DAE6] rounded-2xl animate-in fade-in">
            <div className="flex justify-between items-center mb-3">
              <h4 className="font-bold text-[#16325C] flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-[#4A7B9D]" />
                Custom AI Practice Set: {showPractice.topic}
              </h4>
              <button
                onClick={() => setShowPractice(null)}
                className="text-slate-500 hover:text-[#16325C] p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-sm text-slate-800 whitespace-pre-wrap font-mono bg-white p-4 rounded-xl border border-[#DCE5EC] max-h-80 overflow-y-auto">
              {showPractice.q}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
// --- End Advanced Analytics Widget ---

// --- Competitive Rank Predictor, Subject Split & Mistake Auto-Heal Card ---
function CompetitiveAnalyticsCard({ examGoal, testsTaken }: { examGoal: string; testsTaken: number }) {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [mistakesSaved, setMistakesSaved] = useState(false);
  const [redemptionOpen, setRedemptionOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [startingDrill, setStartingDrill] = useState(false);

  const isCompetitive = /jee|neet/i.test(examGoal || '');

  useEffect(() => {
    if (!isCompetitive && testsTaken === 0) return;
    let active = true;
    setLoading(true);
    learnApi.get('/profile/analytics/competitive-summary')
      .then(res => {
        if (active) setSummary(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [examGoal, testsTaken, isCompetitive]);

  if (!isCompetitive && (!summary || summary.completedTests === 0)) return null;

  const pred = summary?.prediction;
  const bestPred = summary?.bestPrediction;
  const subjects: any[] = summary?.subjectBreakdown || [];
  const mistakes: any[] = summary?.recentMistakes || [];
  const history: any[] = summary?.recentHistory || [];
  const scoreTrend: any[] = summary?.scoreTrend || [];

  const getMistakeTitle = (m: any) => {
    const rawText = (m.questionText || m.text || '').trim();
    return `[Mistake] ${(m.subject || 'General')} — ${rawText.slice(0, 68)}${rawText.length > 68 ? '...' : ''}`;
  };

  const allMistakesSynced = mistakes.length > 0 && (mistakesSaved || mistakes.every(m => isItemSaved(getMistakeTitle(m))));

  const handleSaveAllMistakes = () => {
    mistakes.forEach(m => saveMistakeToLocker(m, `${examGoal} Auto-Heal`));
    setMistakesSaved(true);
    toast.success(`Synced ${mistakes.length} mistake${mistakes.length === 1 ? '' : 's'} into Revision Locker → Mistakes!`);
  };

  return (
    <div className="bg-white rounded-2xl border border-[#DCE5EC] shadow-xs overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-[#C9DAE6] bg-[#EAF1F6] text-[#16325C] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-white text-[#16325C] border border-[#C9DAE6] mb-1.5">
            {examGoal} Analytics Engine
          </span>
          <h3 className="text-lg font-extrabold tracking-tight text-[#16325C]">Rank Predictor, Subject Split & Mistake Recovery</h3>
        </div>
        {summary?.completedTests > 0 && pred && (
          <div className="flex items-center gap-2 shrink-0">
            <div className="px-3 py-1.5 rounded-xl bg-white border border-[#DCE5EC] text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Projected Score</div>
              <div className="text-sm font-extrabold text-[#16325C]">{pred.scaledScore} / {pred.officialMaxMarks}</div>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
              <div className="text-[10px] uppercase tracking-wider text-emerald-700 font-bold">Est. Percentile</div>
              <div className="text-sm font-extrabold text-emerald-800">{pred.predictedPercentile}</div>
            </div>
          </div>
        )}
      </div>

      <div className="p-6 space-y-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 py-2" role="status" aria-label="Computing percentile projection">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="p-4 rounded-2xl border border-[#DCE5EC] space-y-2">
                <Skeleton className="h-3 w-24 rounded-md" />
                <Skeleton className="h-6 w-28 rounded-lg" />
                <Skeleton className="h-3 w-32 rounded-md" />
              </div>
            ))}
          </div>
        ) : !summary || summary.completedTests === 0 ? (
          <div className="text-center py-6 space-y-3">
            <p className="text-sm text-slate-600 font-medium">
              Attempt at least one {examGoal} mock test to unlock your calibrated NTA/IIT/NMC Rank Predictor, subject mastery bars, and Mistake Notebook sync.
            </p>
            <button
              type="button"
              onClick={() => navigate('/learn/tests')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#16325C] hover:bg-[#0F2445] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Launch First {examGoal} Mock <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <>
            {pred && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-[#EAF1F6]/70 border border-[#C9DAE6]">
                  <div className="text-[11px] font-bold uppercase text-[#16325C]">Avg Predicted AIR Band</div>
                  <div className="text-lg font-black text-slate-900 mt-1">{pred.predictedRankBand}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{pred.targetZone}</div>
                </div>
                {bestPred && summary.completedTests > 1 ? (
                  <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
                    <div className="text-[11px] font-bold uppercase text-emerald-700">Peak Performance Potential</div>
                    <div className="text-lg font-black text-slate-900 mt-1">{bestPred.predictedPercentile} ({bestPred.scaledScore}/{bestPred.officialMaxMarks})</div>
                    <div className="text-xs text-slate-600 mt-0.5">{bestPred.predictedRankBand}</div>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
                    <div className="text-[11px] font-bold uppercase text-emerald-700">Latest Scaled Score</div>
                    <div className="text-lg font-black text-slate-900 mt-1">{pred.scaledScore} / {pred.officialMaxMarks}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{pred.predictedPercentile} • Single attempt baseline</div>
                  </div>
                )}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-bold uppercase text-slate-500">Mocks Evaluated</div>
                  <div className="text-lg font-black text-slate-900 mt-1">
                    {summary.completedTests} {summary.completedTests === 1 ? 'Paper' : 'Papers'} ({summary.averagePercentage}%)
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">Consistent timed practice boosts accuracy</div>
                </div>
              </div>
            )}

            {subjects.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Subject-Wise Score & Accuracy Split</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {subjects.map((st: any) => (
                    <div key={st.subject} className="p-3.5 rounded-2xl bg-[#F4F7FA] border border-[#DCE5EC] space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-extrabold text-[#16325C]">{st.subject}</span>
                        <span className="font-bold text-[#4A7B9D]">{st.netScore}/{st.maxMarks} Marks</span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#16325C] rounded-full transition-all"
                          style={{ width: `${Math.min(100, Math.max(0, st.accuracy || 0))}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-600 font-semibold">
                        <span>Accuracy: {st.accuracy}%</span>
                        <span>+{st.correct}✓ / {st.wrong}✗</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {summary?.timeAutopsy && (Number(summary.timeAutopsy.totalNegativeMarksLost || 0) > 0 || Number(summary.timeAutopsy.fastWrongCount || 0) > 0) && (
              <div className="p-4 rounded-2xl bg-[#EAF1F6]/70 border border-[#C9DAE6] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#16325C]">
                      What-If Score Simulator & Time-Trap Autopsy
                    </h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Skipping impulsive guesses (&lt;25s) directly recovers negative marks without extra study.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Recoverable: +{summary.timeAutopsy.whatIfRecoverableMarks ?? 0} Marks
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-center">
                  <div className="p-2.5 rounded-xl bg-white border border-rose-200">
                    <div className="text-sm font-black text-rose-700">-{summary.timeAutopsy.totalNegativeMarksLost ?? 0}</div>
                    <div className="text-[11px] text-slate-500 font-semibold">Negative Bleed</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-amber-200">
                    <div className="text-sm font-black text-amber-700">{summary.timeAutopsy.fastWrongCount ?? 0}</div>
                    <div className="text-[11px] text-slate-500 font-semibold">Rushed Wrong (&lt;25s)</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <div className="text-sm font-black text-slate-800">{summary.timeAutopsy.slowWrongCount ?? 0}</div>
                    <div className="text-[11px] text-slate-500 font-semibold">Time Traps (≥2m)</div>
                  </div>
                </div>
              </div>
            )}

            <ScoreTrendChart points={scoreTrend} onRetake={(testId) => navigate(`/learn/test/${testId}`)} />

            {history.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-[#4A7B9D]" /> Recent Attempt History
                  </h4>
                  <button
                    type="button"
                    onClick={() => navigate('/learn/tests')}
                    className="text-xs font-bold text-[#16325C] hover:text-[#4A7B9D] cursor-pointer"
                  >
                    All Tests →
                  </button>
                </div>
                <div className="divide-y divide-slate-100 rounded-2xl border border-[#DCE5EC] bg-[#F4F7FA]/50 overflow-hidden">
                  {history.slice(0, 5).map((h: any, idx: number) => {
                    const maxMarks = h.maxMarks ?? h.totalMarks ?? 0;
                    const pct = typeof h.percentage === 'number'
                      ? h.percentage
                      : (maxMarks > 0 ? (Number(h.score ?? 0) / maxMarks) * 100 : 0);
                    return (
                    <div key={h.attemptId || h.testId || idx} className="flex items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-white transition-colors">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-bold text-slate-900 truncate">{h.testTitle || h.title || 'Mock Assessment'}</p>
                          {(h.attemptNumber || 1) > 1 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#EAF1F6] text-[#16325C] border border-[#C9DAE6] text-[10px] font-bold">
                              Attempt #{h.attemptNumber}
                            </span>
                          )}
                          {typeof h.scoreDeltaPercentage === 'number' && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                h.scoreDeltaPercentage >= 0
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {h.scoreDeltaPercentage >= 0 ? `+${h.scoreDeltaPercentage}%` : `${h.scoreDeltaPercentage}%`} vs prev best
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                          Score: {h.score ?? 0}/{maxMarks} ({pct.toFixed(1)}%)
                          {h.submittedAt ? ` • ${new Date(h.submittedAt).toLocaleDateString()}` : ''}
                        </p>
                      </div>
                      {h.testId && (
                        <button
                          type="button"
                          onClick={() => navigate(`/learn/test/${h.testId}`)}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#C9DAE6] text-[#16325C] hover:bg-[#EAF1F6] font-bold transition-colors cursor-pointer"
                        >
                          Retake / Open <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );})}
                </div>
              </div>
            )}

            {mistakes.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-extrabold text-amber-950">Mistake Auto-Heal Queue ({mistakes.length} Recent Errors)</h4>
                    <p className="text-xs text-amber-800">Sync recent wrong answers into your Mistake Notebook and clear weak chapters.</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      disabled={startingDrill}
                      onClick={async () => {
                        setStartingDrill(true);
                        try {
                          const qRes = await startRedemptionDrillWithQuota();
                          if (!qRes.allowed) {
                            setPaywallOpen(true);
                            return;
                          }
                          setRedemptionOpen(true);
                        } finally {
                          setStartingDrill(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      Redeem Errors ({mistakes.length})
                    </button>
                    <button
                      type="button"
                      disabled={allMistakesSynced}
                      onClick={handleSaveAllMistakes}
                      className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      {allMistakesSynced ? 'Synced to Locker ✓' : 'Save All to Mistake Notebook'}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/learn/locker')}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold transition-colors cursor-pointer"
                    >
                      Open Locker →
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {mistakes.slice(0, 4).map((m: any, idx: number) => (
                    <div key={m.questionId || idx} className="bg-white p-3 rounded-xl border border-amber-200/80 text-xs space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                        <span className="text-indigo-700">{m.subject} • {m.chapter}</span>
                        <span className="text-rose-600">Yours: {m.userAnswer} → Key: {m.correctAnswer}</span>
                      </div>
                      <p className="text-slate-800 font-medium line-clamp-2">{m.questionText}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {mistakes.length > 0 && (
              <>
              <MistakeRedemptionModal
                isOpen={redemptionOpen}
                onClose={() => setRedemptionOpen(false)}
                title={`${examGoal} Auto-Heal Redemption Drill`}
                questions={mistakes.map((m: any, idx: number): RedemptionQuestionItem => ({
                  id: m.questionId || `m-${idx}`,
                  subject: m.subject,
                  chapter: m.chapter,
                  questionText: m.questionText,
                  questionType: m.questionType,
                  options: m.options,
                  correctAnswer: m.correctAnswer,
                  explanation: m.explanation,
                }))}
                onUpgradeRequested={() => setPaywallOpen(true)}
              />
              <PaywallModal
                isOpen={paywallOpen}
                onClose={() => setPaywallOpen(false)}
                featureName="Unlimited Mistake Redemption Drills"
                featureDescription="Free students get 1 Redemption Drill per day. Upgrade to Pro for unlimited wrong-question drills & adaptive practice!"
              />
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function StudentProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(() => readCachedLearnProfileSnapshot());
  const [isLoading, setIsLoading] = useState<boolean>(() => !readCachedLearnProfileSnapshot());
  const [profileError, setProfileError] = useState<{ status?: number; message: string } | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [isSavingPhone, setIsSavingPhone] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [weeklyDigestOpen, setWeeklyDigestOpen] = useState(false);
  const navigate = useNavigate();

  const handleSaveProfileDetails = async () => {
    const trimmedName = nameInput.trim();
    if (!trimmedName || trimmedName.length < 2) {
      toast.error('Please enter your name (at least 2 characters)');
      return;
    }
    setIsSavingProfile(true);
    try {
      const res = await learnApi.put('/profile', {
        fullName: trimmedName
      });
      invalidateLearnProfileCache();
      const updated = res.data;
      setProfile(prev => updated ? { ...(prev || {}), ...updated } : prev);
      try {
        localStorage.setItem('learn_user_name', updated?.fullName || trimmedName);
        const rawUser = localStorage.getItem('preplens_user');
        if (rawUser) {
          const parsed = JSON.parse(rawUser);
          localStorage.setItem('preplens_user', JSON.stringify({
            ...parsed,
            fullName: updated?.fullName || trimmedName
          }));
        }
      } catch {}
      setIsEditingProfile(false);
      toast.success('Profile name updated!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update profile name');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSavePhone = async () => {
    const clean = phoneInput.replace(/\D/g, '').slice(0, 10);
    if (clean.length > 0 && clean.length !== 10) {
      toast.error('Please enter a valid 10-digit mobile number');
      return;
    }
    setIsSavingPhone(true);
    try {
      await learnApi.put('/profile/phone', { phone: clean });
      invalidateLearnProfileCache();
      setProfile(prev => prev ? { ...prev, phone: clean || null } : prev);
      setIsEditingPhone(false);
      toast.success(clean ? 'WhatsApp number updated!' : 'Phone number removed');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update phone number');
    } finally {
      setIsSavingPhone(false);
    }
  };

  const fetchProfile = useCallback(async (forceRefresh = false) => {
    setIsSyncing(true);
    setProfileError(null);
    try {
      const data = await fetchLearnProfileCached(forceRefresh);
      if (data) {
        setProfile(data);
        if (data.phone) {
          setPhoneInput(data.phone);
        }
        if (data.fullName) {
          setNameInput(data.fullName);
        }
        if (data.examGoal) {
          localStorage.setItem('learn_exam_goal', data.examGoal);
        }
      }
    } catch (error: any) {
      console.warn('Real-time profile endpoint sync failed', error);
      const status = error?.response?.status;
      setProfileError({
        status,
        message:
          status === 401
            ? 'Your login session expired. Please sign in again to load your live records.'
            : 'Unable to sync live profile from server. Showing last saved details.',
      });

      const snapshot = readCachedLearnProfileSnapshot();
      setProfile(prev => {
        if (prev) return prev;
        if (snapshot) return snapshot;

        let savedUser: any = null;
        try {
          const raw = localStorage.getItem('preplens_user') || localStorage.getItem('user');
          if (raw) savedUser = JSON.parse(raw);
        } catch (e) {}

        const userName = savedUser?.fullName || savedUser?.name || localStorage.getItem('learn_user_name') || 'Student';
        const userEmail = savedUser?.email || localStorage.getItem('learn_user_email') || '';
        const userGoal = localStorage.getItem('learn_exam_goal') || 'JEE Mains';

        return {
          fullName: userName,
          email: userEmail,
          examGoal: userGoal,
          subscriptionPlan: 'FREE',
          subscribedUntil: null,
          joinedDate: new Date().toISOString(),
          totalTestsTaken: 0,
          averageAccuracy: 0,
          studyHours: 0,
          studyMinutes: 0,
          studyTimeFormatted: '0m',
          globalRank: 'Unranked',
          xpPoints: 0,
          transactions: []
        };
      });
    } finally {
      setIsLoading(false);
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile(false);
    if (getLearnAuthToken()) {
      learnApi.get('/leaderboard/me').then((res) => {
        if (res?.data) {
          reconcileStreakWithServer(res.data);
        }
      }).catch(() => {});
    }

    const handleSessionLogged = () => {
      fetchProfile(true);
    };

    const handleXpUpdated = (e: any) => {
      if (typeof e.detail?.totalXp === 'number') {
        setProfile(prev => prev ? { ...prev, xpPoints: e.detail.totalXp } : prev);
      } else {
        fetchProfile(true);
      }
    };
    
    const handleAuthSync = () => {
      if (!getLearnAuthToken()) {
        setProfile(null);
        fetchProfile(false);
      }
    };

    window.addEventListener('study_session_logged', handleSessionLogged);
    window.addEventListener('preplens_xp_updated', handleXpUpdated);
    window.addEventListener('pageshow', handleAuthSync);
    window.addEventListener('storage', handleAuthSync);
    return () => {
      window.removeEventListener('study_session_logged', handleSessionLogged);
      window.removeEventListener('preplens_xp_updated', handleXpUpdated);
      window.removeEventListener('pageshow', handleAuthSync);
      window.removeEventListener('storage', handleAuthSync);
    };
  }, [fetchProfile]);

  if (isLoading) {
    return <DashboardWorkspaceSkeleton statCount={4} />;
  }

  const transactions = profile?.transactions || [];
  const hasPaidPlanName = Boolean(
    profile?.subscriptionPlan && profile.subscriptionPlan.trim().toUpperCase() !== 'FREE'
  );
  const subscribedUntilMs = profile?.subscribedUntil
    ? new Date(profile.subscribedUntil).getTime()
    : null;
  const isNotExpired = subscribedUntilMs === null || subscribedUntilMs > Date.now();
  const isPlanExpired = hasPaidPlanName && subscribedUntilMs !== null && subscribedUntilMs <= Date.now();
  const isPremium = Boolean(
    profile?.paidUser ?? profile?.isPaidUser ?? (hasPaidPlanName && isNotExpired)
  );

  return (
    <div className="w-full space-y-6 text-slate-900 font-sans">
      <WeeklyDigestModal isOpen={weeklyDigestOpen} onClose={() => setWeeklyDigestOpen(false)} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#16325C] tracking-tight">Student Profile</h1>
          <p className="text-slate-600 text-sm mt-0.5">Manage your personal details, academic progress, and subscription history.</p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => setWeeklyDigestOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#16325C] hover:bg-[#0F2445] text-white shadow-xs transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Weekly Digest Report</span>
          </button>
          <button
            type="button"
            onClick={() => fetchProfile(true)}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-[#C9DAE6] text-[#16325C] hover:bg-[#EAF1F6] disabled:opacity-60 shadow-2xs transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-[#4A7B9D]' : 'text-[#4A7B9D]'}`} />
            <span>{isSyncing ? 'Syncing...' : 'Refresh Profile'}</span>
          </button>
        </div>
      </div>

      {profileError && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-amber-900 text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <span>{profileError.message}</span>
          </div>
          {profileError.status === 401 ? (
            <button
              onClick={() => navigate('/learn/login')}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shrink-0"
            >
              Sign In Again
            </button>
          ) : (
            <button
              onClick={() => fetchProfile(true)}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shrink-0"
            >
              Retry Sync
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column - Personal Details & Plan */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-2xl border border-[#DCE5EC] shadow-xs p-6">
            <div className="flex flex-col items-center">
              <div className="w-20 h-20 bg-[#16325C] border-4 border-[#EAF1F6] rounded-full flex items-center justify-center mb-3.5 shadow-xs text-white text-xl font-extrabold tracking-tight select-none">
                {(() => {
                  const raw = (profile?.fullName || 'S').trim();
                  const parts = raw.split(/\s+/).filter(Boolean);
                  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
                  return raw.slice(0, 2).toUpperCase() || <User className="w-9 h-9" />;
                })()}
              </div>
              {isEditingProfile ? (
                <div className="w-full mt-1 flex items-center gap-1.5 bg-[#EAF1F6]/70 p-2 rounded-xl border border-[#C9DAE6]">
                  <input
                    type="text"
                    maxLength={60}
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    placeholder="Your full name"
                    className="flex-1 min-w-0 text-sm bg-white border border-[#C9DAE6] px-2.5 py-1 rounded-lg outline-none focus:border-[#16325C] font-medium"
                  />
                  <button
                    type="button"
                    onClick={handleSaveProfileDetails}
                    disabled={isSavingProfile}
                    className="bg-[#16325C] hover:bg-[#0F2445] text-white p-1.5 rounded-lg disabled:opacity-50 cursor-pointer"
                    title="Save Name"
                  >
                    {isSavingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsEditingProfile(false); setNameInput(profile?.fullName || ''); }}
                    className="text-slate-500 hover:text-[#16325C] p-1.5 rounded-lg cursor-pointer"
                    title="Cancel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 justify-center">
                  <h2 className="text-xl font-extrabold text-[#16325C]">{profile?.fullName?.trim() || 'Student'}</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(profile?.fullName || '');
                      setIsEditingProfile(true);
                    }}
                    className="p-1 text-slate-400 hover:text-[#16325C] hover:bg-[#EAF1F6] rounded-lg transition-colors cursor-pointer"
                    title="Edit name"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              
              <div className="flex items-center gap-2 mt-2.5 flex-wrap justify-center">
                <span className={`px-3 py-1 text-xs font-bold rounded-full inline-flex items-center gap-1.5 ${
                  isPremium
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : isPlanExpired
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${isPremium ? 'bg-amber-600' : isPlanExpired ? 'bg-rose-600' : 'bg-emerald-600'}`} />
                  {isPremium ? 'Premium Member' : isPlanExpired ? 'Plan Expired · Free' : 'Active Student'}
                </span>
                <span className="px-3 py-1 bg-[#EAF1F6] text-[#16325C] text-xs font-bold rounded-full border border-[#C9DAE6] flex items-center gap-1">
                  <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
                  {profile?.xpPoints ?? 0} XP
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-[#E2ECF3] pt-5">
              <div className="flex items-center text-sm">
                <div className="w-8 h-8 rounded-lg bg-[#F4F7FA] border border-[#DCE5EC] flex items-center justify-center mr-3 shrink-0">
                  <Mail className="w-4 h-4 text-[#4A7B9D]" />
                </div>
                <span className="text-slate-700 font-medium truncate">
                  {profile?.email || <span className="text-slate-400 italic">Not signed in</span>}
                </span>
              </div>

              {/* Phone / WhatsApp */}
              <div className="text-sm">
                {isEditingPhone ? (
                  <div className="space-y-2 bg-[#F4F7FA] p-2.5 rounded-xl border border-[#DCE5EC]">
                    <label className="text-xs font-semibold text-[#16325C] block">WhatsApp / Mobile Number</label>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium text-slate-600 bg-white border border-[#DCE5EC] px-2 py-1.5 rounded-lg">+91</span>
                      <input
                        type="tel"
                        maxLength={10}
                        placeholder="10-digit number"
                        value={phoneInput}
                        onChange={e => setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        className="flex-1 text-sm bg-white border border-[#C9DAE6] px-2 py-1 rounded-lg outline-none focus:border-[#16325C]"
                      />
                      <button
                        onClick={handleSavePhone}
                        disabled={isSavingPhone}
                        className="bg-[#16325C] hover:bg-[#0F2445] text-white p-1.5 rounded-lg disabled:opacity-50 cursor-pointer"
                        title="Save"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => { setIsEditingPhone(false); setPhoneInput(profile?.phone || ''); }}
                        className="text-slate-500 hover:text-[#16325C] p-1.5 rounded-lg cursor-pointer"
                        title="Cancel"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#F4F7FA] border border-[#DCE5EC] flex items-center justify-center mr-3 shrink-0">
                        <Phone className="w-4 h-4 text-[#4A7B9D]" />
                      </div>
                      <span className="text-slate-700 font-medium truncate">
                        {profile?.phone ? `+91 ${profile.phone}` : <span className="text-slate-400 italic">No phone added</span>}
                      </span>
                    </div>
                    <button
                      onClick={() => setIsEditingPhone(true)}
                      className="text-xs text-[#16325C] hover:bg-[#EAF1F6] border border-transparent hover:border-[#C9DAE6] font-bold px-2.5 py-1 rounded-lg transition-colors cursor-pointer shrink-0"
                    >
                      {profile?.phone ? 'Edit' : '+ Add'}
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center text-sm">
                <div className="w-8 h-8 rounded-lg bg-[#F4F7FA] border border-[#DCE5EC] flex items-center justify-center mr-3 shrink-0">
                  <Target className="w-4 h-4 text-[#4A7B9D]" />
                </div>
                <span className="text-slate-700 font-medium">{profile?.examGoal?.trim() || 'Exam'} Aspirant</span>
              </div>
              <div className="flex items-center text-sm">
                <div className="w-8 h-8 rounded-lg bg-[#F4F7FA] border border-[#DCE5EC] flex items-center justify-center mr-3 shrink-0">
                  <Calendar className="w-4 h-4 text-[#4A7B9D]" />
                </div>
                <span className="text-slate-700 font-medium">Joined {new Date(profile?.joinedDate || Date.now()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
              </div>
            </div>
          </div>

          {/* Current Plan Card */}
          <div className={`rounded-2xl border shadow-xs p-6 relative overflow-hidden ${
            isPlanExpired
              ? 'bg-white border-amber-300 text-slate-900'
              : 'bg-[#16325C] border-[#16325C] text-white'
          }`}>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3 gap-2">
                <span className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-lg border ${
                  isPlanExpired
                    ? 'bg-amber-50 text-amber-900 border-amber-200'
                    : 'bg-[#4A7B9D]/30 text-[#EAF1F6] border-[#8DB4C9]/40'
                }`}>
                  {isPlanExpired
                    ? `${profile?.subscriptionPlan} · EXPIRED`
                    : `${profile?.subscriptionPlan || 'FREE'} PLAN`}
                </span>
                <ShieldCheck className={`w-5 h-5 shrink-0 ${isPlanExpired ? 'text-amber-600' : 'text-emerald-300'}`} />
              </div>

              <h3 className={`font-extrabold text-xl mb-1 flex items-center ${isPlanExpired ? 'text-[#16325C]' : 'text-white'}`}>
                <Award className={`w-5 h-5 mr-2 ${isPlanExpired ? 'text-amber-600' : 'text-amber-300'}`} />
                Current Plan
              </h3>
              <p className={`text-sm mb-6 ${isPlanExpired ? 'text-slate-600' : 'text-[#DCE9F1]'}`}>
                {isPremium
                  ? 'Full access to study roadmaps & mock tests'
                  : isPlanExpired
                  ? 'Your subscription has expired. You are currently on the Free tier.'
                  : 'You are currently on the FREE plan.'}
              </p>

              <div className={`flex justify-between items-end border-t pt-4 ${isPlanExpired ? 'border-slate-200' : 'border-white/15'}`}>
                <div>
                  <p className={`text-[11px] uppercase tracking-wider font-semibold ${
                    isPlanExpired ? 'text-amber-700' : 'text-[#8DB4C9]'
                  }`}>
                    {isPlanExpired ? 'Expired On' : isPremium ? 'Next Billing' : 'Status'}
                  </p>
                  <p className="font-bold text-sm">
                    {profile?.subscribedUntil
                      ? new Date(profile.subscribedUntil).toLocaleDateString()
                      : isPremium
                      ? 'Lifetime'
                      : 'Free Tier'}
                  </p>
                </div>
                <button
                  onClick={() => navigate('/learn/pricing')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                    isPlanExpired
                      ? 'bg-[#16325C] hover:bg-[#0F2445] text-white'
                      : 'bg-white hover:bg-[#EAF1F6] text-[#16325C]'
                  }`}
                >
                  <span>{isPremium ? 'Manage Plan' : isPlanExpired ? 'Renew Plan' : 'Upgrade to Pro'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Academic Stats & Real-Time History */}
        <div className="lg:col-span-2 space-y-6">

          <ExamCountdownCard
            examGoal={profile?.examGoal || 'JEE Mains'}
            targetExamDate={profile?.targetExamDate}
            daysRemaining={profile?.daysRemaining}
            compact
            onDateUpdated={(newDate, newDays) => {
              setProfile(prev => prev ? { ...prev, targetExamDate: newDate, daysRemaining: newDays } : prev);
            }}
            onActivateCrashMode={() => navigate('/learn/syllabus')}
          />

          {/* Real-Time Academic Stats (Editorial Left-Aligned KPI Cards) */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#DCE5EC] shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-slate-600">Tests Taken</span>
                <div className="w-8 h-8 bg-[#EAF1F6] rounded-lg flex items-center justify-center border border-[#C9DAE6] shrink-0">
                  <CheckCircle className="w-4 h-4 text-[#16325C]" />
                </div>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#16325C] tabular-nums">{profile?.totalTestsTaken ?? 0}</p>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">Mock assessments</p>
              </div>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#DCE5EC] shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-slate-600">Avg Accuracy</span>
                <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center border border-emerald-200 shrink-0">
                  <Target className="w-4 h-4 text-emerald-600" />
                </div>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#16325C] tabular-nums">{(profile?.averageAccuracy ?? 0).toFixed(1)}%</p>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">Overall precision</p>
              </div>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#DCE5EC] shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-slate-600">Study Time</span>
                <div className="w-8 h-8 bg-[#EAF1F6] rounded-lg flex items-center justify-center border border-[#C9DAE6] shrink-0">
                  <Clock className="w-4 h-4 text-[#4A7B9D]" />
                </div>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#16325C] tabular-nums">
                  {profile?.studyTimeFormatted || (profile?.studyMinutes ? `${profile.studyMinutes}m` : `${profile?.studyHours ?? 0}h`)}
                </p>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">Logged focus time</p>
              </div>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#DCE5EC] shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-slate-600 whitespace-nowrap">Global Rank</span>
                <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center border border-amber-200 shrink-0">
                  <Award className="w-4 h-4 text-amber-600" />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-2xl font-extrabold text-[#16325C] tabular-nums">
                    {profile?.globalRank ?? 'Unranked'}
                  </p>
                  {isPremium && profile?.globalRank && profile.globalRank !== 'Unranked' && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300">
                      PRO
                    </span>
                  )}
                </div>
                <p className={`text-[11px] font-semibold mt-0.5 ${!profile?.globalRank || profile.globalRank === 'Unranked' ? 'text-slate-500' : 'text-emerald-600'}`}>
                  {!profile?.globalRank || profile.globalRank === 'Unranked' ? 'Earn XP to qualify' : 'Monthly XP standing'}
                </p>
              </div>
            </div>
          </div>

          <CompetitiveAnalyticsCard examGoal={profile?.examGoal || ''} testsTaken={profile?.totalTestsTaken || 0} />

          <AdvancedAnalyticsWidget isPremium={isPremium} testsTaken={profile?.totalTestsTaken || 0} examGoal={profile?.examGoal || ''} />

            {/* Payment & Transaction History Table */}
          <div className="bg-white rounded-2xl border border-[#DCE5EC] shadow-xs overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[#DCE5EC] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#EAF1F6] border border-[#C9DAE6] rounded-xl flex items-center justify-center shrink-0">
                  <CreditCard className="w-4 h-4 text-[#16325C]" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-[#16325C]">Transaction History</h3>
                  <p className="text-xs text-slate-600 font-medium">Real-time payment records & Razorpay receipts</p>
                </div>
              </div>

              <button
                onClick={() => navigate('/learn/pricing')}
                className="text-xs font-bold text-[#16325C] hover:bg-[#DCE9F1] bg-[#EAF1F6] px-3.5 py-2 rounded-xl border border-[#C9DAE6] transition-colors cursor-pointer"
              >
                Upgrade / View Plans
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F4F7FA] border-b border-[#DCE5EC] text-xs font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-6">Transaction ID</th>
                    <th className="py-3.5 px-6">Date</th>
                    <th className="py-3.5 px-6">Plan</th>
                    <th className="py-3.5 px-6">Amount</th>
                    <th className="py-3.5 px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="text-sm divide-y divide-slate-100">
                  {transactions.map((txn, index) => (
                    <tr key={index} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6 font-semibold text-slate-900 font-mono text-xs">{txn.id}</td>
                      <td className="py-4 px-6 text-slate-600 font-medium">{new Date(txn.date).toLocaleDateString()}</td>
                      <td className="py-4 px-6 text-slate-700 font-semibold">{txn.plan}</td>
                      <td className="py-4 px-6 font-extrabold text-slate-900">₹{txn.amount ? txn.amount.toFixed(2) : '0.00'}</td>
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${
                          txn.status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}>
                          {txn.status}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {transactions.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400 font-medium">
                        No transactions found. Upgrade your plan to view billing receipts.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
