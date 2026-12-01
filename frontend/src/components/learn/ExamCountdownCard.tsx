import { useState } from 'react';
import { CalendarClock, Flame, Check, Loader2, Pencil, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { learnApi, invalidateLearnProfileCache } from '../../lib/learn-api';
import { hasAuthToken } from '../../lib/lockerStorage';

interface ExamCountdownCardProps {
  examGoal: string;
  targetExamDate?: string | null;
  daysRemaining?: number | null;
  onDateUpdated?: (newDate: string | null, daysRemaining: number | null) => void;
  onActivateCrashMode?: () => void;
  crashModeActive?: boolean;
  compact?: boolean;
}

function computeLocalDays(isoDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${isoDate}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function ExamCountdownCard({
  examGoal,
  targetExamDate,
  daysRemaining,
  onDateUpdated,
  onActivateCrashMode,
  crashModeActive = false,
  compact = false,
}: ExamCountdownCardProps) {
  const [editing, setEditing] = useState(false);
  const [dateInput, setDateInput] = useState<string>(() => {
    if (targetExamDate) return String(targetExamDate).slice(0, 10);
    return localStorage.getItem('learn_target_exam_date') || '';
  });
  const [saving, setSaving] = useState(false);

  const effectiveDate = targetExamDate
    ? String(targetExamDate).slice(0, 10)
    : localStorage.getItem('learn_target_exam_date') || null;
  const effectiveDays =
    typeof daysRemaining === 'number'
      ? daysRemaining
      : effectiveDate
      ? computeLocalDays(effectiveDate)
      : null;

  const isUrgentWindow = effectiveDays !== null && effectiveDays >= 0 && effectiveDays <= 45;

  const handleSave = async (nextDate: string | null) => {
    setSaving(true);
    try {
      if (hasAuthToken()) {
        const res = await learnApi.put('/profile/exam-date', { targetExamDate: nextDate });
        invalidateLearnProfileCache();
        const serverDate = res.data?.targetExamDate ? String(res.data.targetExamDate).slice(0, 10) : null;
        const serverDays = typeof res.data?.daysRemaining === 'number' ? res.data.daysRemaining : null;
        if (serverDate) localStorage.setItem('learn_target_exam_date', serverDate);
        else localStorage.removeItem('learn_target_exam_date');
        onDateUpdated?.(serverDate, serverDays);
      } else {
        if (nextDate) localStorage.setItem('learn_target_exam_date', nextDate);
        else localStorage.removeItem('learn_target_exam_date');
        onDateUpdated?.(nextDate, nextDate ? computeLocalDays(nextDate) : null);
      }
      setEditing(false);
      toast.success(nextDate ? 'Exam target date saved!' : 'Exam date cleared');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Unable to save exam target date');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border p-4 transition-all ${
        isUrgentWindow
          ? 'bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 border-rose-200 shadow-xs'
          : 'bg-white border-slate-200 shadow-xs'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isUrgentWindow ? 'bg-rose-600 text-white' : 'bg-[#EAF1F6] text-[#16325C] border border-[#C9DAE6]'
            }`}
          >
            {isUrgentWindow ? <Flame className="w-5 h-5" /> : <CalendarClock className="w-5 h-5 text-[#4A7B9D]" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className={`text-sm font-extrabold ${isUrgentWindow ? 'text-rose-950' : 'text-[#16325C]'}`}>
                {effectiveDays === null
                  ? `Set Your ${examGoal} Exam Date`
                  : effectiveDays > 0
                  ? `${effectiveDays} Day${effectiveDays === 1 ? '' : 's'} to ${examGoal}`
                  : effectiveDays === 0
                  ? `Exam Day Today — Stay Calm!`
                  : `Target Date Passed (${Math.abs(effectiveDays)}d ago)`}
              </h3>
              {isUrgentWindow && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-600 text-white">
                  Final Sprint ≤45d
                </span>
              )}
            </div>
            <p className={`text-xs mt-0.5 ${isUrgentWindow ? 'text-rose-800' : 'text-slate-500'}`}>
              {effectiveDate
                ? `Target date: ${new Date(`${effectiveDate}T00:00:00`).toLocaleDateString()}${
                    isUrgentWindow ? ' • Switch on Final Sprint to focus strictly on incomplete Tier-1 chapters.' : ''
                  }`
                : 'Track your daily countdown and unlock Final Sprint high-ROI crash filtering.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {!editing ? (
            <>
              {onActivateCrashMode && (effectiveDays === null || effectiveDays <= 45) && !compact && (
                <button
                  type="button"
                  onClick={onActivateCrashMode}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors ${
                    crashModeActive
                      ? 'bg-rose-600 text-white shadow-xs'
                      : isUrgentWindow
                      ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs'
                      : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  {crashModeActive ? 'Exit Crash Filter' : 'Final Sprint (Tier-1 Only)'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setDateInput(effectiveDate || '');
                  setEditing(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors"
              >
                <Pencil className="w-3 h-3" />
                {effectiveDate ? 'Change Date' : 'Set Date'}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200">
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="text-xs font-semibold text-slate-800 px-2 py-1 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                disabled={saving || !dateInput}
                onClick={() => handleSave(dateInput || null)}
                className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
                title="Save exam date"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              </button>
              {effectiveDate && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave(null)}
                  className="px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50 rounded-lg"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-2 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
            </div>
          )}
          {compact && isUrgentWindow && onActivateCrashMode && (
            <button
              type="button"
              onClick={onActivateCrashMode}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-700 hover:text-rose-900"
            >
              Open Final Sprint <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
