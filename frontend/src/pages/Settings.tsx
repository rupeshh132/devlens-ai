import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { authApi } from '@/features/auth/services/auth.api';
import { useDevPremium } from '@/hooks/useDevPremium';
import { CardsGridSkeleton } from '@/components/ui/PageSkeletons';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  User,
  Lock,
  Crown,
  LogOut,
  Trash2,
  ShieldCheck,
  Award,
  GraduationCap,
  Eye,
  EyeOff,
  Check,
  ArrowRight,
  HelpCircle,
  Settings as SettingsIcon,
  Sun,
  AlertCircle,
} from 'lucide-react';

export function Settings() {
  const { user, logout } = useAuth();
  const { isDevPro } = useDevPremium();
  const queryClient = useQueryClient();

  const [loading, setLoading] = useState(true);
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [savedIdentity, setSavedIdentity] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
  });
  const [email, setEmail] = useState(user?.email || '');
  const [role, setRole] = useState(user?.role || 'USER');

  const [identityError, setIdentityError] = useState('');
  const [identitySavedMsg, setIdentitySavedMsg] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSavedMsg, setPasswordSavedMsg] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [enrolledCount, setEnrolledCount] = useState(0);
  const [certificatesCount, setCertificatesCount] = useState(0);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      authApi.getCurrentUser(),
      api.get('/courses/enrollments/my'),
      api.get('/certificates'),
    ])
      .then(([userRes, enrollRes, certRes]) => {
        if (!active) return;

        if (userRes.status === 'fulfilled' && userRes.value) {
          const u = userRes.value;
          const nextFirst = u.firstName || '';
          const nextLast = u.lastName || '';
          setFirstName(nextFirst);
          setLastName(nextLast);
          setSavedIdentity({ firstName: nextFirst, lastName: nextLast });
          setEmail(u.email || '');
          setRole(u.role || 'USER');
          queryClient.setQueryData(['currentUser'], u);
        }

        if (enrollRes.status === 'fulfilled' && Array.isArray(enrollRes.value?.data)) {
          setEnrolledCount(enrollRes.value.data.length);
        }
        if (certRes.status === 'fulfilled' && Array.isArray(certRes.value?.data)) {
          setCertificatesCount(certRes.value.data.length);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [queryClient]);

  const cleanFirst = firstName.trim();
  const cleanLast = lastName.trim();
  const isIdentityDirty =
    cleanFirst !== savedIdentity.firstName.trim() ||
    cleanLast !== savedIdentity.lastName.trim();

  const certificatePreviewName =
    [cleanFirst, cleanLast].filter(Boolean).join(' ') ||
    email.split('@')[0] ||
    'Developer';

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    setIdentityError('');
    setIdentitySavedMsg('');

    if (cleanFirst.length < 2 || cleanFirst.length > 50) {
      setIdentityError('First name must be between 2 and 50 characters.');
      return;
    }
    if (cleanLast.length > 50) {
      setIdentityError('Last name must be 50 characters or fewer.');
      return;
    }
    if (!isIdentityDirty) {
      setIdentitySavedMsg('Account details are already up to date.');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await api.put('/users/profile', {
        firstName: cleanFirst,
        lastName: cleanLast,
      });
      const updatedUser = res.data?.data || res.data;
      if (updatedUser && updatedUser.email) {
        setFirstName(updatedUser.firstName ?? cleanFirst);
        setLastName(updatedUser.lastName ?? cleanLast);
        setSavedIdentity({
          firstName: updatedUser.firstName ?? cleanFirst,
          lastName: updatedUser.lastName ?? cleanLast,
        });
        queryClient.setQueryData(['currentUser'], updatedUser);
      } else {
        setSavedIdentity({ firstName: cleanFirst, lastName: cleanLast });
        await queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      }
      setIdentitySavedMsg('Account details saved successfully.');
      toast.success('Account details updated.');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to update account details.');
      setIdentityError(msg);
      toast.error(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSavedMsg('');

    if (!newPassword.trim() || newPassword.length < 6) {
      setPasswordError('New password must be at least 6 non-space characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await api.put('/users/profile', {
        newPassword,
      });
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSavedMsg('Password updated successfully.');
      toast.success('Password updated successfully.');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to update password.');
      setPasswordError(msg);
      toast.error(msg);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      toast.error('Type DELETE to confirm account deletion.');
      return;
    }
    setDeletingAccount(true);
    try {
      await api.delete('/users/me');
      toast.success('Account deleted successfully.');
      setDeleteDialogOpen(false);
      logout();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete account.'));
      setDeletingAccount(false);
    }
  };

  if (loading) {
    return <CardsGridSkeleton count={3} columns={2} />;
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#142D55] tracking-tight">
            Account Settings
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Update your identity, security credentials, subscription plan, and session preferences.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/profile"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white border border-slate-200 hover:border-[#142D55]/40 text-xs font-bold text-[#142D55] transition-colors"
          >
            <User className="w-3.5 h-3.5" />
            View Profile &amp; XP
          </Link>
          {role === 'ADMIN' && (
            <Link
              to="/admin/courses"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#142D55] hover:bg-[#1C3C6E] text-white text-xs font-bold transition-colors"
            >
              <SettingsIcon className="w-3.5 h-3.5" />
              Open Admin Panel
            </Link>
          )}
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Account Identity + Security */}
        <div className="lg:col-span-7 space-y-6">
          {/* Account & Identity Form */}
          <form
            onSubmit={handleSaveIdentity}
            className="bg-white border border-slate-200 rounded-lg p-6 shadow-2xs space-y-4"
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-md bg-[#142D55]/8 text-[#142D55] flex items-center justify-center">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#142D55]">Account &amp; Identity</h2>
                  <p className="text-xs text-slate-500">
                    Displayed on certificates as:{' '}
                    <strong className="text-[#142D55]">{certificatePreviewName}</strong>
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-[#142D55]">
                {role}
              </span>
            </div>

            {identityError && (
              <div className="bg-red-50 border border-red-200 px-3 py-2 rounded-md flex items-center gap-2 text-xs text-red-700 font-medium">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{identityError}</span>
              </div>
            )}
            {identitySavedMsg && !identityError && (
              <div className="bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-md flex items-center gap-2 text-xs text-emerald-700 font-medium">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{identitySavedMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="settings-first-name" className="text-xs font-semibold text-slate-600">
                  First Name
                </Label>
                <Input
                  id="settings-first-name"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    setIdentityError('');
                    setIdentitySavedMsg('');
                  }}
                  placeholder="First name"
                  required
                  minLength={2}
                  maxLength={50}
                  className="h-10 rounded-md bg-white border-slate-200 text-sm text-[#142D55]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-last-name" className="text-xs font-semibold text-slate-600">
                  Last Name
                </Label>
                <Input
                  id="settings-last-name"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    setIdentityError('');
                    setIdentitySavedMsg('');
                  }}
                  placeholder="Last name (optional)"
                  maxLength={50}
                  className="h-10 rounded-md bg-white border-slate-200 text-sm text-[#142D55]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-email" className="text-xs font-semibold text-slate-600">
                Verified Email Address
              </Label>
              <div className="relative">
                <Input
                  id="settings-email"
                  value={email}
                  readOnly
                  disabled
                  className="h-10 rounded-md bg-slate-50 border-slate-200 text-sm text-slate-600 pr-24"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  <ShieldCheck className="w-3 h-3" /> Verified
                </span>
              </div>
            </div>

            <div className="pt-1 flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-400">
                {isIdentityDirty ? 'Unsaved changes' : 'Synced with your account'}
              </span>
              <Button
                type="submit"
                disabled={savingProfile || !isIdentityDirty}
                className="bg-[#142D55] hover:bg-[#1C3C6E] text-white font-bold text-xs px-5 h-9 rounded-md cursor-pointer disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5 mr-1.5" />
                {savingProfile ? 'Saving...' : isIdentityDirty ? 'Save Account Details' : 'Saved'}
              </Button>
            </div>
          </form>

          {/* Password & Security Card */}
          <form
            onSubmit={handleUpdatePassword}
            className="bg-white border border-slate-200 rounded-lg p-6 shadow-2xs space-y-4"
          >
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-9 h-9 rounded-md bg-amber-50 text-amber-700 border border-amber-200/70 flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#142D55]">Password &amp; Security</h2>
                <p className="text-xs text-slate-500">
                  Update your password or set a login password for Google/GitHub-linked accounts.
                </p>
              </div>
            </div>

            {passwordError && (
              <div className="bg-red-50 border border-red-200 px-3 py-2 rounded-md flex items-center gap-2 text-xs text-red-700 font-medium">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}
            {passwordSavedMsg && !passwordError && (
              <div className="bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-md flex items-center gap-2 text-xs text-emerald-700 font-medium">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{passwordSavedMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="settings-new-pass" className="text-xs font-semibold text-slate-600">
                  New Password
                </Label>
                <div className="relative">
                  <Input
                    id="settings-new-pass"
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setPasswordError('');
                      setPasswordSavedMsg('');
                    }}
                    placeholder="Minimum 6 characters"
                    className="h-10 rounded-md bg-white border-slate-200 text-sm text-[#142D55] pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#142D55] cursor-pointer"
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-confirm-pass" className="text-xs font-semibold text-slate-600">
                  Confirm Password
                </Label>
                <div className="relative">
                  <Input
                    id="settings-confirm-pass"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setPasswordError('');
                      setPasswordSavedMsg('');
                    }}
                    placeholder="Re-enter new password"
                    className="h-10 rounded-md bg-white border-slate-200 text-sm text-[#142D55] pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#142D55] cursor-pointer"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-1 flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-400">
                Only changes your password — unsaved name edits above stay separate.
              </span>
              <Button
                type="submit"
                disabled={savingPassword || (!newPassword && !confirmPassword)}
                variant="outline"
                className="border-slate-300 hover:border-[#142D55] text-[#142D55] font-bold text-xs px-5 h-9 rounded-md cursor-pointer shrink-0 disabled:opacity-50"
              >
                {savingPassword ? 'Updating...' : 'Update Password'}
              </Button>
            </div>
          </form>
        </div>

        {/* Right Column: Plan & Access + Workspace + Danger Zone */}
        <div className="lg:col-span-5 space-y-6">
          {/* Subscription & Access */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-md bg-amber-50 text-amber-600 border border-amber-200/70 flex items-center justify-center">
                  <Crown className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#142D55]">Plan &amp; Access</h2>
                  <p className="text-xs text-slate-500">Your current suite &amp; academy entitlements</p>
                </div>
              </div>
              <span
                className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full border ${
                  isDevPro
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {isDevPro ? 'Dev Pro Active' : 'Free Tier'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                to="/courses"
                className="rounded-md border border-slate-200 hover:border-[#142D55]/40 p-3.5 transition-colors bg-[#FAFBFD]"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <GraduationCap className="w-3.5 h-3.5 text-[#142D55]" />
                  Tracks
                </div>
                <p className="text-xl font-extrabold text-[#142D55] mt-1">{enrolledCount}</p>
              </Link>

              <Link
                to="/certificates"
                className="rounded-md border border-slate-200 hover:border-emerald-300 p-3.5 transition-colors bg-[#FAFBFD]"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Award className="w-3.5 h-3.5 text-emerald-600" />
                  Credentials
                </div>
                <p className="text-xl font-extrabold text-[#142D55] mt-1">{certificatesCount}</p>
              </Link>
            </div>

            <Link
              to="/dev-pricing"
              className="w-full inline-flex items-center justify-center gap-2 bg-[#142D55] hover:bg-[#1C3C6E] text-white font-bold text-xs py-2.5 px-4 rounded-md transition-colors"
            >
              {isDevPro ? 'View Plan Details' : 'Upgrade to Dev Pro'}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Workspace Preferences & Support */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-9 h-9 rounded-md bg-slate-100 text-[#142D55] flex items-center justify-center">
                <Sun className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#142D55]">Workspace Preferences</h2>
                <p className="text-xs text-slate-500">Optimized editorial light workspace for code audits &amp; notes.</p>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs py-1">
              <span className="text-slate-600 font-medium">Active Theme</span>
              <span className="font-bold text-[#142D55] bg-slate-100 px-2.5 py-1 rounded-sm">
                Editorial Light
              </span>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <Link
                to="/help"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#142D55]"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Help &amp; Support Desk
              </Link>
              <Link
                to="/faq"
                className="text-xs font-bold text-[#142D55] hover:text-brand-coral"
              >
                Read FAQ →
              </Link>
            </div>
          </div>

          {/* Session & Danger Zone */}
          <div className="bg-white border border-rose-200 rounded-lg p-6 shadow-2xs space-y-4">
            <h2 className="text-base font-bold text-rose-700">Session &amp; Danger Zone</h2>

            <div className="flex items-center justify-between gap-4 py-1">
              <div>
                <p className="text-sm font-semibold text-[#142D55]">Sign Out</p>
                <p className="text-xs text-slate-500">End your current session on this browser.</p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={logout}
                className="rounded-md border-slate-200 text-xs font-bold text-[#142D55] hover:bg-slate-50 cursor-pointer shrink-0"
              >
                <LogOut className="h-3.5 w-3.5 mr-1.5" />
                Sign Out
              </Button>
            </div>

            <div className="border-t border-rose-100" />

            <div className="flex items-center justify-between gap-4 py-1">
              <div>
                <p className="text-sm font-semibold text-rose-700">Delete Account</p>
                <p className="text-xs text-slate-500">
                  Permanently remove your profile, scans, and progress.
                </p>
              </div>
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  setDeleteConfirmText('');
                  setDeleteDialogOpen(true);
                }}
                className="rounded-md text-xs font-bold cursor-pointer shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                Delete
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Safe Account Deletion Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-rose-700">Delete your PrepLens account?</DialogTitle>
            <DialogDescription>
              This action permanently disables your account and removes your repositories, resumes, and progress. Type{' '}
              <strong className="font-mono text-slate-900">DELETE</strong> below to confirm.
            </DialogDescription>
          </DialogHeader>

          <div className="py-2">
            <Input
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE to confirm"
              className="h-10 rounded-md border-rose-200 focus-visible:ring-rose-500"
            />
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deletingAccount}
              className="rounded-md text-xs font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={deletingAccount || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
              className="rounded-md text-xs font-bold cursor-pointer"
            >
              {deletingAccount ? 'Deleting...' : 'Permanently Delete Account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
