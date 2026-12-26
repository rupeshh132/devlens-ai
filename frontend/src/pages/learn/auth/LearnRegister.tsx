import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, ChevronDown, Eye, EyeOff } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { SocialAuthButtons } from '@/features/auth/components/SocialAuthButtons';
import { TurnstileWidget, isTurnstileConfigured } from '@/components/security/TurnstileWidget';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  learnApi,
  clearAllAuthSessionStorage,
  resolveLearnSubscriptionStatus,
  syncLearnSubscriptionStorage,
} from '../../../lib/learn-api';
import { getStreakData } from '../../../lib/lockerStorage';

const EXAM_GOAL_GROUPS = [
  {
    group: 'School Education (Class 9–12)',
    options: [
      { value: 'Class 9', shortLabel: 'Class 9 · CBSE', fullLabel: 'Class 9 (CBSE / State)' },
      { value: 'Class 10', shortLabel: 'Class 10 · Boards', fullLabel: 'Class 10 (Boards Prep)' },
      { value: 'Class 11', shortLabel: 'Class 11 · PCM/PCB', fullLabel: 'Class 11 (Science — PCM / PCB)' },
      { value: 'Class 12', shortLabel: 'Class 12 · Boards', fullLabel: 'Class 12 (Boards + Entrance)' },
    ],
  },
  {
    group: 'Competitive Exams',
    options: [
      { value: 'JEE Mains', shortLabel: 'JEE Mains · CBT', fullLabel: 'JEE Mains (NTA B.E./B.Tech)' },
      { value: 'JEE Advanced', shortLabel: 'JEE Adv · IIT', fullLabel: 'JEE Advanced (IIT Entrance)' },
      { value: 'NEET UG', shortLabel: 'NEET UG · Medical', fullLabel: 'NEET UG (Medical — NMC)' },
    ],
  },
];

export function LearnRegister() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    examGoal: 'Class 10',
    targetExamDate: '',
    otp: '',
    referralCode: '',
  });
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(0);

  useEffect(() => {
    document.title = 'Create Account | PrepLens Learn';
  }, []);

  useEffect(() => {
    let timer: number;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleSendOtp = async () => {
    const cleanEmail = formData.email.trim();
    if (!cleanEmail) {
      setError('Please enter your email first.');
      return;
    }
    if (countdown > 0) return;
    if (isTurnstileConfigured && !turnstileToken) {
      setError('Please complete the security verification check before requesting OTP.');
      return;
    }

    setError('');
    setSuccessMsg('');
    setSendingOtp(true);
    try {
      const res = await learnApi.post(
        '/auth/request-otp',
        { email: cleanEmail },
        { headers: turnstileToken ? { 'X-Turnstile-Token': turnstileToken } : undefined }
      );
      setOtpSent(true);
      setCountdown(60);
      const devOtp = res.data?.data?.otp || res.data?.otp;
      if (devOtp) {
        setFormData((prev) => ({ ...prev, email: cleanEmail, otp: devOtp }));
        setSuccessMsg(`OTP sent & auto-filled! [Code: ${devOtp}]`);
      } else {
        setFormData((prev) => ({ ...prev, email: cleanEmail }));
        setSuccessMsg('OTP sent successfully to your email!');
      }
    } catch (err: any) {
      const msg =
        typeof err.response?.data === 'string'
          ? err.response.data
          : err.response?.data?.message || err.response?.data?.error || 'Failed to send OTP. Please try again.';
      setError(msg);
    } finally {
      setSendingOtp(false);
      setTurnstileReset((k) => k + 1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSent) {
      setError('Please verify your email with OTP first.');
      return;
    }
    if (isTurnstileConfigured && !turnstileToken) {
      setError('Please complete the security verification check.');
      return;
    }
    if (formData.phone && formData.phone.length !== 10) {
      setError('Please enter a valid 10-digit WhatsApp/mobile number or leave it blank.');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    const cleanEmail = formData.email.trim();
    setError('');
    setLoading(true);

    try {
      const response = await learnApi.post(
        '/auth/register',
        {
          ...formData,
          fullName: formData.fullName.trim(),
          email: cleanEmail,
          otp: formData.otp.trim(),
        },
        { headers: turnstileToken ? { 'X-Turnstile-Token': turnstileToken } : undefined }
      );
      const { token, examGoal, fullName, email: userEmail } = response.data;

      clearAllAuthSessionStorage();

      localStorage.setItem('learn_token', token);
      localStorage.setItem('learn_exam_goal', examGoal || formData.examGoal);
      syncLearnSubscriptionStorage(resolveLearnSubscriptionStatus(response.data));
      if (fullName) localStorage.setItem('learn_user_name', fullName);
      localStorage.setItem('learn_user_email', userEmail || cleanEmail);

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
          : err.response?.data?.message || err.response?.data?.error || 'Failed to register. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'phone') {
      const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
      setFormData({ ...formData, phone: digitsOnly });
      return;
    }
    setFormData({ ...formData, [name]: value });
  };

  return (
    <AuthLayout portal="student">
      <div className="space-y-3">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#16325C] tracking-tight">
            Create student account
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Software developer?{' '}
            <Link to="/register" className="font-semibold text-[#16325C] hover:text-brand-coral underline underline-offset-2">
              Join as Developer
            </Link>
          </p>
        </div>

        <SocialAuthButtons
          mode="register"
          portal="student"
          examGoal={formData.examGoal}
          referralCode={formData.referralCode}
          disabled={loading}
          onError={setError}
        />

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase">
            <span className="bg-white px-2.5 text-slate-400 font-semibold">Or with Email &amp; OTP</span>
          </div>
        </div>

        <form className="space-y-2.5" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border border-red-200 px-3 py-2 rounded-xl flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
              <p className="text-xs text-red-700 font-medium">{error}</p>
            </div>
          )}
          {successMsg && (
            <div className="bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
              <p className="text-xs text-emerald-800 font-medium">{successMsg}</p>
            </div>
          )}

          {/* Row 1: Full Name + Optional WhatsApp */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
              <input
                type="text"
                name="fullName"
                required
                placeholder="Anmol Sharma"
                value={formData.fullName}
                onChange={handleChange}
                className="appearance-none block w-full h-9 px-3 bg-white text-[#16325C] border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16325C]/20 focus:border-[#16325C]"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-medium text-slate-600">WhatsApp</label>
                <span className="text-[10px] text-slate-400">Optional</span>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400 text-xs font-semibold">
                  +91
                </span>
                <input
                  type="tel"
                  name="phone"
                  maxLength={10}
                  placeholder="9876543210"
                  value={formData.phone}
                  onChange={handleChange}
                  className="appearance-none block w-full h-9 pl-10 pr-3 bg-white text-[#16325C] border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16325C]/20 focus:border-[#16325C]"
                />
              </div>
            </div>
          </div>

          {/* Row 2: Email + Send OTP */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-600">Email Address</label>
              {otpSent && (
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setCountdown(0);
                    setSuccessMsg('');
                    setFormData((prev) => ({ ...prev, otp: '' }));
                  }}
                  className="text-[11px] font-semibold text-[#4A7B9D] hover:text-[#16325C] cursor-pointer"
                >
                  Change email
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="email"
                name="email"
                required
                disabled={otpSent}
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                className="appearance-none block w-full h-9 px-3 bg-white text-[#16325C] border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16325C]/20 focus:border-[#16325C] disabled:bg-slate-100 disabled:text-slate-600"
              />
              <button
                type="button"
                disabled={sendingOtp || !formData.email.trim() || countdown > 0}
                onClick={handleSendOtp}
                className="inline-flex justify-center items-center h-9 px-3 border border-slate-200 text-xs font-bold rounded-xl text-[#16325C] bg-[#F4F7FA] hover:bg-[#EAF1F6] disabled:opacity-50 whitespace-nowrap transition-colors cursor-pointer"
              >
                {sendingOtp
                  ? 'Sending...'
                  : countdown > 0
                    ? `${countdown}s`
                    : otpSent
                      ? 'Resend'
                      : 'Send OTP'}
              </button>
            </div>
          </div>

          {otpSent && (
            <div>
              <label className="block text-xs font-medium text-emerald-700 mb-1">OTP Code</label>
              <input
                type="text"
                name="otp"
                required
                maxLength={6}
                placeholder="6-digit OTP code"
                value={formData.otp}
                onChange={handleChange}
                className="appearance-none block w-full h-9 px-3 border border-emerald-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-500 text-sm bg-emerald-50/70 font-mono tracking-widest"
              />
            </div>
          )}

          {/* Row 3: Password + Target Exam */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  minLength={6}
                  placeholder="Min 6 chars"
                  value={formData.password}
                  onChange={handleChange}
                  className="appearance-none block w-full h-9 pl-3 pr-9 bg-white text-[#16325C] border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16325C]/20 focus:border-[#16325C]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-[#16325C] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Target Exam / Class</label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Target Exam or Class"
                    className="w-full h-9 px-3 bg-white text-[#16325C] text-xs font-medium border border-slate-200 rounded-xl flex items-center justify-between gap-2 hover:border-[#8DB4C9] focus:outline-none focus:ring-2 focus:ring-[#16325C]/20 focus:border-[#16325C] cursor-pointer transition-colors"
                  >
                    <span className="truncate">
                      {EXAM_GOAL_GROUPS.flatMap((g) => g.options).find((o) => o.value === formData.examGoal)?.shortLabel || formData.examGoal}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 rounded-xl border-slate-200 bg-white p-1.5 shadow-lg">
                  {EXAM_GOAL_GROUPS.map((group, idx) => (
                    <div key={group.group}>
                      {idx > 0 && <DropdownMenuSeparator />}
                      <DropdownMenuLabel className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 py-1">
                        {group.group}
                      </DropdownMenuLabel>
                      {group.options.map((opt) => {
                        const selected = formData.examGoal === opt.value;
                        return (
                          <DropdownMenuItem
                            key={opt.value}
                            onClick={() => setFormData((prev) => ({ ...prev, examGoal: opt.value }))}
                            className={`rounded-lg px-2.5 py-2 text-xs font-medium flex items-center justify-between cursor-pointer ${
                              selected ? 'bg-[#EAF1F6] text-[#16325C] font-bold' : 'text-slate-700 hover:bg-[#F4F7FA]'
                            }`}
                          >
                            <span>{opt.fullLabel}</span>
                            {selected && <Check className="w-3.5 h-3.5 text-[#16325C] shrink-0" />}
                          </DropdownMenuItem>
                        );
                      })}
                    </div>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Row 4: Referral Code */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-medium text-slate-600">Referral Code</label>
              <span className="text-[10px] text-slate-400">Optional · Earn +200 XP</span>
            </div>
            <input
              type="text"
              name="referralCode"
              placeholder="e.g. CHINT3952"
              value={formData.referralCode}
              onChange={(e) => setFormData({ ...formData, referralCode: e.target.value.toUpperCase() })}
              className="uppercase font-mono appearance-none block w-full h-9 px-3 bg-white text-[#16325C] border border-slate-200 rounded-xl text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#16325C]/20 focus:border-[#16325C]"
            />
          </div>

          <TurnstileWidget onTokenChange={setTurnstileToken} resetTrigger={turnstileReset} />

          <button
            type="submit"
            disabled={loading || !otpSent}
            className="w-full h-10 mt-1 flex justify-center items-center rounded-full text-sm font-bold text-white bg-brand-coral hover:bg-[#e55d4b] shadow-[0_8px_20px_rgba(240,110,93,0.28)] disabled:opacity-50 transition-all cursor-pointer"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-500 pt-0.5">
          Already have an account?{' '}
          <Link to="/learn/login" className="font-bold text-[#16325C] hover:text-brand-coral hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
