import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, ArrowRight, ChevronDown } from 'lucide-react';
import {
  learnApi,
  clearLearnSubscriptionStorage,
  resolveLearnSubscriptionStatus,
  syncLearnSubscriptionStorage,
} from '../../../lib/learn-api';
import { getStreakData } from '../../../lib/lockerStorage';

export function LearnRegister() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    examGoal: 'Class 10', // Default
    targetExamDate: '',
    otp: '',
    referralCode: ''
  });
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Timer effect for OTP resend
  useEffect(() => {
    let timer: number;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(c => c - 1), 1000);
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
    
    setError('');
    setSuccessMsg('');
    setSendingOtp(true);
    try {
      const res = await learnApi.post('/auth/request-otp', { email: cleanEmail });
      setOtpSent(true);
      setCountdown(60);
      const devOtp = res.data?.data?.otp || res.data?.otp;
      if (devOtp) {
        setFormData(prev => ({ ...prev, email: cleanEmail, otp: devOtp }));
        setSuccessMsg(`OTP sent & auto-filled! [Code: ${devOtp}]`);
      } else {
        setFormData(prev => ({ ...prev, email: cleanEmail }));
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
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSent) {
      setError('Please verify your email with OTP first.');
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
      const response = await learnApi.post('/auth/register', {
        ...formData,
        fullName: formData.fullName.trim(),
        email: cleanEmail,
        otp: formData.otp.trim(),
      });
      const { token, examGoal, fullName, email: userEmail } = response.data;
      
      clearLearnSubscriptionStorage();
      localStorage.removeItem('learn_user_name');
      localStorage.removeItem('learn_user_email');
      localStorage.removeItem('learn_user_phone');
      localStorage.removeItem('learn_exam_goal');
      localStorage.removeItem('learn_target_exam_date');
      localStorage.removeItem('learn_study_plan');

      localStorage.setItem('learn_token', token);
      localStorage.setItem('learn_exam_goal', examGoal || formData.examGoal);
      syncLearnSubscriptionStorage(resolveLearnSubscriptionStatus(response.data));
      if (fullName) localStorage.setItem('learn_user_name', fullName);
      localStorage.setItem('learn_user_email', userEmail || cleanEmail);

      // Broadcast fresh user-isolated streak (0 for newly registered students)
      const freshStreak = getStreakData();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('preplens_streak_updated', { detail: freshStreak }));
      }

      navigate('/learn/plan');
    } catch (err: any) {
      const msg = typeof err.response?.data === 'string' 
        ? err.response.data 
        : (err.response?.data?.message || err.response?.data?.error || 'Failed to register. Please try again.');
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
    <div className="min-h-screen bg-[#F4F7FA] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-full overflow-hidden shadow-xs border-2 border-[#8DB4C9] ring-4 ring-[#16325C]/10 bg-white flex items-center justify-center">
            <img src="/preplens-logo.jpg" alt="PrepLens Learn" className="w-full h-full object-cover rounded-full" />
          </div>
        </div>
        <h2 className="mt-5 text-center text-2xl sm:text-3xl font-extrabold text-[#16325C] tracking-tight">
          Create your student account
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/learn/login" className="font-semibold text-[#16325C] hover:text-[#4A7B9D] underline underline-offset-2">
            Sign in
          </Link>
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white rounded-2xl border border-[#DCE5EC] shadow-xs overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#16325C] via-[#4A7B9D] to-[#8DB4C9]" />
          <div className="py-7 px-5 sm:px-8">
            <form className="space-y-4" onSubmit={handleSubmit}>
              {error && (
                <div className="bg-red-50 border border-red-200 p-3.5 rounded-xl flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
                  <p className="text-sm text-red-700 font-medium">{error}</p>
                </div>
              )}
              {successMsg && (
                <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl">
                  <p className="text-sm text-emerald-800 font-medium">{successMsg}</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700">Full Name</label>
                <input
                  type="text" name="fullName" required placeholder="Anmol Sharma"
                  value={formData.fullName} onChange={handleChange}
                  className="mt-1.5 appearance-none block w-full px-3.5 py-2.5 bg-white text-slate-900 border border-[#DCE5EC] rounded-xl placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#8DB4C9] focus:border-[#4A7B9D] sm:text-sm"
                />
              </div>

              <div>
                <div className="flex justify-between items-center">
                  <label className="block text-sm font-semibold text-slate-700">WhatsApp / Mobile</label>
                  <span className="text-xs text-slate-400 font-normal">Optional</span>
                </div>
                <div className="mt-1.5 relative rounded-xl">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500 text-sm font-medium">
                    +91
                  </div>
                  <input
                    type="tel"
                    name="phone"
                    maxLength={10}
                    placeholder="9876543210"
                    value={formData.phone}
                    onChange={handleChange}
                    className="appearance-none block w-full pl-12 pr-3.5 py-2.5 bg-white text-slate-900 border border-[#DCE5EC] rounded-xl placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#8DB4C9] focus:border-[#4A7B9D] sm:text-sm"
                  />
                </div>
                <p className="mt-1 text-xs text-slate-400">Optional: For study roadmap updates &amp; test alerts.</p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-semibold text-slate-700">Email address</label>
                  {otpSent && (
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setCountdown(0);
                        setSuccessMsg('');
                        setFormData(prev => ({ ...prev, otp: '' }));
                      }}
                      className="text-xs font-semibold text-[#4A7B9D] hover:text-[#16325C] cursor-pointer"
                    >
                      Change email
                    </button>
                  )}
                </div>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="email" name="email" required disabled={otpSent} placeholder="you@example.com"
                    value={formData.email} onChange={handleChange}
                    className="appearance-none block w-full px-3.5 py-2.5 bg-white text-slate-900 border border-[#DCE5EC] rounded-xl placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#8DB4C9] focus:border-[#4A7B9D] sm:text-sm disabled:bg-slate-100 disabled:text-slate-600"
                  />
                  <button
                    type="button"
                    disabled={sendingOtp || !formData.email.trim() || countdown > 0}
                    onClick={handleSendOtp}
                    className="inline-flex justify-center items-center py-2.5 px-4 border border-[#C9DAE6] text-xs font-bold rounded-xl text-[#16325C] bg-[#EAF1F6] hover:bg-[#DCE9F1] disabled:opacity-50 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    {sendingOtp ? 'Sending...' : (countdown > 0 ? `Resend in ${countdown}s` : (otpSent ? 'Resend' : 'Send OTP'))}
                  </button>
                </div>
              </div>

              {otpSent && (
                <div>
                  <label className="block text-sm font-semibold text-emerald-700">OTP Code</label>
                  <input
                    type="text" name="otp" required maxLength={6}
                    placeholder="6-digit code"
                    value={formData.otp} onChange={handleChange}
                    className="mt-1.5 appearance-none block w-full px-3.5 py-2.5 border border-emerald-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-500 sm:text-sm bg-emerald-50/70 font-mono tracking-widest"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700">Password</label>
                <div className="mt-1.5 relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    required
                    minLength={6}
                    placeholder="Minimum 6 characters"
                    value={formData.password}
                    onChange={handleChange}
                    className="appearance-none block w-full pl-3.5 pr-10 py-2.5 bg-white text-slate-900 border border-[#DCE5EC] rounded-xl placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#8DB4C9] focus:border-[#4A7B9D] sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(prev => !prev)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-[#16325C] cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-slate-700">Target Exam / Class</label>
                <div className="mt-1.5 relative">
                  <select 
                    name="examGoal" 
                    value={formData.examGoal} 
                    onChange={handleChange}
                    className="appearance-none block w-full pl-3.5 pr-10 py-2.5 bg-white text-slate-900 text-sm border border-[#DCE5EC] focus:outline-none focus:ring-2 focus:ring-[#8DB4C9] focus:border-[#4A7B9D] rounded-xl cursor-pointer"
                  >
                    <optgroup label="School Education (Class 9 - 12)">
                      <option value="Class 9">Class 9 (CBSE / State Boards)</option>
                      <option value="Class 10">Class 10 (Boards &amp; Foundation)</option>
                      <option value="Class 11">Class 11 (Science — PCM / PCB)</option>
                      <option value="Class 12">Class 12 (Boards &amp; Entrance Prep)</option>
                    </optgroup>
                    <optgroup label="Competitive Exams">
                      <option value="JEE Mains">JEE Mains (NTA B.E./B.Tech)</option>
                      <option value="JEE Advanced">JEE Advanced (IIT Entrance)</option>
                      <option value="NEET UG">NEET UG (Medical — NMC Synced)</option>
                    </optgroup>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center">
                  <label className="block text-sm font-semibold text-slate-700">Referral Code</label>
                  <span className="text-xs text-slate-400 font-normal">Optional</span>
                </div>
                <input
                  type="text"
                  name="referralCode"
                  placeholder="e.g. CHINT3952"
                  value={formData.referralCode}
                  onChange={(e) => setFormData({ ...formData, referralCode: e.target.value.toUpperCase() })}
                  className="mt-1.5 uppercase font-mono appearance-none block w-full px-3.5 py-2.5 bg-white text-slate-900 border border-[#DCE5EC] rounded-xl placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#8DB4C9] focus:border-[#4A7B9D] sm:text-sm"
                />
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading || !otpSent}
                  className="w-full flex justify-center items-center py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-[#16325C] hover:bg-[#0F2445] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#4A7B9D] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {loading ? 'Creating account...' : 'Create Account'}
                </button>
              </div>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between gap-3 bg-[#EAF1F6]/60 -mx-5 sm:-mx-8 -mb-7 px-5 sm:px-8 py-4">
              <div>
                <p className="text-xs font-bold text-[#16325C]">Software Developer?</p>
                <p className="text-[11px] text-slate-600">Join PrepLens for code analysis.</p>
              </div>
              <Link
                to="/register"
                className="inline-flex items-center gap-1 rounded-lg text-xs font-bold bg-white hover:bg-[#EAF1F6] text-[#16325C] border border-[#C9DAE6] px-3 py-1.5 transition-colors shrink-0"
              >
                <span>Join as Developer</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
