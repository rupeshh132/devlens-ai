import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle, CheckCircle2, Sparkles, Bookmark, RefreshCw, ArrowRight, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { pickTrapDeck, type NcertTrapCard } from '../../data/ncertTrapData';
import { isItemSaved, saveLockerItem } from '../../lib/lockerStorage';

interface NcertTrapModalProps {
  isOpen: boolean;
  onClose: () => void;
  examGoal: string;
  subjectLabel?: string;
}

export function NcertTrapModal({ isOpen, onClose, examGoal, subjectLabel }: NcertTrapModalProps) {
  const [deck, setDeck] = useState<NcertTrapCard[]>([]);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<'FACT' | 'TRAP' | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [savedMap, setSavedMap] = useState<Record<string, boolean>>({});

  const resetDeck = () => {
    const picked = pickTrapDeck(examGoal, subjectLabel, 5);
    setDeck(picked);
    setIndex(0);
    setChoice(null);
    setCorrectCount(0);
    const savedInit: Record<string, boolean> = {};
    picked.forEach((c) => {
      savedInit[c.id] = isItemSaved(`[NCERT Trap] ${c.chapter}: ${c.twistedPhrase}`);
    });
    setSavedMap(savedInit);
  };

  useEffect(() => {
    if (isOpen) {
      resetDeck();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, examGoal, subjectLabel]);

  if (!isOpen || deck.length === 0) return null;

  const isFinished = index >= deck.length;
  const current = !isFinished ? deck[index] : null;
  const isRightAnswer = current && choice !== null && ((choice === 'TRAP') === current.isTrap);

  const handlePick = (picked: 'FACT' | 'TRAP') => {
    if (!current || choice !== null) return;
    setChoice(picked);
    if ((picked === 'TRAP') === current.isTrap) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleSaveToLocker = (card: NcertTrapCard) => {
    const title = `[NCERT Trap] ${card.chapter}: ${card.twistedPhrase}`;
    if (savedMap[card.id] || isItemSaved(title)) {
      toast.info('Already saved in your Revision Locker!');
      return;
    }
    saveLockerItem({
      type: 'NOTE',
      title,
      subtitle: `${card.subject} — ${card.chapter}`,
      content: `**Statement:** ${card.statement}\n\n**Verdict:** ${card.isTrap ? 'TRAP / TWISTED LINE' : 'EXACT NCERT FACT'}\n\n**Rule:** ${card.ruleSummary}`,
      tags: ['NCERT Trap', card.subject, card.chapter],
      personalNote: `Watch out for: "${card.twistedPhrase}"`,
      meta: { subject: card.subject, chapter: card.chapter },
    });
    setSavedMap((prev) => ({ ...prev, [card.id]: true }));
    toast.success('Saved NCERT Trap to Revision Locker!');
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-[#EAF1F6] border-b border-[#C9DAE6] text-[#16325C] flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 mb-1.5">
              <ShieldAlert className="w-3 h-3 text-amber-700" /> NCERT Line-by-Line Trap Drill
            </span>
            <h2 className="text-lg font-extrabold text-[#16325C] tracking-tight">
              Spot Exact Fact vs Twisted Exception
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white hover:bg-[#F4F7FA] text-slate-600 hover:text-[#16325C] border border-[#DCE5EC] transition-colors cursor-pointer"
            aria-label="Close NCERT trap trainer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {!isFinished && current ? (
            <>
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {current.subject} • {current.chapter}
                </span>
                <span>
                  Card {index + 1} / {deck.length} • Score: {correctCount}
                </span>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-base font-bold leading-relaxed">
                &ldquo;{current.statement}&rdquo;
              </div>

              {choice === null ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handlePick('FACT')}
                    className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 text-sm font-extrabold transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Exact NCERT Fact
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePick('TRAP')}
                    className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border-2 border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-900 text-sm font-extrabold transition-colors"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    Trap! Exception / Twist
                  </button>
                </div>
              ) : (
                <div
                  className={`p-4 rounded-2xl border space-y-2.5 ${
                    isRightAnswer
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border-rose-200 text-rose-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wider">
                      {isRightAnswer ? '✓ Nailed It!' : '✗ Careful — Examiner Trap!'} •{' '}
                      {current.isTrap ? 'Twisted Line (FALSE)' : 'Verified NCERT Fact (TRUE)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSaveToLocker(current)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                        savedMap[current.id]
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Bookmark className="w-3 h-3" />
                      {savedMap[current.id] ? 'Saved' : 'Save Trap'}
                    </button>
                  </div>
                  <p className="text-xs font-semibold">
                    Key Phrase: <span className="underline decoration-amber-500">{current.twistedPhrase}</span>
                  </p>
                  <p className="text-xs leading-relaxed opacity-90">{current.ruleSummary}</p>
                </div>
              )}

              {choice !== null && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setChoice(null);
                      setIndex((i) => i + 1);
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition-colors"
                  >
                    {index + 1 === deck.length ? 'See Summary' : 'Next Statement'} <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-4 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center mx-auto">
                <Sparkles className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900">
                  Drill Complete: {correctCount} / {deck.length} Spotting Accuracy!
                </h3>
                <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
                  Every &ldquo;Always / Never / Except&rdquo; word you catch saves −1 negative mark in the real exam hall.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetDeck}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Practice Another 5 Traps
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
