import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import {
  Trophy,
  Flame,
  AlertTriangle,
  ArrowLeft,
  Lock,
  GraduationCap,
  Award,
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  TrendingUp,
  User as UserIcon,
} from 'lucide-react';
import { getApiErrorMessage } from '@/utils/apiError';
import { DashboardWorkspaceSkeleton } from '@/components/ui/PageSkeletons';

interface LeaderboardRow {
  id: string;
  rank?: number;
  displayName?: string;
  isCurrentUser?: boolean;
  totalPoints: number;
  suitePoints?: number;
  combinedPoints?: number;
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

  const currentUserEntry = useMemo(
    () => leaderboard.find((row) => row.isCurrentUser) || null,
    [leaderboard]
  );

  const getTierName = (xp: number) => {
    if (xp >= 500) return 'Elite Hacker';
    if (xp >= 250) return 'Pro Developer';
    if (xp >= 100) return 'Rising Star';
    if (xp >= 50) return 'Novice';
    return 'Explorer';
  };

  if (loading) {
    return <DashboardWorkspaceSkeleton statCount={4} />;
  }

  if (lockedMessage) {
    return (
      <div className="w-full py-12">
        <div className="max-w-2xl mx-auto bg-card border border-border rounded-2xl p-8 text-center space-y-5 shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8 text-amber-600" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
            Academy Cohort Leaderboard Locked
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            {lockedMessage} Cohort rankings are visible exclusively to learners enrolled in PrepLens Developer Academy tracks.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold shadow-sm transition-colors"
            >
              <GraduationCap className="w-4 h-4" /> Explore Developer Academy Tracks
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const myAcademyXp = currentUserEntry?.totalPoints ?? 0;
  const mySuiteXp = currentUserEntry?.suitePoints ?? 0;
  const myCombinedXp = currentUserEntry?.combinedPoints ?? (myAcademyXp + mySuiteXp);
  const myRank = currentUserEntry?.rank ?? (leaderboard.findIndex((r) => r.isCurrentUser) + 1 || null);
  const myFocusFails = currentUserEntry?.focusFails ?? 0;

  return (
    <div className="w-full space-y-5 pb-24">
      {/* Top Bar: Breadcrumb + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Developer Academy
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl md:text-4xl font-serif tracking-tight text-brand-navy">
              Academy Cohort Leaderboard
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Top 50 enrolled developers ranked by Academy XP (modules, practice sets &amp; capstones) alongside Suite XP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/profile"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-card border border-border hover:bg-secondary text-xs font-bold text-foreground transition-colors"
          >
            <UserIcon className="w-3.5 h-3.5 text-primary" />
            View Profile &amp; Badges
          </Link>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-xs font-bold text-primary-foreground transition-colors"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Continue Learning
          </Link>
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Your Rank</p>
            <p className="text-2xl font-extrabold text-brand-navy mt-1">
              {myRank ? `#${myRank}` : 'Unranked'}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Out of {leaderboard.length} active {leaderboard.length === 1 ? 'developer' : 'developers'}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 text-amber-500" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Academy XP</p>
            <p className="text-2xl font-extrabold text-brand-navy mt-1">{myAcademyXp} XP</p>
            <p className="text-xs text-muted-foreground mt-0.5">Modules, Practice Sets &amp; Capstones</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5 text-orange-500" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Combined XP</p>
            <p className="text-2xl font-extrabold text-brand-navy mt-1">{myCombinedXp} XP</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Tier: <span className="font-semibold text-foreground">{getTierName(myCombinedXp)}</span> (Suite: {mySuiteXp} XP)
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-blue-600" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Focus Integrity</p>
            <p className="text-2xl font-extrabold text-brand-navy mt-1">
              {myFocusFails === 0 ? '100%' : `${myFocusFails} breaks`}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {myFocusFails === 0 ? 'Zero focus penalties recorded' : `${myFocusFails * 20} XP deducted (-20/break)`}
            </p>
          </div>
          <div
            className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
              myFocusFails === 0
                ? 'bg-emerald-500/10 border-emerald-500/20'
                : 'bg-rose-500/10 border-rose-500/20'
            }`}
          >
            {myFocusFails === 0 ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-rose-600" />
            )}
          </div>
        </div>
      </div>

      {/* Main Content Split: Full Leaderboard Table + XP Rules Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 bg-card border border-border rounded-2xl overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-secondary/20">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <h2 className="text-sm font-bold text-brand-navy">Top Enrolled Developers</h2>
            </div>
            <span className="text-xs text-muted-foreground">Sorted by Academy XP &bull; Focus tie-breaker</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary/30 border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-5 py-3.5 font-bold">Rank</th>
                  <th className="px-5 py-3.5 font-bold">Developer</th>
                  <th className="px-5 py-3.5 font-bold text-right">Academy XP</th>
                  <th className="px-5 py-3.5 font-bold text-right">Suite XP</th>
                  <th className="px-5 py-3.5 font-bold text-right">Total XP</th>
                  <th className="px-5 py-3.5 font-bold text-right">Focus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {leaderboard.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                      No rankings yet. Complete a module inside your course to earn XP!
                    </td>
                  </tr>
                ) : (
                  leaderboard.map((profile, index) => {
                    const name =
                      profile.displayName || profile?.user?.email?.split('@')[0] || 'Academy Developer';
                    const initials = name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p[0]?.toUpperCase() || '')
                      .join('');
                    const suiteXp = profile.suitePoints ?? 0;
                    const combinedXp = profile.combinedPoints ?? (profile.totalPoints + suiteXp);
                    const rankNum = profile.rank || index + 1;

                    return (
                      <tr
                        key={profile.id}
                        className={profile.isCurrentUser ? 'bg-primary/5 font-medium' : 'hover:bg-secondary/25'}
                      >
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-xs ${
                              rankNum === 1
                                ? 'bg-amber-400 text-slate-950'
                                : rankNum === 2
                                  ? 'bg-slate-200 text-slate-900'
                                  : rankNum === 3
                                    ? 'bg-amber-700 text-white'
                                    : 'text-slate-700 bg-secondary'
                            }`}
                          >
                            #{rankNum}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-brand-navy text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {initials || 'DL'}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-foreground flex items-center gap-2">
                                <span className="truncate">{name}</span>
                                {profile.isCurrentUser && (
                                  <span className="px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                                    You
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-muted-foreground">{getTierName(combinedXp)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5 font-bold text-foreground">
                            <Flame className="w-4 h-4 text-orange-500" />
                            {profile.totalPoints} XP
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold text-muted-foreground">
                          {suiteXp} XP
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-blue-600">
                          {combinedXp} XP
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {profile.focusFails > 0 ? (
                            <span className="inline-flex items-center gap-1 text-rose-600 bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 rounded-full text-xs font-semibold">
                              <AlertTriangle className="w-3.5 h-3.5" /> {profile.focusFails} penalties
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full text-xs font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Perfect Focus
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Sidebar: How XP Works & Tier Roadmap */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-card border border-border rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold text-brand-navy">How XP Points Work</h2>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-secondary/40 border border-border/70 space-y-1.5">
                <p className="font-bold text-foreground">Developer Academy XP (Ranks This Board)</p>
                <div className="flex justify-between text-muted-foreground">
                  <span>Complete Lesson / Video</span>
                  <span className="font-bold text-emerald-600">+10 XP</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Pass Practice Set Assessment</span>
                  <span className="font-bold text-emerald-600">+20 XP</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Capstone Project Approved</span>
                  <span className="font-bold text-emerald-600">+100 XP</span>
                </div>
                <div className="flex justify-between text-muted-foreground pt-1 border-t border-border/60">
                  <span>Strict Focus Mode Break</span>
                  <span className="font-bold text-rose-600">-20 XP</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-secondary/40 border border-border/70 space-y-1.5">
                <p className="font-bold text-foreground">Career Suite XP (Profile &amp; Total XP)</p>
                <div className="flex justify-between text-muted-foreground">
                  <span>Complete Mock Interview</span>
                  <span className="font-bold text-blue-600">+30 XP</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>GitHub Repository Code Audit</span>
                  <span className="font-bold text-blue-600">+25 XP</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Upload &amp; Analyze Resume</span>
                  <span className="font-bold text-blue-600">+20 XP</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Roadmap / Topic / Skill Gap</span>
                  <span className="font-bold text-blue-600">+15 / +5 / +10 XP</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-5 shadow-2xs space-y-3">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              <h2 className="text-sm font-bold text-brand-navy">Developer Tier Milestones</h2>
            </div>
            <div className="space-y-2 text-xs">
              {[
                { name: 'Novice', req: '50 XP', unlocked: myCombinedXp >= 50 },
                { name: 'Rising Star', req: '100 XP', unlocked: myCombinedXp >= 100 },
                { name: 'Pro Developer', req: '250 XP', unlocked: myCombinedXp >= 250 },
                { name: 'Elite Hacker', req: '500 XP', unlocked: myCombinedXp >= 500 },
              ].map((tier) => (
                <div
                  key={tier.name}
                  className="flex items-center justify-between px-3 py-2 rounded-lg border border-border/60 bg-secondary/20"
                >
                  <span className="font-semibold text-foreground">{tier.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      tier.unlocked
                        ? 'bg-emerald-500/15 text-emerald-700'
                        : 'bg-secondary text-muted-foreground'
                    }`}
                  >
                    {tier.unlocked ? `Unlocked (${tier.req})` : tier.req}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
