import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, X, ArrowLeft, ShieldCheck, Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useDevPremium } from '@/hooks/useDevPremium';
import { api } from '@/lib/api';
import { toast } from 'sonner';

const FREE_FEATURES = [
  { label: '1 repository scan (up to 3 files)', included: true },
  { label: '1 basic ATS resume check', included: true },
  { label: '1 skill gap & career roadmap', included: true },
  { label: '1 AI mock interview session', included: true },
  { label: 'Job-description resume tailoring', included: false },
  { label: 'Full-repo OWASP security audit', included: false },
];

const PRO_FEATURES = [
  { strong: 'Unlimited', rest: 'full-repository code scans' },
  { strong: 'Deep OWASP security', rest: '& bug audits across all files' },
  { strong: 'ATS resume tailoring', rest: 'for every job description' },
  { strong: 'Unlimited', rest: 'AI technical mock interviews' },
  { strong: 'Unlimited', rest: 'skill gap reports & roadmaps' },
  { strong: 'Priority AI queue', rest: 'with faster turnaround' },
];

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && (window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function DevPricingPage() {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [isProcessing, setIsProcessing] = useState(false);
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { isDevPro } = useDevPremium();

  const priceDisplay = billing === 'monthly' ? '399' : '3,199';
  const periodLabel = billing === 'monthly' ? '/ month' : '/ year';
  const billingHint =
    billing === 'monthly'
      ? 'Ideal for active job search · No long-term lock-in'
      : '≈ ₹267/month · Save ₹1,589 compared to monthly';

  const handleUpgrade = async () => {
    if (!isAuthenticated) {
      toast.info('Sign in to upgrade your Developer account.');
      navigate('/login');
      return;
    }
    if (isDevPro) {
      toast.success('Your Dev Pro plan is already active.');
      navigate('/dashboard');
      return;
    }

    setIsProcessing(true);
    try {
      const orderRes = await api.post('/payments/dev-pro/create-order', {
        billingCycle: billing,
      });
      const { orderId, amount, keyId, mode } = orderRes.data || {};
      if (!orderId) {
        throw new Error('Could not initialize payment order.');
      }

      if (mode === 'demo' || String(orderId).startsWith('order_mock_')) {
        await api.post('/payments/verify', {
          razorpayOrderId: orderId,
          razorpayPaymentId: 'pay_mock_' + Date.now(),
          razorpaySignature: 'mock_signature',
        });
        toast.success('Dev Pro unlocked! Welcome aboard.');
        window.location.href = '/dashboard';
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        toast.error('Could not load Razorpay checkout. Please check your connection.');
        setIsProcessing(false);
        return;
      }

      const rzp = new (window as any).Razorpay({
        key: keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount,
        currency: 'INR',
        name: 'PrepLens Studio',
        description:
          billing === 'monthly'
            ? 'Dev Pro — 1 Month Access'
            : 'Dev Pro — 1 Year Access',
        order_id: orderId,
        prefill: {
          name: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '',
          email: user?.email || '',
        },
        theme: {
          color: '#142D55',
        },
        handler: async (response: any) => {
          try {
            const verifyRes = await api.post('/payments/verify', {
              razorpayOrderId: response.razorpay_order_id || orderId,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            if (verifyRes.data?.status === 'success') {
              toast.success('Payment verified! Dev Pro is now active.');
              window.location.href = '/dashboard';
            } else {
              toast.error('Payment verification failed. Contact support if debited.');
            }
          } catch (err: any) {
            toast.error(
              err?.response?.data?.error || 'Could not verify payment. Please contact support.'
            );
          } finally {
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => setIsProcessing(false),
        },
      });

      rzp.on('payment.failed', () => {
        toast.error('Payment was cancelled or failed.');
        setIsProcessing(false);
      });
      rzp.open();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.error || 'Unable to start checkout right now. Please try again.'
      );
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#F7F6F2] text-slate-900 font-sans">
      <header className="bg-white/95 backdrop-blur border-b border-slate-200/80 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 px-1 text-slate-600 hover:text-[#142D55] transition-colors text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Back to Dashboard</span>
          </button>

          <div className="flex items-center gap-2">
            <img
              src="/preplens-logo.jpg"
              alt="PrepLens"
              className="w-7 h-7 rounded-full object-cover border border-slate-200"
            />
            <span className="text-base font-bold text-[#142D55] tracking-tight">
              PrepLens <span className="font-medium text-slate-500">Studio</span>
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="text-center max-w-xl mx-auto mb-8 sm:mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E05644] mb-2">
            Developer Plans
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold text-[#142D55] tracking-tight leading-tight mb-3">
            Simple monthly pricing for your job hunt
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Pay only for the months you are actively interviewing, auditing repositories, and
            tailoring resumes.
          </p>

          <div className="mt-6 inline-flex items-center p-1 bg-white border border-slate-200 rounded-lg shadow-xs">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`px-4 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                billing === 'monthly'
                  ? 'bg-[#142D55] text-white'
                  : 'text-slate-600 hover:text-[#142D55]'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBilling('yearly')}
              className={`px-4 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                billing === 'yearly'
                  ? 'bg-[#142D55] text-white'
                  : 'text-slate-600 hover:text-[#142D55]'
              }`}
            >
              <span>Yearly</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  billing === 'yearly'
                    ? 'bg-[#F06E5D] text-white'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                -33%
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Free Tier */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#142D55]">Developer Free</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Try the audit &amp; interview tools once
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                  Starter
                </span>
              </div>

              <div className="pb-5 mb-5 border-b border-slate-100 flex items-baseline gap-1.5">
                <span className="text-3xl sm:text-4xl font-bold text-[#142D55]">₹0</span>
                <span className="text-xs text-slate-500 font-medium">/ forever</span>
              </div>

              <ul className="space-y-3">
                {FREE_FEATURES.map((item) => (
                  <li key={item.label} className="flex items-start gap-2.5 text-sm">
                    {item.included ? (
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <X className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                    )}
                    <span className={item.included ? 'text-slate-700' : 'text-slate-400'}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
              className="w-full mt-7 h-11 rounded-lg border-slate-300 text-[#142D55] hover:bg-slate-50 font-semibold text-sm cursor-pointer"
            >
              {isAuthenticated ? 'Continue on Free' : 'Get Started Free'}
            </Button>
          </div>

          {/* Pro Tier */}
          <div className="bg-[#142D55] text-white rounded-2xl border border-[#1E3F73] p-6 sm:p-7 flex flex-col justify-between shadow-lg">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-white">Dev Pro</h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Everything unlocked for serious job prep
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#142D55] bg-white px-2.5 py-1 rounded-md">
                  {billing === 'monthly' ? 'Most Popular' : 'Best Value'}
                </span>
              </div>

              <div className="pb-5 mb-5 border-b border-white/15">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl sm:text-4xl font-bold text-white">
                    ₹{priceDisplay}
                  </span>
                  <span className="text-xs text-slate-300 font-medium">{periodLabel}</span>
                </div>
                <p className="text-xs text-slate-300 mt-1.5">{billingHint}</p>
              </div>

              <ul className="space-y-3">
                {PRO_FEATURES.map((item) => (
                  <li key={item.strong + item.rest} className="flex items-start gap-2.5 text-sm">
                    <Check className="w-4 h-4 text-[#F06E5D] shrink-0 mt-0.5" />
                    <span className="text-slate-100">
                      <strong className="font-semibold text-white">{item.strong}</strong>{' '}
                      {item.rest}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <Button
              type="button"
              disabled={isProcessing}
              onClick={handleUpgrade}
              className="w-full mt-7 h-11 rounded-lg bg-[#F06E5D] hover:bg-[#e55d4b] text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
            >
              {isProcessing ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Opening Checkout...
                </span>
              ) : isDevPro ? (
                'Dev Pro Active — Go to Dashboard'
              ) : billing === 'monthly' ? (
                'Unlock Dev Pro · ₹399 / mo'
              ) : (
                'Unlock Dev Pro · ₹3,199 / yr'
              )}
            </Button>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Instant activation after payment
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            256-bit SSL secured by Razorpay
          </span>
        </div>
      </main>
    </div>
  );
}
