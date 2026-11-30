import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { Trophy, Flame, AlertTriangle, ArrowLeft, Lock, GraduationCap } from 'lucide-react';
import { getApiErrorMessage } from '@/utils/apiError';

interface LeaderboardRow {
  id: string;
  rank?: number;
  displayName?: string;
  isCurrentUser?: boolean;
  totalPoints: number;
  focusFails: number;
  user?: { email?: string };
}

export function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [lockedMessage, setLockedMessage] = useState<string | null>(null);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const res = await api.get<LeaderboardRow[]>('/gamification/leaderboard');
        setLeaderboard(Array.isArray(res.data) ? res.data : []);
      } catch (error: any) {
        if (error?.response?.status === 403 || error?.response?.status === 401) {
          setLockedMessage(
            getApiErrorMessage(
              error,
              'Purchase any Developer Academy course to unlock the Academy Cohort Leaderboard.'
            )
          );
        } else {
          setLockedMessage(getApiErrorMessage(error, 'Failed to load Academy leaderboard.'));
        }
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-slate-600 mt-16 font-medium">Loading Academy Cohort Leaderboard...</div>;
  }

  if (lockedMessage) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-16 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8 text-amber-600" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Academy Cohort Leaderboard Locked
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          {lockedMessage} Cohort rankings are visible exclusively to learners enrolled in PrepLens Developer Academy tracks.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition-colors"
          >
            <GraduationCap className="w-4 h-4" /> Explore Developer Academy Tracks
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <Link
          to="/courses"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Developer Academy
        </Link>
      </div>

      <div className="text-center mb-10">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 flex items-center justify-center gap-3">
          <Trophy className="w-9 h-9 text-amber-500" />
          Academy Cohort Leaderboard
        </h1>
        <p className="text-slate-600 mt-2.5 text-base">
          Top 50 enrolled developers ranked by Academy XP (completed modules, practice assessments & approved capstones).
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
            <tr>
              <th className="px-6 py-4 font-bold">Rank</th>
              <th className="px-6 py-4 font-bold">Developer</th>
              <th className="px-6 py-4 font-bold text-right">Academy XP</th>
              <th className="px-6 py-4 font-bold text-right">Focus Fails</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                  No rankings yet. Complete a module inside your course to earn XP!
                </td>
              </tr>
            ) : (
              leaderboard.map((profile, index) => {
                const name =
                  profile.displayName || profile?.user?.email?.split('@')[0] || 'Academy Developer';
                return (
                  <tr
                    key={profile.id}
                    className={`border-t border-slate-100 ${profile.isCurrentUser ? 'bg-blue-50/60' : 'hover:bg-slate-50'}`}
                  >
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-xs ${
                          index === 0
                            ? 'bg-amber-400 text-slate-950'
                            : index === 1
                              ? 'bg-slate-200 text-slate-900'
                              : index === 2
                                ? 'bg-amber-700 text-white'
                                : 'text-slate-700 bg-slate-100'
                        }`}
                      >
                        #{profile.rank || index + 1}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900 flex items-center gap-2">
                        <span>{name}</span>
                        {profile.isCurrentUser && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                            You
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5 font-bold text-slate-900">
                        <Flame className="w-4 h-4 text-orange-500" />
                        {profile.totalPoints}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5 text-slate-600 font-medium">
                        {profile.focusFails > 0 ? (
                          <span className="inline-flex items-center gap-1 text-rose-600 text-xs font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5" /> {profile.focusFails} penalties
                          </span>
                        ) : (
                          <span className="text-emerald-600 text-xs font-semibold">Perfect Focus!</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
