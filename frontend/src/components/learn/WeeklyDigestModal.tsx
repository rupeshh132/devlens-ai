import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer, Copy, Check, Loader2, Award, Clock, BookCheck, AlertTriangle, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { learnApi } from '../../lib/learn-api';

interface WeeklyDigestData {
  studentName: string;
  examGoal: string;
  targetExamDate?: string | null;
  daysRemaining?: number | null;
  xpPoints: number;
  studyMinutes7d: number;
  studyMinutesPrev7d: number;
  studyMinutesDelta: number;
  topicsCompleted7d: number;
  topicsCompletedTotal: number;
  testsAttempted7d: number;
  testsAttemptedPrev7d: number;
  avgAccuracy7d: number;
  avgScorePct7d: number;
  strongestSubject?: string | null;
  strongestSubjectAccuracy?: number | null;
  weakestSubject?: string | null;
  weakestSubjectAccuracy?: number | null;
  dueMistakesCount: number;
  healedMistakesCount: number;
  generatedAt?: string;
}

interface WeeklyDigestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatMins(mins: number): string {
  const safe = Math.max(0, Math.round(mins || 0));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function WeeklyDigestModal({ isOpen, onClose }: WeeklyDigestModalProps) {
  const [loading, setLoading] = useState(false);
  const [digest, setDigest] = useState<WeeklyDigestData | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      document.body.classList.remove('preplens-modal-open');
      return;
    }
    document.body.classList.add('preplens-modal-open');
    let active = true;
    setLoading(true);
    setError('');
    learnApi
      .get('/profile/weekly-digest')
      .then((res) => {
        if (active) setDigest(res.data);
      })
      .catch((err: any) => {
        if (active) setError(err?.response?.data?.message || 'Sign in cleanly to load your weekly report.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      document.body.classList.remove('preplens-modal-open');
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopySummary = async () => {
    if (!digest) return;
    const lines = [
      `PrepLens Weekly Progress Report — ${digest.studentName} (${digest.examGoal})`,
      digest.daysRemaining != null ? `Exam Countdown: ${digest.daysRemaining} days remaining` : '',
      `• Study Time (Last 7d): ${formatMins(digest.studyMinutes7d)} (${digest.studyMinutesDelta >= 0 ? '+' : ''}${digest.studyMinutesDelta}m vs prior week)`,
      `• Mock Tests (Last 7d): ${digest.testsAttempted7d} | Avg Accuracy: ${digest.avgAccuracy7d}% | Avg Score: ${digest.avgScorePct7d}%`,
      `• Syllabus Mastered: +${digest.topicsCompleted7d} topics this week (${digest.topicsCompletedTotal} total)`,
      digest.strongestSubject ? `• Strongest Subject: ${digest.strongestSubject} (${digest.strongestSubjectAccuracy}%)` : '',
      digest.weakestSubject ? `• Focus Needed: ${digest.weakestSubject} (${digest.weakestSubjectAccuracy}%)` : '',
      `• Mistake Locker: ${digest.dueMistakesCount} Due Review | ${digest.healedMistakesCount} Healed`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      toast.success('Weekly summary copied for WhatsApp / Parents!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Clipboard copy unavailable');
    }
  };

  return createPortal(
    <div className="preplens-print-root fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm print:static print:bg-white print:p-0">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto print:shadow-none print:border-0 print:max-h-none print:rounded-none">
        {/* Top Modal Controls (hidden on print) */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between gap-3 print:hidden">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-200">
              Weekly Parent & Student Digest
            </span>
            <h2 className="text-lg font-extrabold text-white">1-Page Progress Report</h2>
          </div>
          <div className="flex items-center gap-2">
            {digest && (
              <>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Text'}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-slate-900 hover:bg-indigo-50 text-xs font-extrabold transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print / Save PDF
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              aria-label="Close weekly digest"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Report Body (Prints cleanly on 1 A4 Page) */}
        <div className="p-6 sm:p-8 space-y-6 text-slate-900">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
              <p className="text-xs font-semibold">Generating 7-day study & test digest...</p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm font-semibold text-amber-900">
              {error}
            </div>
          ) : digest ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                    PrepLens Learn • 7-Day Progress Snapshot
                  </p>
                  <h3 className="text-2xl font-black text-slate-900 mt-0.5">{digest.studentName}</h3>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
                    Target Track: <span className="text-slate-800">{digest.examGoal}</span> • {digest.xpPoints} Total XP
                  </p>
                </div>
                <div className="text-right">
                  {digest.daysRemaining != null ? (
                    <div className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-extrabold text-indigo-800">
                      {digest.daysRemaining >= 0
                        ? `${digest.daysRemaining} Days to Exam`
                        : 'Target Exam Completed'}
                    </div>
                  ) : (
                    <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-600">
                      Generated {new Date().toLocaleDateString()}
                    </div>
                  )}
                </div>
              </div>

              {/* Core 4 Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase">
                    <Clock className="w-3.5 h-3.5 text-indigo-600" /> Study (7d)
                  </div>
                  <div className="text-xl font-black text-slate-900 mt-1">{formatMins(digest.studyMinutes7d)}</div>
                  <div
                    className={`text-[11px] font-bold mt-0.5 ${
                      digest.studyMinutesDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {digest.studyMinutesDelta >= 0 ? `+${digest.studyMinutesDelta}m` : `${digest.studyMinutesDelta}m`} vs prev 7d
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" /> Mocks (7d)
                  </div>
                  <div className="text-xl font-black text-slate-900 mt-1">{digest.testsAttempted7d} Papers</div>
                  <div className="text-[11px] font-semibold text-slate-600 mt-0.5">
                    Avg Accuracy: {digest.avgAccuracy7d}%
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase">
                    <BookCheck className="w-3.5 h-3.5 text-blue-600" /> Topics Done
                  </div>
                  <div className="text-xl font-black text-slate-900 mt-1">+{digest.topicsCompleted7d}</div>
                  <div className="text-[11px] font-semibold text-slate-600 mt-0.5">
                    Total Mastered: {digest.topicsCompletedTotal}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Mistake Queue
                  </div>
                  <div className="text-xl font-black text-slate-900 mt-1">{digest.dueMistakesCount} Due</div>
                  <div className="text-[11px] font-bold text-emerald-700 mt-0.5">
                    {digest.healedMistakesCount} Mistakes Healed
                  </div>
                </div>
              </div>

              {/* Subject Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                  <div className="text-[11px] font-extrabold uppercase text-emerald-800 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" /> Strongest Subject
                  </div>
                  <p className="text-base font-black text-slate-900 mt-1">
                    {digest.strongestSubject || 'Attempt 1+ full test'}
                    {digest.strongestSubjectAccuracy != null && (
                      <span className="text-emerald-700 text-sm ml-1.5">({digest.strongestSubjectAccuracy}%)</span>
                    )}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
                  <div className="text-[11px] font-extrabold uppercase text-amber-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> Top Priority Improvement
                  </div>
                  <p className="text-base font-black text-slate-900 mt-1">
                    {digest.weakestSubject || 'Consistent across sections'}
                    {digest.weakestSubjectAccuracy != null && (
                      <span className="text-rose-700 text-sm ml-1.5">({digest.weakestSubjectAccuracy}%)</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Deterministic Next Week Action Plan */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Recommended Next 7-Day Action Checklist
                </h4>
                <ul className="text-xs text-slate-700 space-y-1.5 list-disc pl-4 font-medium">
                  <li>
                    {digest.dueMistakesCount > 0
                      ? `Clear all ${digest.dueMistakesCount} due flashcards in Revision Locker → Mistake Redemption Drill.`
                      : 'Keep your Mistake Locker clear by bookmarking tricky wrong questions right after every mock.'}
                  </li>
                  <li>
                    {digest.weakestSubject
                      ? `Build a targeted 15-question Custom Mini-Test in ${digest.weakestSubject} to push accuracy above 75%.`
                      : `Attempt at least ${Math.max(2, digest.testsAttempted7d + 1)} timed mock papers this week with Pacing Coach enabled.`}
                  </li>
                  <li>
                    {digest.daysRemaining != null && digest.daysRemaining <= 45
                      ? 'Switch on Final Sprint (Tier-1 Only) in Syllabus Hub and run daily NCERT Line-Trap drills.'
                      : 'Complete 3–5 new high-weightage Tier-1 topics and log Focus Timer sessions consistently.'}
                  </li>
                </ul>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
}
