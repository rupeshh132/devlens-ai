import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, ArrowRight } from 'lucide-react';
import {
  learnApi,
  clearLearnSubscriptionStorage,
  resolveLearnSubscriptionStatus,
  syncLearnSubscriptionStorage,
} from '../../../lib/learn-api';
import { getStreakData } from '../../../lib/lockerStorage';

export function LearnLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    setLoading(true);

    try {
      const response = await learnApi.post('/auth/login', { email: cleanEmail, password });
      const { token, examGoal, fullName, email: userEmail } = response.data;

      // Clear any previous student session state before storing fresh credentials
      clearLearnSubscriptionStorage();
      localStorage.removeItem('learn_user_name');
      localStorage.removeItem('learn_user_email');
      localStorage.removeItem('learn_user_phone');
      localStorage.removeItem('learn_exam_goal');
      localStorage.removeItem('learn_target_exam_date');
      localStorage.removeItem('learn_study_plan');

      localStorage.setItem('learn_token', token);
      if (examGoal) localStorage.setItem('learn_exam_goal', examGoal);
      syncLearnSubscriptionStorage(resolveLearnSubscriptionStatus(response.data));
      if (fullName) localStorage.setItem('learn_user_name', fullName);
      localStorage.setItem('learn_user_email', userEmail || cleanEmail);

      // Broadcast logged-in student's isolated streak immediately
      const freshStreak = getStreakData();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('preplens_streak_updated', { detail: freshStreak }));
      }

      navigate('/learn/plan');
    } catch (err: any) {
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
    <div className="min-h-screen bg-[#F4F7FA] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-full overflow-hidden shadow-xs border-2 border-[#8DB4C9] ring-4 ring-[#16325C]/10 bg-white flex items-center justify-center">
            <img src="/preplens-logo.jpg" alt="PrepLens Learn" className="w-full h-full object-cover rounded-full" />
          </div>
        </div>
        <h2 className="mt-5 text-center text-2xl sm:text-3xl font-extrabold text-[#16325C] tracking-tight">
          Welcome back to PrepLens Learn
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link to="/learn/register" className="font-semibold text-[#16325C] hover:text-[#4A7B9D] underline underline-offset-2">
            Create an account
          </Link>
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white rounded-2xl border border-[#DCE5EC] shadow-xs overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#16325C] via-[#4A7B9D] to-[#8DB4C9]" />
          <div className="py-7 px-5 sm:px-8">
            <form className="space-y-5" onSubmit={handleSubmit}>
              {error && (
                <div className="bg-red-50 border border-red-200 p-3.5 rounded-xl flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
                  <p className="text-sm text-red-700 font-medium">{error}</p>
                </div>
              )}

              <div>
                <label htmlFor="learn-login-email" className="block text-sm font-semibold text-slate-700">
                  Email address
                </label>
                <div className="mt-1.5">
                  <input
                    id="learn-login-email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="appearance-none block w-full px-3.5 py-2.5 bg-white text-slate-900 border border-[#DCE5EC] rounded-xl placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#8DB4C9] focus:border-[#4A7B9D] sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="learn-login-password" className="block text-sm font-semibold text-slate-700">
                  Password
                </label>
                <div className="mt-1.5 relative">
                  <input
                    id="learn-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="appearance-none block w-full pl-3.5 pr-10 py-2.5 bg-white text-slate-900 border border-[#DCE5EC] rounded-xl placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#8DB4C9] focus:border-[#4A7B9D] sm:text-sm"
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

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center items-center py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-[#16325C] hover:bg-[#0F2445] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#4A7B9D] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {loading ? 'Signing in...' : 'Sign in to Learn'}
                </button>
              </div>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between gap-3 bg-[#EAF1F6]/60 -mx-5 sm:-mx-8 -mb-7 px-5 sm:px-8 py-4">
              <div>
                <p className="text-xs font-bold text-[#16325C]">Software Developer?</p>
                <p className="text-[11px] text-slate-600">Sign in to PrepLens Repo Analyzer.</p>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center gap-1 rounded-lg text-xs font-bold bg-white hover:bg-[#EAF1F6] text-[#16325C] border border-[#C9DAE6] px-3 py-1.5 transition-colors shrink-0"
              >
                <span>Developer Login</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
