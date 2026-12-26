import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { learnApi } from '@/lib/learn-api';
import { TurnstileWidget, isTurnstileConfigured } from '@/components/security/TurnstileWidget';

export function LearnForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isDone, setIsDone] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(0);

  useEffect(() => {
    document.title = 'Forgot Password | PrepLens Learn';
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const handleRequestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid student email address.');
      return;
    }

    if (isTurnstileConfigured && !turnstileToken) {
      setError('Please complete the security verification check.');
      return;
    }

    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await learnApi.post(
        '/auth/forgot-password',
        { email: cleanEmail },
        { headers: turnstileToken ? { 'X-Turnstile-Token': turnstileToken } : undefined }
      );
      setOtp('');
      setInfoMsg(
        res.data?.message || 'If a student account exists with that email, a 6-digit reset OTP has been sent.'
      );
      setStep('reset');
      setCountdown(60);
    } catch (err: any) {
      setTurnstileReset((k) => k + 1);
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          'Unable to send reset OTP right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const cleanOtp = otp.trim();
    if (cleanOtp.length < 4) {
      setError('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      await learnApi.post('/auth/reset-password', {
        email: cleanEmail,
        otp: cleanOtp,
        newPassword,
      });
      setIsDone(true);
      window.setTimeout(() => navigate('/learn/login', { replace: true }), 1800);
    } catch (err: any) {
      setTurnstileReset((k) => k + 1);
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          'Invalid or expired OTP code. Please check your inbox and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout portal="student">
      <div className="space-y-4">
        <div className="text-center">
          <h1 className="text-2xl sm:text-[26px] font-bold text-[#16325C] tracking-tight">
            Reset Student Password
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {step === 'request'
              ? 'Enter your registered email to receive a 6-digit reset OTP.'
              : 'Enter the 6-digit OTP from your email and choose a new password.'}
          </p>
        </div>

        {isDone ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-emerald-900">Password Updated</p>
              <p className="text-xs text-emerald-800 leading-relaxed">
                Your student password has been changed. Redirecting you to Student Sign In...
              </p>
            </div>
          </div>
        ) : (
          <>
            {error && (
              <div className="bg-red-50 border border-red-200 px-3 py-2 rounded-xl flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
                <p className="text-xs text-red-700 font-medium">{error}</p>
              </div>
            )}

            {infoMsg && (
              <div className="bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                <p className="text-xs text-emerald-800 font-medium">{infoMsg}</p>
              </div>
            )}

            {step === 'request' ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div className="space-y-1">
                  <label htmlFor="learn-forgot-email" className="block text-xs font-medium text-slate-600">
                    Student Email Address
                  </label>
                  <input
                    id="learn-forgot-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Enter your registered email"
                    value={email}
                    disabled={loading}
                    onChange={(e) => setEmail(e.target.value)}
                    className="appearance-none block w-full h-10 px-3.5 bg-white text-[#16325C] border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16325C]/20 focus:border-[#16325C]"
                  />
                </div>

                <TurnstileWidget onTokenChange={setTurnstileToken} resetTrigger={turnstileReset} />

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-full font-bold text-sm bg-brand-coral hover:bg-[#e55d4b] text-white shadow-[0_8px_20px_rgba(240,110,93,0.28)] cursor-pointer transition-all"
                >
                  {loading && <Spinner className="mr-2 h-4 w-4" />}
                  {loading ? 'Sending OTP...' : 'Send 6-Digit OTP'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-3">
                <div className="flex items-center justify-between text-xs bg-[#F4F7FA] border border-[#DCE5EC] rounded-xl px-3 py-2">
                  <span className="text-[#16325C] font-semibold truncate">{email.trim()}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('request');
                      setError('');
                    }}
                    className="text-brand-coral font-bold hover:underline shrink-0 ml-2 cursor-pointer"
                  >
                    Change
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label htmlFor="learn-reset-otp" className="block text-xs font-medium text-slate-600">
                      6-Digit Reset OTP
                    </label>
                    <button
                      type="button"
                      disabled={countdown > 0 || loading}
                      onClick={() => handleRequestOtp()}
                      className="text-[11px] font-bold text-[#16325C] hover:text-brand-coral disabled:opacity-50 cursor-pointer"
                    >
                      {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
                    </button>
                  </div>
                  <input
                    id="learn-reset-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    disabled={loading}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="appearance-none block w-full h-10 px-3.5 bg-white text-[#16325C] border border-slate-200 rounded-xl text-sm tracking-widest font-semibold placeholder:tracking-normal placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16325C]/20 focus:border-[#16325C]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="learn-new-password" className="block text-xs font-medium text-slate-600">
                    New Password (min 6 characters)
                  </label>
                  <div className="relative">
                    <input
                      id="learn-new-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      placeholder="Create a new password"
                      value={newPassword}
                      disabled={loading}
                      onChange={(e) => setNewPassword(e.target.value)}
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

                <div className="space-y-1">
                  <label htmlFor="learn-confirm-password" className="block text-xs font-medium text-slate-600">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      id="learn-confirm-password"
                      type={showConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      disabled={loading}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="appearance-none block w-full h-10 pl-3.5 pr-10 bg-white text-[#16325C] border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16325C]/20 focus:border-[#16325C]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-[#16325C] cursor-pointer"
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    >
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-full font-bold text-sm bg-brand-coral hover:bg-[#e55d4b] text-white shadow-[0_8px_20px_rgba(240,110,93,0.28)] cursor-pointer transition-all"
                >
                  {loading && <Spinner className="mr-2 h-4 w-4" />}
                  {loading ? 'Updating password...' : 'Reset Student Password'}
                </Button>
              </form>
            )}
          </>
        )}

        <p className="text-center text-xs text-slate-500 pt-1">
          Remember your password?{' '}
          <Link to="/learn/login" className="font-bold text-[#16325C] hover:text-brand-coral hover:underline">
            Back to Student Sign In
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
