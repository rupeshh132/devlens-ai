import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { authApi } from '../../features/auth/services/auth.api';
import { getRecentActivities } from '../../features/auth/services/activity.api';
import type { ActivityDto } from '../../features/auth/services/activity.api';
import { useDevPremium } from '@/hooks/useDevPremium';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CardsGridSkeleton } from '@/components/ui/PageSkeletons';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import {
  Trophy,
  Medal,
  Star,
  Activity,
  History,
  BookOpen,
  Mic,
  FileText,
  Edit2,
  Award,
  FolderGit2,
  GraduationCap,
  Crown,
  CheckCircle2,
  Lock,
  ArrowRight,
  Zap,
  ShieldCheck,
} from 'lucide-react';

interface CertificateSummary {
  id: string;
  certificateType?: 'COURSE_COMPLETION' | 'VIRTUAL_INTERNSHIP';
  issuedAt: string;
  course?: { id: string; title: string };
}

interface ProfileMetrics {
  suitePoints: number;
  academyPoints: number;
  focusFails: number;
  enrolledCount: number;
  totalRepositories: number;
  completedAnalyses: number;
  averageScore: number | null;
  certificates: CertificateSummary[];
  rawBadges: string[];
}

const LEVELS = [
  { name: 'Explorer', minXp: 0, nextXp: 50, nextName: 'Novice' },
  { name: 'Novice', minXp: 50, nextXp: 100, nextName: 'Rising Star' },
  { name: 'Rising Star', minXp: 100, nextXp: 250, nextName: 'Pro Developer' },
  { name: 'Pro Developer', minXp: 250, nextXp: 500, nextName: 'Elite Hacker' },
  { name: 'Elite Hacker', minXp: 500, nextXp: 500, nextName: 'Max Tier' },
];

function getLevelInfo(totalXp: number) {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (totalXp >= lvl.minXp) {
      current = lvl;
    }
  }
  const span = Math.max(1, current.nextXp - current.minXp);
  const progressPct =
    current.nextXp === current.minXp
      ? 100
      : Math.min(100, Math.round(((totalXp - current.minXp) / span) * 100));
  return { ...current, progressPct };
}

function getActivityRoute(type: ActivityDto['type'], title: string): string {
  if (type === 'certificate') return '/certificates';
  if (type === 'course') return '/courses';
  if (type === 'interview') return '/interview';
  if (type === 'roadmap') return '/roadmap';
  if (type === 'resume') return '/resume';
  if (title.toLowerCase().includes('repository scan')) return '/repositories';
  return '/skill-gap';
}

export const UserProfile: React.FC = () => {
  const { user } = useAuth();
  const { isDevPro } = useDevPremium();
  const queryClient = useQueryClient();

  const [activities, setActivities] = useState<ActivityDto[]>([]);
  const [metrics, setMetrics] = useState<ProfileMetrics>({
    suitePoints: user?.points || 0,
    academyPoints: 0,
    focusFails: 0,
    enrolledCount: 0,
    totalRepositories: 0,
    completedAnalyses: 0,
    averageScore: null,
    certificates: [],
    rawBadges: [],
  });
  const [freshIdentity, setFreshIdentity] = useState<{
    firstName?: string;
    lastName?: string;
    fullName?: string;
    email?: string;
  }>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ firstName: '', lastName: '', newPassword: '' });
  const [saving, setSaving] = useState(false);

  const loadProfileData = useCallback(async () => {
    try {
      const [userRes, gamifRes, enrollRes, certRes, dashRes, actRes] = await Promise.allSettled([
        authApi.getCurrentUser(),
        api.get('/gamification/profile'),
        api.get('/courses/enrollments/my'),
        api.get('/certificates'),
        api.get('/dashboard/summary'),
        getRecentActivities(),
      ]);

      let parsedBadges: string[] = [];
      let suitePoints = user?.points || 0;

      if (userRes.status === 'fulfilled' && userRes.value) {
        const u = userRes.value;
        suitePoints = u.points || 0;
        setFreshIdentity({
          firstName: u.firstName,
          lastName: u.lastName,
          fullName: u.fullName,
          email: u.email,
        });
        setEditForm({
          firstName: u.firstName || '',
          lastName: u.lastName || '',
          newPassword: '',
        });
        if (u.badges) {
          try {
            const arr = JSON.parse(u.badges);
            if (Array.isArray(arr)) parsedBadges = arr;
          } catch {
            // ignore invalid JSON
          }
        }
      }

      const academyPoints =
        gamifRes.status === 'fulfilled' ? Number(gamifRes.value?.data?.totalPoints || 0) : 0;
      const focusFails =
        gamifRes.status === 'fulfilled' ? Number(gamifRes.value?.data?.focusFails || 0) : 0;

      const enrolledCount =
        enrollRes.status === 'fulfilled' && Array.isArray(enrollRes.value?.data)
          ? enrollRes.value.data.length
          : 0;

      const certificates: CertificateSummary[] =
        certRes.status === 'fulfilled' && Array.isArray(certRes.value?.data)
          ? certRes.value.data
          : [];

      const totalRepositories =
        dashRes.status === 'fulfilled' ? Number(dashRes.value?.data?.totalRepositories || 0) : 0;
      const completedAnalyses =
        dashRes.status === 'fulfilled' ? Number(dashRes.value?.data?.completedAnalyses || 0) : 0;
      const averageScore =
        dashRes.status === 'fulfilled' && dashRes.value?.data?.averageScore != null
          ? Number(dashRes.value.data.averageScore)
          : null;

      let fetchedActivities: ActivityDto[] =
        actRes.status === 'fulfilled' && Array.isArray(actRes.value) ? actRes.value : [];

      // Ensure issued certificates appear in timeline even before backend cache/restart updates /user/activities
      const existingIds = new Set(fetchedActivities.map((a) => a.id));
      const certActivities: ActivityDto[] = certificates
        .filter((c) => !existingIds.has(c.id))
        .map((c) => ({
          id: c.id,
          type: 'certificate',
          title: `${
            c.certificateType === 'VIRTUAL_INTERNSHIP'
              ? 'Virtual Internship Earned: '
              : 'Course Certificate Earned: '
          }${c.course?.title || 'Career Track'}`,
          date: new Date(c.issuedAt).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
        }));

      if (certActivities.length > 0) {
        fetchedActivities = [...certActivities, ...fetchedActivities].slice(0, 12);
      }

      setActivities(fetchedActivities);
      setMetrics({
        suitePoints,
        academyPoints,
        focusFails,
        enrolledCount,
        totalRepositories,
        completedAnalyses,
        averageScore,
        certificates,
        rawBadges: parsedBadges,
      });
    } finally {
      setIsLoading(false);
    }
  }, [user?.points]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  useEffect(() => {
    if (user && !freshIdentity.email) {
      setEditForm({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        newPassword: '',
      });
    }
  }, [user, freshIdentity.email]);

  const handleUpdateProfile = async () => {
    setSaving(true);
    try {
      const payload: { firstName: string; lastName: string; newPassword?: string } = {
        firstName: editForm.firstName.trim(),
        lastName: editForm.lastName.trim(),
      };
      if (editForm.newPassword.trim()) {
        if (editForm.newPassword.length < 6) {
          toast.error('Password must be at least 6 characters.');
          setSaving(false);
          return;
        }
        payload.newPassword = editForm.newPassword;
      }
      await api.put('/users/profile', payload);
      await queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      await loadProfileData();
      toast.success('Profile updated successfully!');
      setIsEditOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const displayFirstName = freshIdentity.firstName ?? user?.firstName ?? '';
  const displayLastName = freshIdentity.lastName ?? user?.lastName ?? '';
  const displayEmail = freshIdentity.email ?? user?.email ?? '';
  const displayFullName =
    [displayFirstName, displayLastName].filter(Boolean).join(' ').trim() ||
    freshIdentity.fullName ||
    user?.fullName ||
    displayEmail.split('@')[0] ||
    'Developer';

  const initials = displayFullName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const totalXp = metrics.suitePoints + metrics.academyPoints;
  const level = getLevelInfo(totalXp);

  const milestones = useMemo(() => {
    const hasRepoScan =
      metrics.totalRepositories > 0 ||
      metrics.completedAnalyses > 0 ||
      activities.some((a) => a.title.toLowerCase().includes('repository'));
    const hasInterviewOrResume = activities.some(
      (a) => a.type === 'interview' || a.type === 'resume'
    );

    return [
      {
        id: 'track-explorer',
        title: 'Track Explorer',
        requirement: 'Enroll in a Career Track',
        unlocked: metrics.enrolledCount > 0,
      },
      {
        id: 'certified',
        title: 'Verified Credential',
        requirement: 'Earn 1st Certificate',
        unlocked: metrics.certificates.length > 0,
      },
      {
        id: 'code-auditor',
        title: 'Codebase Auditor',
        requirement: 'Connect & scan a GitHub Repo',
        unlocked: hasRepoScan,
      },
      {
        id: 'novice',
        title: 'Novice Builder',
        requirement: 'Reach 50 combined XP',
        unlocked: totalXp >= 50 || metrics.rawBadges.includes('Novice'),
      },
      {
        id: 'rising-star',
        title: 'Rising Star',
        requirement: 'Reach 100 combined XP',
        unlocked: totalXp >= 100 || metrics.rawBadges.includes('Rising Star'),
      },
      {
        id: 'career-ready',
        title: 'Interview & Resume Ready',
        requirement: 'Upload Resume or Mock Interview',
        unlocked: hasInterviewOrResume || totalXp >= 250 || metrics.rawBadges.includes('Pro Developer'),
      },
    ];
  }, [metrics, activities, totalXp]);

  const unlockedCount = milestones.filter((m) => m.unlocked).length;

  const getActivityIcon = (type: ActivityDto['type']) => {
    switch (type) {
      case 'interview':
        return { Icon: Mic, style: 'bg-blue-50 text-blue-600 border-blue-200' };
      case 'roadmap':
        return { Icon: BookOpen, style: 'bg-emerald-50 text-emerald-600 border-emerald-200' };
      case 'analysis':
        return { Icon: Activity, style: 'bg-indigo-50 text-indigo-600 border-indigo-200' };
      case 'resume':
        return { Icon: FileText, style: 'bg-amber-50 text-amber-600 border-amber-200' };
      case 'course':
        return { Icon: GraduationCap, style: 'bg-slate-100 text-[#142D55] border-slate-200' };
      case 'certificate':
        return { Icon: Award, style: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      default:
        return { Icon: History, style: 'bg-slate-100 text-slate-600 border-slate-200' };
    }
  };

  if (isLoading) {
    return <CardsGridSkeleton count={3} columns={3} />;
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#142D55] tracking-tight">
            Developer Profile &amp; Progress
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track your combined Suite + Academy XP, verified credentials, milestones, and activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/certificates"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#142D55]/40 text-xs font-bold text-[#142D55] transition-colors"
          >
            <Award className="w-3.5 h-3.5 text-amber-600" />
            My Certificates ({metrics.certificates.length})
          </Link>
          <Link
            to="/dev-pricing"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
              isDevPro
                ? 'bg-amber-50 border border-amber-200 text-amber-800'
                : 'bg-[#142D55] text-white hover:bg-[#1C3C6E]'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            {isDevPro ? 'Dev Pro Active' : 'Upgrade to Dev Pro'}
          </Link>
        </div>
      </div>

      {/* Top Grid: Identity + Combined XP | Portfolio Stats & Badges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Identity & XP Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[#142D55] text-white font-bold text-base flex items-center justify-center shrink-0">
                {initials || 'DP'}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-[#142D55] truncate">{displayFullName}</h2>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                      isDevPro
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {isDevPro ? 'Dev Pro' : 'Free Tier'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">{displayEmail}</p>
              </div>
            </div>

            <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2.5 rounded-lg border-slate-200 text-xs font-semibold text-slate-700 hover:text-[#142D55] shrink-0 cursor-pointer"
                >
                  <Edit2 className="h-3.5 w-3.5 mr-1.5" />
                  Edit
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Edit Developer Profile</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>First Name</Label>
                      <Input
                        value={editForm.firstName}
                        onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                        placeholder="First Name"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Last Name</Label>
                      <Input
                        value={editForm.lastName}
                        onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                        placeholder="Last Name"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>New Password (Optional)</Label>
                    <Input
                      type="password"
                      value={editForm.newPassword}
                      onChange={(e) => setEditForm({ ...editForm, newPassword: e.target.value })}
                      placeholder="Leave blank to keep unchanged"
                    />
                  </div>
                  <Button
                    onClick={handleUpdateProfile}
                    className="w-full bg-[#142D55] hover:bg-[#1C3C6E] text-white cursor-pointer"
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Combined XP & Level Progress */}
          <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-coral/15 text-brand-coral flex items-center justify-center">
                  <Star className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Combined Experience
                  </p>
                  <p className="text-2xl font-extrabold text-[#142D55] leading-none mt-0.5">
                    {totalXp} <span className="text-xs font-bold text-slate-500">XP</span>
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#142D55] text-white text-[11px] font-bold">
                  <Zap className="w-3 h-3 text-amber-300" />
                  {level.name}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#142D55] to-brand-coral transition-all duration-500"
                  style={{ width: `${level.progressPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>
                  Suite: <strong className="text-slate-700">{metrics.suitePoints} XP</strong> · Academy:{' '}
                  <strong className="text-slate-700">{metrics.academyPoints} XP</strong>
                </span>
                <span>
                  {totalXp >= 500 ? 'Max Rank' : `${Math.max(0, level.nextXp - totalXp)} XP to ${level.nextName}`}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Portfolio Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Link
              to="/courses"
              className="rounded-xl border border-slate-200 hover:border-[#142D55]/40 p-3 text-center transition-colors bg-white"
            >
              <GraduationCap className="w-4 h-4 text-[#142D55] mx-auto mb-1" />
              <p className="text-lg font-extrabold text-[#142D55] leading-none">{metrics.enrolledCount}</p>
              <p className="text-[11px] text-slate-500 mt-1">Tracks</p>
            </Link>

            <Link
              to="/certificates"
              className="rounded-xl border border-slate-200 hover:border-emerald-300 p-3 text-center transition-colors bg-white"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
              <p className="text-lg font-extrabold text-[#142D55] leading-none">{metrics.certificates.length}</p>
              <p className="text-[11px] text-slate-500 mt-1">Certificates</p>
            </Link>

            <Link
              to="/repositories"
              className="rounded-xl border border-slate-200 hover:border-[#142D55]/40 p-3 text-center transition-colors bg-white"
            >
              <FolderGit2 className="w-4 h-4 text-blue-600 mx-auto mb-1" />
              <p className="text-lg font-extrabold text-[#142D55] leading-none">{metrics.totalRepositories}</p>
              <p className="text-[11px] text-slate-500 mt-1">
                {metrics.averageScore != null ? `Repos (${metrics.averageScore})` : 'Repos'}
              </p>
            </Link>
          </div>
        </div>

        {/* Milestones & Badges Card */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Medal className="h-5 w-5 text-amber-500" />
              <h2 className="text-lg font-bold text-[#142D55]">Developer Badges &amp; Milestones</h2>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-[#142D55]">
              {unlockedCount} / {milestones.length} Unlocked
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {milestones.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl border p-3.5 transition-all flex flex-col justify-between gap-2 ${
                  m.unlocked
                    ? 'bg-emerald-50/60 border-emerald-200'
                    : 'bg-slate-50/70 border-slate-200/80 opacity-80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      m.unlocked ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {m.unlocked ? <Trophy className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      m.unlocked
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200/70 text-slate-500'
                    }`}
                  >
                    {m.unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                </div>

                <div>
                  <p className="text-xs font-bold text-[#142D55]">{m.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{m.requirement}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>Earn XP via Code Audits (+25), Mock Interviews (+30), Resumes (+20), Modules (+10) &amp; Capstones (+100).</span>
            <Link to="/leaderboard" className="font-bold text-[#142D55] hover:text-brand-coral inline-flex items-center gap-1">
              View Leaderboard <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Unified Recent Activity Timeline */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[#142D55]" />
            <h2 className="text-lg font-bold text-[#142D55]">Recent Activity</h2>
          </div>
          {activities.length > 0 && (
            <span className="text-xs text-slate-400 font-medium">
              Latest {activities.length} actions across Suite &amp; Academy
            </span>
          )}
        </div>

        {activities.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-10 px-4 text-center space-y-3">
            <p className="text-sm font-semibold text-[#142D55]">No activity recorded yet</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Start an Academy track, analyze a GitHub repository, upload your resume, or practice a technical mock interview to build your timeline.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Link
                to="/courses"
                className="px-3.5 py-1.5 rounded-lg bg-[#142D55] text-white text-xs font-bold hover:bg-[#1C3C6E]"
              >
                Open Academy
              </Link>
              <Link
                to="/repositories"
                className="px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50"
              >
                Scan Repository
              </Link>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {activities.map((item, index) => {
              const { Icon, style } = getActivityIcon(item.type);
              const targetRoute = getActivityRoute(item.type, item.title);
              return (
                <Link
                  key={item.id || index}
                  to={targetRoute}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-4 hover:bg-slate-50/80 px-2 -mx-2 rounded-xl transition-colors group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${style}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#142D55] truncate group-hover:text-blue-700">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">{item.date}</p>
                    </div>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-slate-300 group-hover:text-[#142D55] shrink-0 transition-colors" />
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
