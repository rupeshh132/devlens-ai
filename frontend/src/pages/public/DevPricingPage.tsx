import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, X, Crown, ArrowLeft, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useDevPremium } from '@/hooks/useDevPremium';
import { toast } from 'sonner';

const FREE_FEATURES = [
  { label: '1 Repository Scan (Max 3 files)', included: true },
  { label: '1 Basic ATS Resume Review', included: true },
  { label: '1 Skill Gap & Roadmap Report', included: true },
  { label: '1 AI Mock Interview Session', included: true },
  { label: 'AI Job Description Resume Tailoring', included: false },
  { label: 'Deep Code Security Audit', included: false },
];

const PRO_FEATURES = [
  { strong: 'Unlimited', rest: 'Repository Code Scans' },
  { strong: 'Deep AI Code Security', rest: '& Bug Audits' },
  { strong: 'AI Resume Tailoring', rest: 'for Any Job Description' },
  { strong: 'Unlimited', rest: 'AI Technical Mock Interviews' },
  { strong: 'Unlimited', rest: 'Skill Gap Reports & Project Ideas' },
  { strong: 'Priority AI Queue', rest: '(Fastest Generation)' },
];

export function DevPricingPage() {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('yearly');
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { isDevPro } = useDevPremium();

  const handleUpgrade = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (isDevPro) {
      toast.success('Your Dev Pro plan is already active!');
      navigate('/dashboard');
      return;
    }
    toast.info(
      'Online Dev Pro self-serve billing is launching soon. Contact support to activate Dev Pro for your account.'
    );
  };

  return (
    <div className="min-h-[100dvh] bg-[#F7F6F2] text-slate-900 font-sans">
      {/* Compact Sticky Top Bar */}
      <header className="bg-white/95 backdrop-blur border-b border-slate-200/80 sticky top-0 z-30">
        <div className="w-full pl-2.5 sm:pl-4 pr-3 sm:pr-6 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-1 text-slate-600 hover:text-[#142D55] transition-colors text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="hidden xs:inline">Back to Dashboard</span>
            <span className="xs:hidden">Back</span>
          </button>

          <div className="flex items-center gap-2.5">
            <img
              src="/preplens-logo.jpg"
              alt="PrepLens"
              className="w-7 h-7 rounded-full object-cover border border-slate-200"
            />
            <span className="text-base font-bold text-[#142D55] tracking-tight">
              PrepLens
            </span>
            <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
              <Crown className="w-3 h-3 text-amber-600" />
              Dev Pro
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="w-full px-3 sm:px-6 pt-5 pb-12 sm:pt-6 sm:pb-14">
        {/* Tight Hero + Billing Toggle */}
        <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-coral mb-1.5">
            Developer Engineering Suite
          </p>
          <h1 className="fluid-h1 md:text-[34px] font-bold text-[#142D55] tracking-tight leading-tight">
            Supercharge Your Engineering Career
          </h1>
          <p className="text-slate-600 text-sm mt-2 leading-relaxed">
            Automate codebase security audits, tailor ATS resumes to any JD, and run unlimited technical mock interviews.
          </p>

          {/* Segmented Billing Toggle */}
          <div className="mt-4 sm:mt-5 inline-flex flex-wrap justify-center items-center bg-white p-1 rounded-xl border border-slate-200 shadow-2xs gap-1">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`px-3.5 sm:px-4 min-h-[44px] sm:min-h-0 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                billing === 'monthly'
                  ? 'bg-[#142D55] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-[#142D55]'
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setBilling('yearly')}
              className={`px-3.5 sm:px-4 min-h-[44px] sm:min-h-0 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
                billing === 'yearly'
                  ? 'bg-[#142D55] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-[#142D55]'
              }`}
            >
              Yearly Billing
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                  billing === 'yearly'
                    ? 'bg-emerald-500 text-white'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                Save 33%
              </span>
            </button>
          </div>
        </div>

        {/* Balanced 2-Column Pricing Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Free Tier Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Free Tier
                </span>
                <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                  Starter
                </span>
              </div>

              <h2 className="text-xl font-bold mt-2 text-[#142D55]">Developer Free</h2>
              <p className="text-slate-500 text-xs mt-1">
                Essential limits for students exploring PrepLens developer tools.
              </p>

              <div className="mt-4 pb-4 border-b border-slate-100 flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold text-[#142D55]">₹0</span>
                <span className="text-slate-400 text-xs font-medium">/ forever</span>
              </div>

              <ul className="space-y-2.5 text-[13px] pt-4">
                {FREE_FEATURES.map((item) => (
                  <li
                    key={item.label}
                    className={`flex items-center gap-2.5 ${
                      item.included ? 'text-slate-700' : 'text-slate-400'
                    }`}
                  >
                    {item.included ? (
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <X className="w-4 h-4 text-slate-300 shrink-0" />
                    )}
                    <span className={!item.included ? 'line-through' : ''}>{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Button
              type="button"
              onClick={() => navigate('/dashboard')}
              variant="outline"
              className="w-full mt-6 h-11 rounded-xl font-bold text-xs text-[#142D55] border-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              Continue Free
            </Button>
          </div>

          {/* Dev Pro Featured Card */}
          <div className="bg-[#142D55] text-white border border-[#1E3F73] rounded-2xl p-6 sm:p-7 flex flex-col justify-between shadow-[0_18px_40px_-14px_rgba(20,45,85,0.35)]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Pro Tier
                </span>
                <span className="inline-flex items-center gap-1 bg-brand-coral/20 border border-brand-coral/50 text-[#FFD0C9] text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Recommended
                </span>
              </div>

              <h2 className="text-xl font-bold mt-2 text-white">Dev Pro</h2>
              <p className="text-slate-300 text-xs mt-1">
                Unlimited access to the complete AI code audit, resume &amp; interview suite.
              </p>

              <div className="mt-4 pb-4 border-b border-white/10">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold text-white">
                    ₹{billing === 'yearly' ? '3,999' : '499'}
                  </span>
                  <span className="text-slate-300 text-xs font-medium">
                    {billing === 'yearly' ? '/ year' : '/ month'}
                  </span>
                </div>
                <p className="text-xs font-semibold mt-1 text-emerald-300">
                  {billing === 'yearly'
                    ? '≈ ₹333/month · Save ₹1,989 billed annually'
                    : 'Flexible monthly billing · Switch to yearly to save 33%'}
                </p>
              </div>

              <ul className="space-y-2.5 text-[13px] pt-4 text-slate-100">
                {PRO_FEATURES.map((item) => (
                  <li key={item.strong + item.rest} className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      <strong className="font-semibold text-white">{item.strong}</strong> {item.rest}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <Button
              type="button"
              onClick={handleUpgrade}
              className="w-full mt-6 h-11 bg-brand-coral hover:bg-[#e55d4b] text-white font-bold text-xs rounded-xl shadow-[0_8px_20px_rgba(240,110,93,0.3)] transition-all cursor-pointer"
            >
              {isDevPro ? 'Active on Dev Pro — Go to Dashboard' : 'Upgrade to Dev Pro'}
            </Button>
          </div>
        </div>

        {/* Footer Reassurance */}
        <p className="text-center text-xs text-slate-500 mt-6 inline-flex items-center justify-center gap-1.5 w-full">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          Instant activation on upgrade · Individual Career Tracks are available separately inside PrepLens Academy
        </p>
      </main>
    </div>
  );
}
