import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Trophy,
  Zap,
  Users,
  Crown,
  Loader2,
  Sparkles,
  ArrowRight,
  FileText,
  BrainCircuit,
  BookmarkCheck,
  Target,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { learnApi } from '@/lib/learn-api';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface PricingTier {
  id: string;
  label: string;
  annualPrice: number;
  monthlyPrice: number;
  tag: string;
  validity: string;
  tagline: string;
  highlights: string[];
}

const plans: PricingTier[] = [
  {
    id: 'class9-10',
    label: 'Class 9 & 10',
    annualPrice: 999,
    monthlyPrice: 149,
    tag: 'Boards Prep',
    validity: 'Valid till May 2027',
    tagline: 'Complete CBSE Class 9 & 10 mastery for top Board exam percentages.',
    highlights: [
      '100% CBSE Science, Maths, SST & English Syllabus Unlocked',
      'Video Lectures + Watermarked Master Notes PDFs',
      'Full Class 9 & 10 PYQ Archive with Step-by-Step Solutions',
      '100 AI Doubt Solver Questions / Day (vs 5 Free)',
      'Formula Cheat Sheets, NCERT Traps & Weakness Heatmap',
      'Unlimited Mock Tests, Mistake Locker Drills & Topper Prizes',
    ],
  },
  {
    id: 'class11-12',
    label: 'Class 11 & 12',
    annualPrice: 1299,
    monthlyPrice: 199,
    tag: 'Senior Boards',
    validity: 'Valid till May 2027',
    tagline: 'Deep PCM/PCB conceptual mastery, derivations & Board exam drills.',
    highlights: [
      '100% Class 11 & 12 Physics, Chemistry, Maths & Biology Syllabus',
      'Chapter Derivations, Master Notes PDFs & Line-by-Line NCERT Traps',
      'Full Class 11 & 12 PYQ Archive + High-Yield Crash Mode',
      '100 AI Doubt Solver Questions / Day + AI Study Roadmap',
      'Unlimited Mock Tests, Custom Chapter Drills & Weakness Heatmap',
      'Monthly Cash Awards (₹2,100 / ₹1,100 / ₹500) + Trophies',
    ],
  },
  {
    id: 'competitive',
    label: 'JEE / NEET / SSC / UPSC',
    annualPrice: 1499,
    monthlyPrice: 249,
    tag: 'Competitive & Govt',
    validity: 'Valid till June 2027',
    tagline: 'High-accuracy rank booster suite for National & Govt competitive exams.',
    highlights: [
      'Full JEE Mains/Adv, 79-Ch NEET UG & SSC/UPSC GS Syllabus',
      'Complete JEE Mains, JEE Adv & NEET UG PYQ Vault with Solutions',
      'Custom Multi-Chapter Mini-Tests & Timed Exam Runner',
      'Unlimited Mistake Locker Redemption Drills + Weakness Heatmap',
      '100 AI Doubt Solver Questions / Day + Tier-1 Weightage Mode',
      'Self-Healing AI Study Roadmap + Monthly Cash Awards & Trophies',
    ],
  },
];

const matchPlanToGoal = (planId: string, goal: string | null | undefined): boolean => {
  if (!goal) return false;
  const g = goal.toLowerCase();
  if (planId === 'class9-10') {
    return g.includes('9') || g.includes('10');
  }
  if (planId === 'class11-12') {
    return g.includes('11') || g.includes('12');
  }
  if (planId === 'competitive') {
    return (
      g.includes('jee') ||
      g.includes('neet') ||
      g.includes('ssc') ||
      g.includes('upsc') ||
      g.includes('nda') ||
      g.includes('govt') ||
      g.includes('competitive')
    );
  }
  return false;
};

const formatGoalLabel = (goal: string | null | undefined): string => {
  if (!goal) return '';
  return goal.split('(')[0].split('/')[0].trim();
};

const features = [
  {
    icon: BrainCircuit,
    title: '100 AI Doubts / Day + Interactive Tutor',
    desc: 'Free accounts get 5 AI doubts daily. Premium unlocks 100 daily concept explanations, derivation help & MCQs inside every topic.',
    color: 'text-indigo-600',
    bg: 'bg-indigo-50/80 border-indigo-200/60',
  },
  {
    icon: FileText,
    title: 'Watermarked Master PDFs & PYQ Vault',
    desc: 'Download full chapter study notes, Formula Cheat Sheets, NCERT Trap alerts, and JEE/NEET/Board PYQs anytime.',
    color: 'text-blue-600',
    bg: 'bg-blue-50/80 border-blue-200/60',
  },
  {
    icon: Zap,
    title: 'AI "Self-Healing" Master Roadmap',
    desc: 'Missed study days or switched exam goal? One click reschedules your entire syllabus plan automatically around remaining days.',
    color: 'text-violet-600',
    bg: 'bg-violet-50/80 border-violet-200/60',
  },
  {
    icon: Target,
    title: 'Unlimited Mocks + Weakness Heatmap',
    desc: 'Attempt unlimited full & custom chapter tests, then inspect subject/topic accuracy heatmaps showing exact mark leaks.',
    color: 'text-emerald-600',
    bg: 'bg-emerald-50/80 border-emerald-200/60',
  },
  {
    icon: BookmarkCheck,
    title: 'Mistake Locker & Unlimited Drills',
    desc: 'Every wrong answer is saved to your Personal Locker with unlimited daily redemption drills (capped at 1/day on Free).',
    color: 'text-rose-600',
    bg: 'bg-rose-50/80 border-rose-200/60',
  },
  {
    icon: Trophy,
    title: 'Monthly Cash Awards & +200 XP Referrals',
    desc: 'Top 3 monthly leaderboard rankers win ₹2,100 (1st) + Trophy, ₹1,100 (2nd), and ₹500 (3rd), plus +200 XP per friend referral.',
    color: 'text-amber-600',
    bg: 'bg-amber-50/80 border-amber-200/60',
  },
];

const comparisonRows: Array<[string, string, string]> = [
  ['Syllabus Access', 'First 2 Topics Only', '100% Full Syllabus Unlocked'],
  ['PYQ Archive (Boards / JEE / NEET)', 'Sample Free Papers Only', 'Full JEE / NEET / Class 9–12 Vault'],
  ['AI Doubt Solver Quota', '5 Doubts / Day', '100 Doubts / Day'],
  ['Mock Tests & Custom Chapter Drills', '2 Free Tests + 1 Custom/Day', 'Unlimited Full & Custom Tests'],
  ['Mistake Locker Redemption Drills', '1 Drill / Day Limit', 'Unlimited Recovery Drills'],
  ['Master Notes PDFs, Formulas & Traps', 'Limited Preview', 'Full Chapter PDFs & Cheat Sheets'],
  ['AI Self-Healing Study Roadmap', '❌ Not Available', '✅ Exam-Date Auto Sync'],
  ['Topic-Wise Weakness Heatmap', '❌ Locked', '✅ After Every Mock Test'],
  ['Smart Weightage & Crash Mode', '❌ Basic View', '✅ Tier-1 Priority Filter'],
  ['Cash Awards, Trophies & Referrals', '❌ Excluded', '✅ Monthly Prizes + +200 XP'],
];

export function LearnPricingPage() {
  const [billingCycle, setBillingCycle] = useState<'yearly' | 'monthly'>('yearly');
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState('');
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [userExamGoal, setUserExamGoal] = useState<string | null>(() => {
    return localStorage.getItem('learn_exam_goal');
  });
  const [codeDetails, setCodeDetails] = useState<{
    valid: boolean;
    type: string;
    referrerName?: string;
    discountPercentage?: number;
    message: string;
  } | null>(null);
  const [isValidatingCode, setIsValidatingCode] = useState(false);
  const [activeSubscription, setActiveSubscription] = useState<{
    isPaid: boolean;
    planName: string | null;
    subscribedUntil: string | null;
  }>({ isPaid: false, planName: null, subscribedUntil: null });
  const [sandboxCheckout, setSandboxCheckout] = useState<{
    plan: PricingTier;
    orderId: string;
    amount: number;
  } | null>(null);
  const [verifyingSandbox, setVerifyingSandbox] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token =
      localStorage.getItem('preplens_access_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('learn_token') ||
      sessionStorage.getItem('token');

    if (token) {
      learnApi
        .get('/profile')
        .then((res) => {
          if (res.data?.examGoal) {
            setUserExamGoal(res.data.examGoal);
            localStorage.setItem('learn_exam_goal', res.data.examGoal);
          }
          const paid = Boolean(
            res.data?.isPaidUser ||
              (res.data?.subscriptionPlan && String(res.data.subscriptionPlan).toUpperCase() !== 'FREE')
          );
          if (paid) {
            localStorage.setItem('learn_subscription_plan', res.data.subscriptionPlan || 'PRO');
            setActiveSubscription({
              isPaid: true,
              planName: res.data.subscriptionPlan || 'PRO',
              subscribedUntil: res.data.subscribedUntil || null,
            });
          }
        })
        .catch(() => {
          // Silently retain localStorage value
        });
    }
  }, []);

  const handleApplyCode = async () => {
    if (!referralCode.trim()) {
      toast.error('Please enter a referral or promo code');
      return;
    }
    setIsValidatingCode(true);
    try {
      const res = await learnApi.get(`/payments/validate-code?code=${encodeURIComponent(referralCode.trim())}`);
      if (res.data?.valid) {
        setAppliedCode(referralCode.trim().toUpperCase());
        setCodeDetails(res.data);
        toast.success(res.data.message || 'Code applied successfully!');
      } else {
        setCodeDetails(null);
        setAppliedCode(null);
        toast.error(res.data?.message || 'Invalid referral or promo code');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to validate code');
    } finally {
      setIsValidatingCode(false);
    }
  };

  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const computeEffectivePrice = (basePrice: number): number => {
    const discountPct = codeDetails?.valid && codeDetails.discountPercentage ? codeDetails.discountPercentage : 0;
    if (discountPct <= 0 || discountPct >= 100) return basePrice;
    return Math.max(1, Math.round(basePrice * (1 - discountPct / 100)));
  };

  const handlePlanCheckout = async (plan: PricingTier) => {
    if (activeSubscription.isPaid) {
      navigate('/learn/syllabus');
      return;
    }

    const token =
      localStorage.getItem('preplens_access_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('learn_token') ||
      sessionStorage.getItem('token');

    if (!token) {
      toast.info('Please log in to select your plan');
      navigate('/learn/login');
      return;
    }

    try {
      setLoadingPlan(plan.tag);
      const basePrice = billingCycle === 'yearly' ? plan.annualPrice : plan.monthlyPrice;

      let orderId = '';
      let authoritativeAmount = basePrice;
      try {
        const response = await learnApi.post('/payments/create-order', {
          planName: `${plan.tag} (${plan.label}) - ${billingCycle === 'yearly' ? 'Full Academic Pass' : 'Monthly Pass'}`,
          billingCycle,
          amount: basePrice,
          promoCode: appliedCode || '',
        });

        if (response.data && (response.data.orderId || response.data.id)) {
          orderId = response.data.orderId || response.data.id;
          if (response.data.amount) {
            authoritativeAmount = response.data.amount;
          }
        } else {
          throw new Error('Invalid response from server');
        }
      } catch (e: any) {
        console.error('Payment initialization failed:', e);
        toast.error(e.response?.data?.error || 'Payment initialization failed. Please try again.');
        setLoadingPlan(null);
        return;
      }

      if (orderId.startsWith('order_mock_')) {
        setSandboxCheckout({ plan, orderId, amount: authoritativeAmount });
        setLoadingPlan(null);
        return;
      }

      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        toast.error('Failed to load Razorpay payment gateway. Check internet connection.');
        setLoadingPlan(null);
        return;
      }

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_dummy',
        amount: authoritativeAmount * 100,
        currency: 'INR',
        name: 'PrepLens Learn AI',
        description: `${plan.label} - ${plan.tag} (${billingCycle === 'yearly' ? 'Full Academic Pass' : 'Monthly Pass'})`,
        order_id: orderId,
        handler: async function (response: any) {
          try {
            const verifyRes = await learnApi.post('/payments/verify', {
              razorpay_order_id: response.razorpay_order_id || orderId,
              razorpay_payment_id: response.razorpay_payment_id || 'pay_mock_' + Date.now(),
              razorpay_signature: response.razorpay_signature || 'mock_signature',
            });

            if (verifyRes.status === 200) {
              localStorage.setItem('learn_subscription_plan', 'PRO');
              toast.success(`Payment Successful! ${plan.label} Premium Unlocked!`);
              navigate('/learn/syllabus');
            } else {
              toast.error('Payment verification failed from server.');
            }
          } catch {
            toast.error('Network error during payment verification.');
          }
        },
        prefill: {
          name: localStorage.getItem('learn_user_name') || 'PrepLens Student',
          email: localStorage.getItem('learn_user_email') || '',
          contact: localStorage.getItem('learn_user_phone') || '',
        },
        theme: {
          color: '#4f46e5',
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.on('payment.failed', function () {
        toast.error('Payment was cancelled or failed.');
      });
      razorpay.open();
    } catch {
      toast.error('Error starting checkout. Please try again.');
    } finally {
      setLoadingPlan(null);
    }
  };

  const handleConfirmSandboxCheckout = async () => {
    if (!sandboxCheckout) return;
    setVerifyingSandbox(true);
    try {
      const verifyRes = await learnApi.post('/payments/verify', {
        razorpay_order_id: sandboxCheckout.orderId,
        razorpay_payment_id: `pay_mock_${Date.now()}`,
        razorpay_signature: 'dev_sandbox_signature',
      });
      if (verifyRes.status === 200) {
        localStorage.setItem('learn_subscription_plan', 'PRO');
        setActiveSubscription({
          isPaid: true,
          planName: 'PRO',
          subscribedUntil: null,
        });
        const label = sandboxCheckout.plan.label;
        setSandboxCheckout(null);
        toast.success(`Sandbox Checkout Successful! ${label} PRO Unlocked!`);
        navigate('/learn/syllabus');
      } else {
        toast.error('Sandbox payment verification failed.');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Sandbox verification failed.');
    } finally {
      setVerifyingSandbox(false);
    }
  };

  const formattedExpiry = activeSubscription.subscribedUntil
    ? new Date(activeSubscription.subscribedUntil).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;

  const discountPct = codeDetails?.valid && codeDetails.discountPercentage ? codeDetails.discountPercentage : 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20">
      {/* Hero Section */}
      <div className="bg-gradient-to-b from-white via-slate-50 to-slate-100/70 border-b border-slate-200/80 pt-10 pb-12 px-4 text-center">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 border border-indigo-200/80 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
            <Crown className="w-4 h-4 text-indigo-600" />
            <span>PrepLens Learn Plans</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 tracking-tight mb-3">
            Upgrade Your{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">
              Learning Plan
            </span>
          </h1>
          <p className="text-slate-600 text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
            Unlock full NCERT & Competitive syllabi, 100 daily AI Doubts, JEE/NEET/Board PYQ Vault, Mistake Locker Drills, and Self-Healing Study Roadmaps.
          </p>

          {/* Billing Cycle Toggle */}
          <div className="mt-6 flex flex-col items-center gap-3">
            <div className="inline-flex items-center p-1.5 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  billingCycle === 'yearly'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Annual Exam Pass</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                    billingCycle === 'yearly' ? 'bg-amber-400 text-slate-950' : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  Save up to 50%
                </span>
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  billingCycle === 'monthly'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Monthly Plan
              </button>
            </div>

            <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-200/80 px-5 py-2 rounded-2xl text-xs sm:text-sm font-bold shadow-xs">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              <span>
                {billingCycle === 'yearly'
                  ? 'Full Academic Session Pass (2026 – 2027) · Complete Exam Preparation'
                  : 'Flexible 30-Day PRO Access · Cancel or Upgrade Anytime'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Active PRO Membership Banner (Prevents accidental duplicate checkout) */}
      {activeSubscription.isPaid && (
        <div className="max-w-4xl mx-auto px-4 mt-6">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-emerald-950">
                  PrepLens PRO Active ({activeSubscription.planName || 'PRO'})
                </h2>
                <p className="text-xs text-emerald-800 mt-0.5">
                  All 10 PRO features (100 AI Doubts/Day, Full PYQ Vault, Mistake Locker Drills, Master Notes PDFs & Roadmaps) are already unlocked
                  {formattedExpiry ? ` till ${formattedExpiry}` : ''}.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/learn/syllabus')}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <span>Open Full Syllabus</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Referral & Promo Code Box */}
      <div className={`max-w-xl mx-auto px-4 ${activeSubscription.isPaid ? 'mt-5' : '-mt-4'} mb-2`}>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center gap-3">
          <div className="flex-1 w-full">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              <span>Have a Friend&apos;s Referral or Promo Code?</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                placeholder="Enter Code (e.g. CHINT3952)"
                disabled={Boolean(appliedCode)}
                className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100 disabled:text-slate-500"
              />
              {appliedCode ? (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCode(null);
                    setCodeDetails(null);
                    setReferralCode('');
                  }}
                  className="px-4 py-2.5 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl whitespace-nowrap transition-colors"
                >
                  Remove
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleApplyCode}
                  disabled={isValidatingCode || !referralCode.trim()}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-xl whitespace-nowrap shadow-xs transition-colors flex items-center gap-1.5"
                >
                  {isValidatingCode ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Apply'}
                </button>
              )}
            </div>
          </div>
        </div>

        {codeDetails && appliedCode && (
          <div className="mt-2.5 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center justify-between shadow-xs">
            <span className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{codeDetails.message}</span>
            </span>
            <span className="font-mono font-black text-emerald-700 px-2 py-0.5 rounded bg-emerald-100/80 border border-emerald-300">
              {appliedCode}
            </span>
          </div>
        )}
      </div>

      {/* Pricing Cards Grid */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {plans.map((plan) => {
            const isLoading = loadingPlan === plan.tag;
            const isTargetPlan = matchPlanToGoal(plan.id, userExamGoal);
            const rawPrice = billingCycle === 'yearly' ? plan.annualPrice : plan.monthlyPrice;
            const finalPrice = computeEffectivePrice(rawPrice);
            const annualAnchorMrp = plan.monthlyPrice * 12;
            const savePercent = Math.round(((annualAnchorMrp - plan.annualPrice) / annualAnchorMrp) * 100);

            return (
              <div
                key={plan.label}
                className={`bg-white rounded-3xl p-7 border transition-all duration-200 flex flex-col justify-between relative ${
                  isTargetPlan
                    ? 'border-indigo-500 shadow-xl ring-2 ring-indigo-500/20 shadow-indigo-100'
                    : 'border-slate-200/90 shadow-sm hover:shadow-md hover:border-indigo-300/80'
                }`}
              >
                {isTargetPlan && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 text-white text-[11px] font-extrabold uppercase tracking-wider px-3.5 py-1 rounded-full shadow-md flex items-center gap-1.5 whitespace-nowrap ring-2 ring-white">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                    <span>Recommended for You · {formatGoalLabel(userExamGoal)}</span>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-lg ${
                        isTargetPlan
                          ? 'bg-indigo-100 text-indigo-800 border border-indigo-300 font-extrabold'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-200/80'
                      }`}
                    >
                      {plan.tag}
                    </span>
                    {billingCycle === 'yearly' && (
                      <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        Save {savePercent}%
                      </span>
                    )}
                  </div>

                  <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">{plan.label}</h3>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{plan.tagline}</p>

                  {/* Price Block with Anchor & Live Promo Discount */}
                  <div className="mt-5 mb-6">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-4xl font-extrabold text-slate-900 tracking-tight">₹{finalPrice}</span>
                      {discountPct > 0 ? (
                        <span className="text-sm font-bold text-slate-400 line-through">₹{rawPrice}</span>
                      ) : (
                        billingCycle === 'yearly' && (
                          <span className="text-sm font-bold text-slate-400 line-through">₹{annualAnchorMrp}</span>
                        )
                      )}
                      <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">
                        / {billingCycle === 'yearly' ? 'academic year' : 'month'}
                      </span>
                    </div>

                    {discountPct > 0 && (
                      <p className="text-xs font-extrabold text-indigo-600 mt-1">
                        Promo applied: {discountPct}% off (Save ₹{rawPrice - finalPrice})
                      </p>
                    )}

                    <p className="text-xs text-emerald-600 font-bold mt-2 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                      <span>
                        {billingCycle === 'yearly'
                          ? `≈ ₹${Math.round(finalPrice / 12)}/month · ${plan.validity}`
                          : '30-Day Instant PRO Unlock · Auto-valid for all chapters'}
                      </span>
                    </p>
                  </div>

                  {/* Tier-Differentiated Feature Checkmarks */}
                  <ul className="space-y-3 mb-8 border-t border-slate-100 pt-5">
                    {plan.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700 font-medium leading-snug">
                        <div className="w-4 h-4 mt-0.5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0 border border-emerald-200">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA */}
                <button
                  onClick={() => handlePlanCheckout(plan)}
                  disabled={isLoading}
                  className={`w-full py-3.5 px-4 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 text-white shadow-sm hover:scale-[1.01] ${
                    activeSubscription.isPaid
                      ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
                      : isTargetPlan || !userExamGoal
                        ? 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-indigo-200'
                        : 'bg-slate-900 hover:bg-slate-800 shadow-slate-200'
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Initiating Payment...</span>
                    </>
                  ) : activeSubscription.isPaid ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>PRO Active · Open Syllabus</span>
                    </>
                  ) : (
                    <>
                      <span>{isTargetPlan ? `Enroll in ${plan.label}` : 'Get Started'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Why Premium is Worth Every Rupee */}
      <div className="max-w-5xl mx-auto px-4 pt-6">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Why PrepLens Premium is Worth Every Rupee
          </h2>
          <p className="text-slate-500 text-sm mt-2">
            Every tool built directly into your study studio for top Board marks & competitive ranks
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {features.map((f) => (
            <div key={f.title} className={`flex gap-4 p-5 rounded-2xl border ${f.bg} bg-white shadow-sm`}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 bg-white border border-slate-200/80 shadow-sm">
                <f.icon className={`w-6 h-6 ${f.color}`} />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-base mb-1">{f.title}</h4>
                <p className="text-sm text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Complete 10-Row Free vs Premium Table */}
        <div className="mt-14 bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-sm">
          <div className="grid grid-cols-3 text-center bg-slate-100/70 border-b border-slate-200 px-6 py-4">
            <div className="text-sm font-bold text-slate-600 text-left">Real Platform Feature</div>
            <div className="text-sm font-bold text-slate-500">Free Tier</div>
            <div className="text-sm font-extrabold text-indigo-600">PrepLens Premium</div>
          </div>
          {comparisonRows.map(([feature, free, premium]) => (
            <div
              key={feature}
              className="grid grid-cols-3 text-center border-b border-slate-100 last:border-0 px-6 py-4 items-center gap-2"
            >
              <div className="text-xs sm:text-sm font-semibold text-slate-800 text-left">{feature}</div>
              <div className="text-xs sm:text-sm text-slate-500 font-medium">{free}</div>
              <div className="text-xs sm:text-sm font-bold text-indigo-600">{premium}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Dev Sandbox Checkout Modal when backend returns order_mock_* */}
      {sandboxCheckout &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{ zIndex: 9999 }}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget && !verifyingSandbox) setSandboxCheckout(null);
            }}
          >
            <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
              <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-100">
                    Dev Sandbox Checkout
                  </span>
                  <h3 className="text-xl font-extrabold mt-0.5">{sandboxCheckout.plan.label}</h3>
                  <p className="text-xs text-indigo-100 mt-0.5">
                    {sandboxCheckout.plan.tag} · {billingCycle === 'yearly' ? 'Annual Academic Pass' : 'Monthly Pass'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={verifyingSandbox}
                  onClick={() => setSandboxCheckout(null)}
                  className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white"
                  aria-label="Close sandbox checkout"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Razorpay live keys are not configured in this local environment, so PrepLens generated sandbox order{' '}
                  <code className="font-mono font-bold">{sandboxCheckout.orderId}</code>.
                </div>

                <div className="flex items-center justify-between border-y border-slate-100 py-3 text-sm">
                  <span className="text-slate-600 font-medium">Total Payable Amount</span>
                  <span className="text-xl font-extrabold text-slate-900">₹{sandboxCheckout.amount}</span>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={verifyingSandbox}
                    onClick={() => setSandboxCheckout(null)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={verifyingSandbox}
                    onClick={handleConfirmSandboxCheckout}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
                  >
                    {verifyingSandbox ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Activating...
                      </>
                    ) : (
                      'Confirm & Activate PRO'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
