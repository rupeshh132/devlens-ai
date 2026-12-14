import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Crown, X, Trophy, Zap, BrainCircuit, FileText, BookmarkCheck } from 'lucide-react';
import { learnApi } from '../../lib/learn-api';
import { hasAuthToken } from '../../lib/lockerStorage';

interface PaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  featureName: string;
  featureDescription: string;
}

const highlights = [
  { icon: BrainCircuit, label: '100 AI Doubt Solver Questions / Day (vs 5 Free)' },
  { icon: FileText, label: '100% Full Syllabus, Master Notes PDFs & Full PYQ Vault' },
  { icon: BookmarkCheck, label: 'Unlimited Mock Tests, Mistake Locker Drills & Heatmap' },
  { icon: Zap, label: 'AI Self-Healing Study Roadmap & Tier-1 Crash Mode' },
  { icon: Trophy, label: 'Monthly Topper Awards: ₹2,100 Cash + Trophy & +200 XP Referrals' },
];

export function PaywallModal({ isOpen, onClose, featureName, featureDescription }: PaywallModalProps) {
  const navigate = useNavigate();
  const modalRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen && hasAuthToken()) {
      learnApi.post('/profile/paywall-hit').catch(() => {});
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const appRoot = document.getElementById('root');
    appRoot?.setAttribute('inert', '');
    appRoot?.setAttribute('aria-hidden', 'true');

    const getFocusables = () =>
      Array.from(
        modalRef.current?.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        ) ?? []
      );
    getFocusables()[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const list = getFocusables();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      appRoot?.removeAttribute('inert');
      appRoot?.removeAttribute('aria-hidden');
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="paywall-modal-title"
        className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden z-10"
      >
        {/* Header */}
        <div className="bg-[#16325C] px-6 pt-8 pb-12 text-white text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 min-w-[44px] min-h-[44px] flex items-center justify-center text-white/80 hover:text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="w-14 h-14 bg-[#4A7B9D]/30 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-[#8DB4C9]/40">
            <Crown className="w-7 h-7 text-amber-300" />
          </div>
          <h2 id="paywall-modal-title" className="text-xl font-extrabold mb-1 text-white">Premium Feature</h2>
          <p className="text-[#DCE9F1] text-sm font-semibold">{featureName}</p>
        </div>

        {/* Content - overlapping the header */}
        <div className="relative -mt-6 bg-white rounded-t-3xl px-6 pt-5 pb-6">
          <p className="text-slate-600 text-sm text-center mb-5">{featureDescription}</p>

          {/* Highlights */}
          <ul className="space-y-2.5 mb-6">
            {highlights.map((h) => (
              <li key={h.label} className="flex items-center gap-3 text-sm text-slate-700">
                <div className="w-7 h-7 bg-[#EAF1F6] rounded-lg flex items-center justify-center flex-shrink-0">
                  <h.icon className="w-4 h-4 text-[#16325C]" />
                </div>
                {h.label}
              </li>
            ))}
          </ul>

          {/* CTA */}
          <button
            onClick={() => { onClose(); navigate('/learn/pricing'); }}
            className="w-full bg-[#16325C] hover:bg-[#0F2445] text-white font-bold py-3.5 rounded-xl transition-colors cursor-pointer"
          >
            Upgrade to Premium
          </button>
          <button
            onClick={onClose}
            className="w-full text-slate-400 text-sm mt-2 py-2 hover:text-slate-600 transition-colors"
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
