import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { SocialAuthButtons } from '@/features/auth/components/SocialAuthButtons';
import { TurnstileWidget, isTurnstileConfigured } from '@/components/security/TurnstileWidget';
import {
  learnApi,
  clearAllAuthSessionStorage,
  resolveLearnSubscriptionStatus,
  syncLearnSubscriptionStorage,
} from '../../../lib/learn-api';
import { getStreakData } from '../../../lib/lockerStorage';

const REMEMBERED_STUDENT_EMAIL_KEY = 'preplens_remembered_student_email';

function readRememberedStudentEmail(): string {
  try {
    return localStorage.getItem(REMEMBERED_STUDENT_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

export function LearnLogin() {
  const navigate = useNavigate();
  const initialEmail = readRememberedStudentEmail();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [rememberEmail, setRememberEmail] = useState(Boolean(initialEmail));
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(0);

  useEffect(() => {
    document.title = 'Sign In | PrepLens Learn';
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    if (isTurnstileConfigured && !turnstileToken) {
      setError('Please complete the security verification check.');
      return;
    }

    setLoading(true);

    try {
      const response = await learnApi.post(
        '/auth/login',
        { email: cleanEmail, password },
        { headers: turnstileToken ? { 'X-Turnstile-Token': turnstileToken } : undefined }
      );
      const { token, examGoal, fullName, email: userEmail } = response.data;

      clearAllAuthSessionStorage();

      localStorage.setItem('learn_token', token);
      if (examGoal) localStorage.setItem('learn_exam_goal', examGoal);
      syncLearnSubscriptionStorage(resolveLearnSubscriptionStatus(response.data));
      if (fullName) localStorage.setItem('learn_user_name', fullName);
      localStorage.setItem('learn_user_email', userEmail || cleanEmail);

      try {
        if (rememberEmail) {
          localStorage.setItem(REMEMBERED_STUDENT_EMAIL_KEY, cleanEmail);
        } else {
          localStorage.removeItem(REMEMBERED_STUDENT_EMAIL_KEY);
        }
      } catch {
        // ignore storage errors
      }

      const freshStreak = getStreakData();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('preplens_streak_updated', { detail: freshStreak }));
      }

      navigate('/learn/plan', { replace: true });
    } catch (err: any) {
      setTurnstileReset((k) => k + 1);
      const msg =
        typeof err.response?.data === 'string'
          ? err.response.data
          : err.response?.data?.message || err.response?.data?.error || 'Invalid email or password. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout portal="student">
      <div className="space-y-4">
        <div className="text-center">
          <h1 className="text-2xl sm:text-[26px] font-bold text-[#16325C] tracking-tight">
            Student Sign In
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Software developer?{' '}
            <Link to="/login" className="font-semibold text-[#16325C] hover:text-brand-coral underline underline-offset-2">
              Developer Login
            </Link>
          </p>
        </div>

        <SocialAuthButtons mode="login" portal="student" disabled={loading} onError={setError} />

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase">
            <span className="bg-white px-2.5 text-slate-400 font-semibold">Or</span>
          </div>
        </div>

        <form className="space-y-3.5" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border border-red-200 px-3 py-2 rounded-xl flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
              <p className="text-xs text-red-700 font-medium">{error}</p>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="learn-login-email" className="block text-xs font-medium text-slate-600">
              Email Address
            </label>
            <input
              id="learn-login-email"
              type="email"
              autoComplete="email"
              required
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="appearance-none block w-full h-10 px-3.5 bg-white text-[#16325C] border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16325C]/20 focus:border-[#16325C]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor="learn-login-password" className="block text-xs font-medium text-slate-600">
                Password
              </label>
              <Link
                to="/learn/forgot-password"
                className="text-xs font-semibold text-brand-coral hover:text-[#e55d4b] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="learn-login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="appearance-none block w-full h-10 pl-3.5 pr-10 bg-white text-[#16325C] border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16325C]/20 focus:border-[#16325C]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-[#16325C] cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberEmail}
              onChange={(e) => setRememberEmail(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#16325C] focus:ring-[#16325C]/25 cursor-pointer"
            />
            <span className="text-xs font-medium text-slate-600">Remember my email on this device</span>
          </label>

          <TurnstileWidget onTokenChange={setTurnstileToken} resetTrigger={turnstileReset} />

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 flex justify-center items-center rounded-full text-sm font-bold text-white bg-brand-coral hover:bg-[#e55d4b] shadow-[0_8px_20px_rgba(240,110,93,0.28)] disabled:opacity-50 transition-all cursor-pointer"
          >
            {loading ? 'Signing in...' : 'Sign in to Learn'}
          </button>
        </form>

        <div className="text-center space-y-1.5 pt-1">
          <p className="text-xs text-slate-500">
            Don&apos;t have a student account?{' '}
            <Link to="/learn/register" className="font-bold text-[#16325C] hover:text-brand-coral hover:underline">
              Create an account
            </Link>
          </p>
          <p className="text-[11px] text-slate-400">
            Or{' '}
            <Link to="/learn/syllabus" className="font-semibold text-[#4A7B9D] hover:text-[#16325C] underline underline-offset-2">
              browse Syllabus &amp; Smart PYQs as Guest →
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}
