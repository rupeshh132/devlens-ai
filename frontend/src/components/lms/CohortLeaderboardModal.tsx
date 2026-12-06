import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '@/lib/api';
import { Trophy, Flame, AlertTriangle, CheckCircle2, X, Loader2, Users } from 'lucide-react';
import { getApiErrorMessage } from '@/utils/apiError';

export interface LeaderboardEntry {
  id: string;
  rank: number;
  displayName: string;
  isCurrentUser?: boolean;
  totalPoints: number;
  coursePoints?: number;
  suitePoints?: number;
  combinedPoints?: number;
  focusFails: number;
}

interface CohortLeaderboardModalProps {
  courseId?: string;
  courseTitle?: string;
  enrolledCourses?: Array<{ id: string; title: string }>;
  onClose: () => void;
}

export function CohortLeaderboardModal({
  courseId,
  courseTitle,
  enrolledCourses,
  onClose,
}: CohortLeaderboardModalProps) {
  const [selectedScope, setSelectedScope] = useState<'course' | 'academy'>(courseId ? 'course' : 'academy');
  const [filterCourseId, setFilterCourseId] = useState<string>(courseId || '');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    const fetchBoard = async () => {
      setLoading(true);
      setError(null);
      try {
        const targetCourseId = selectedScope === 'course' ? filterCourseId || courseId : undefined;
        const url = targetCourseId
          ? `/gamification/leaderboard?courseId=${encodeURIComponent(targetCourseId)}`
          : '/gamification/leaderboard';
        const res = await api.get<LeaderboardEntry[]>(url);
        if (!cancelled) {
          setEntries(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Unable to load Cohort Leaderboard.'));
          setEntries([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchBoard();
    return () => {
      cancelled = true;
    };
  }, [selectedScope, filterCourseId, courseId]);

  const modal = (
    <div
      style={{ zIndex: 9999 }}
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl border border-slate-200 max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 px-6 py-5 text-white flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Trophy className="h-6 w-6 text-amber-400" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-300">
                Developer Academy Exclusive
              </span>
              <h2 className="text-xl font-extrabold text-white mt-0.5">
                {selectedScope === 'course' && (courseTitle || filterCourseId)
                  ? `${courseTitle || 'Track'} Cohort Leaderboard`
                  : 'Academy Enrolled Developers Leaderboard'}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Ranked by verified Academy XP: Module Complete (+10), Practice Set Pass (+20), Capstone Approval (+100).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
            aria-label="Close leaderboard"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scope Switcher */}
        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            {(courseId || (enrolledCourses && enrolledCourses.length > 0)) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedScope('course');
                  if (!filterCourseId && enrolledCourses && enrolledCourses.length > 0) {
                    setFilterCourseId(enrolledCourses[0].id);
                  }
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors border ${
                  selectedScope === 'course'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Course Cohort
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedScope('academy')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors border ${
                selectedScope === 'academy'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              All Enrolled Tracks
            </button>
          </div>

          {selectedScope === 'course' && enrolledCourses && enrolledCourses.length > 1 && (
            <select
              value={filterCourseId}
              onChange={(e) => setFilterCourseId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {enrolledCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-slate-500 gap-2.5">
              <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
              <p className="text-xs font-semibold">Loading cohort rankings...</p>
            </div>
          ) : error ? (
            <div className="py-12 text-center bg-rose-50 border border-rose-200 rounded-2xl p-6 space-y-2">
              <AlertTriangle className="h-8 w-8 text-rose-500 mx-auto" />
              <p className="text-sm font-bold text-rose-800">{error}</p>
            </div>
          ) : entries.length === 0 ? (
            <div className="py-14 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 space-y-2">
              <Users className="h-8 w-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-800">No XP logged in this cohort yet</p>
              <p className="text-xs text-slate-500">
                Complete lessons or Practice Sets to claim the #1 rank on this course leaderboard!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-slate-800">Academy XP:</strong> Module (+10) &bull; Practice Set (+20) &bull; Capstone (+100) &bull; Focus Break (-20)
                </span>
                <span>
                  <strong className="text-slate-800">Suite XP:</strong> Mock Interview (+30) &bull; Repo Audit (+25) &bull; Resume (+20) &bull; Roadmap (+15/+5)
                </span>
              </div>
              <div className="border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 text-xs uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3.5 font-bold">Rank</th>
                      <th className="px-4 py-3.5 font-bold">Developer</th>
                      <th className="px-4 py-3.5 font-bold text-right">
                        {selectedScope === 'course' ? 'Track XP' : 'Academy XP'}
                      </th>
                      <th className="px-4 py-3.5 font-bold text-right">Suite XP</th>
                      <th className="px-4 py-3.5 font-bold text-right">Total XP</th>
                      <th className="px-4 py-3.5 font-bold text-right">Focus Integrity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {entries.map((entry) => {
                      const primaryXp =
                        selectedScope === 'course' ? (entry.coursePoints ?? entry.totalPoints) : entry.totalPoints;
                      const suiteXp = entry.suitePoints ?? 0;
                      const combinedXp = entry.combinedPoints ?? (entry.totalPoints + suiteXp);
                      return (
                        <tr
                          key={entry.id}
                          className={entry.isCurrentUser ? 'bg-blue-50/70 font-semibold' : 'bg-white hover:bg-slate-50/80'}
                        >
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-extrabold ${
                                entry.rank === 1
                                  ? 'bg-amber-400 text-slate-950'
                                  : entry.rank === 2
                                    ? 'bg-slate-200 text-slate-900'
                                    : entry.rank === 3
                                      ? 'bg-amber-700 text-white'
                                      : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              #{entry.rank}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <span className="text-slate-900 font-semibold">{entry.displayName}</span>
                              {entry.isCurrentUser && (
                                <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                                  You
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                              <Flame className="w-4 h-4 text-orange-500" />
                              {primaryXp} XP
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right text-xs font-semibold text-slate-600">
                            {suiteXp} XP
                          </td>
                          <td className="px-4 py-3.5 text-right text-xs font-bold text-blue-700">
                            {combinedXp} XP
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {entry.focusFails > 0 ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full">
                                <AlertTriangle className="w-3.5 h-3.5" /> {entry.focusFails} penalties
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Perfect Focus
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
