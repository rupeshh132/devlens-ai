import { useState, useEffect, useMemo } from 'react';
import { 
  Flame, Trophy, CheckCircle2, Sparkles, 
  ChevronLeft, ChevronRight, X, Calendar as CalendarIcon, 
  Share2, Award, ArrowRight, Zap, RotateCcw
} from 'lucide-react';
import { 
  getStreakData, subscribeToStreakUpdates, 
  getTodayDateString, reconcileStreakWithServer, hasAuthToken, type StreakState, type DailyActivityRecord 
} from '../../lib/lockerStorage';
import { learnApi } from '../../lib/learn-api';
import { getQuestionForDate, getQuestionById, type DailyQuestionItem } from '../../lib/dailyQuestionService';

interface StreakCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetClass?: string;
  onSolveTodayClick?: () => void;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Compute high-contrast tile classes for a calendar day without double concentric rings. */
function getDayCellClasses(opts: {
  isSolved: boolean;
  isToday: boolean;
  isPastMissed: boolean;
  isSelected: boolean;
}): string {
  const { isSolved, isToday, isPastMissed, isSelected } = opts;

  if (isSolved) {
    return isSelected
      ? 'bg-amber-500 text-white font-bold border-2 border-[#16325C] shadow-sm'
      : 'bg-amber-500 text-white font-bold border border-amber-600 hover:bg-amber-600 shadow-xs';
  }

  if (isToday) {
    return isSelected
      ? 'bg-[#16325C] text-white font-extrabold border border-[#16325C] shadow-sm'
      : 'bg-[#EAF1F6] text-[#16325C] font-extrabold border-2 border-[#16325C] hover:bg-[#DCE9F1]';
  }

  if (isPastMissed) {
    return isSelected
      ? 'bg-slate-700 text-white font-bold border border-slate-800 shadow-xs'
      : 'bg-slate-200/80 text-slate-600 font-medium border border-slate-300 hover:bg-slate-200 hover:text-slate-900';
  }

  // Upcoming days: crisp readable white tile so future dates never look washed-out
  return isSelected
    ? 'bg-[#16325C] text-white font-bold border border-[#16325C] shadow-xs'
    : 'bg-white text-slate-700 font-semibold border border-[#C9DAE6] hover:border-[#4A7B9D] hover:bg-[#EAF1F6] hover:text-[#16325C]';
}

export function StreakCalendarModal({ 
  isOpen, 
  onClose, 
  targetClass = 'Class 11',
  onSolveTodayClick 
}: StreakCalendarModalProps) {
  const [streakData, setStreakData] = useState<StreakState>(() => getStreakData());
  const todayStr = useMemo(() => getTodayDateString(), []);
  
  // Date navigator: starts on current month & year
  const [viewDate, setViewDate] = useState(() => new Date());
  
  // Selected day in calendar to inspect (defaults to today)
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);
  const [shareCopied, setShareCopied] = useState(false);

  // Whenever modal opens or mounts, always re-fetch the latest storage state
  useEffect(() => {
    if (isOpen) {
      const fresh = getStreakData();
      setStreakData(fresh);
      const today = getTodayDateString();
      setSelectedDateStr(today);
      setViewDate(new Date());
      // Sync calendar view strictly with verified PostgreSQL records
      if (hasAuthToken()) {
        learnApi.get('/leaderboard/me').then((res) => {
          if (res?.data) {
            setStreakData(reconcileStreakWithServer(res.data));
          }
        }).catch(() => {});
      }
    }
  }, [isOpen]);

  // Keep synced with any background storage updates
  useEffect(() => {
    const unsub = subscribeToStreakUpdates((latest) => {
      setStreakData(latest);
    });
    return unsub;
  }, []);

  // Lock body scroll and handle Escape key
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Real XP sum from history records
  const totalXp = useMemo(() => {
    let sum = 0;
    if (streakData.activityHistory) {
      Object.values(streakData.activityHistory).forEach((rec: DailyActivityRecord) => {
        sum += (typeof rec.xpEarned === 'number' ? rec.xpEarned : 50);
      });
    }
    if (streakData.solvedToday && !streakData.activityHistory?.[todayStr]) {
      sum += 25;
    }
    return sum;
  }, [streakData, todayStr]);

  if (!isOpen) return null;

  const currentYear = viewDate.getFullYear();
  const currentMonth = viewDate.getMonth();

  const realNow = new Date();
  const currentRealYear = realNow.getFullYear();
  const currentRealMonth = realNow.getMonth();
  const isViewingCurrentMonth = currentYear === currentRealYear && currentMonth === currentRealMonth;

  const handlePrevMonth = () => {
    const nextDate = new Date(currentYear, currentMonth - 1, 1);
    setViewDate(nextDate);
    const nextY = nextDate.getFullYear();
    const nextM = nextDate.getMonth();
    if (nextY === currentRealYear && nextM === currentRealMonth) {
      setSelectedDateStr(todayStr);
    } else {
      setSelectedDateStr(`${nextY}-${String(nextM + 1).padStart(2, '0')}-01`);
    }
  };

  const handleNextMonth = () => {
    const nextDate = new Date(currentYear, currentMonth + 1, 1);
    setViewDate(nextDate);
    const nextY = nextDate.getFullYear();
    const nextM = nextDate.getMonth();
    if (nextY === currentRealYear && nextM === currentRealMonth) {
      setSelectedDateStr(todayStr);
    } else {
      setSelectedDateStr(`${nextY}-${String(nextM + 1).padStart(2, '0')}-01`);
    }
  };

  const handleJumpToToday = () => {
    const todayNow = new Date();
    setViewDate(todayNow);
    setSelectedDateStr(todayStr);
  };

  // Calendar matrix calculations
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay(); // 0 is Sun

  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanksArray = Array.from({ length: firstDayIndex }, (_, i) => i);

  // Selected date details
  const selectedRecord: DailyActivityRecord | undefined = streakData.activityHistory?.[selectedDateStr];
  const questionFromRecord = selectedRecord?.questionId ? getQuestionById(selectedRecord.questionId) : undefined;
  const selectedQuestion: DailyQuestionItem = questionFromRecord || getQuestionForDate(selectedDateStr, targetClass);
  const isSelectedDateSolved = !!selectedRecord || (streakData.solvedToday && selectedDateStr === todayStr);
  const isSelectedDateToday = selectedDateStr === todayStr;
  const isSelectedDateFuture = selectedDateStr > todayStr;

  // Real consistent metrics (purging any legacy dummy values)
  const totalActiveDays = Object.keys(streakData.activityHistory || {}).length + (streakData.solvedToday && !streakData.activityHistory?.[todayStr] ? 1 : 0);
  const displayLongestStreak = totalActiveDays > 0 ? Math.max(streakData.longestStreak, streakData.streak) : streakData.streak;
  
  const handleShareStreak = () => {
    const text = `🔥 My PrepLens ${targetClass} PYQ Streak:\n• Current Streak: ${streakData.streak} Days\n• Longest Streak: ${displayLongestStreak} Days\n• Total Active Days: ${totalActiveDays}\n• Habit XP: +${totalXp} XP\nCan you beat my streak? 🚀`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    }
  };

  const handleSolveTodayAction = () => {
    onClose();
    if (onSolveTodayClick) {
      onSolveTodayClick();
    }
    setTimeout(() => {
      const card = document.querySelector('[data-daily-pyq-card]');
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 120);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-hidden">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog (PrepLens High-Contrast Academic Theme) */}
      <div className="relative bg-white border border-[#C9DAE6] rounded-2xl max-w-2xl md:max-w-4xl w-full max-h-[92vh] shadow-2xl overflow-hidden flex flex-col text-slate-900 my-auto animate-in fade-in zoom-in-95 duration-200">
        
        {/* 1. Modal Top Bar (Deep Academic Navy Anchor Header) */}
        <div className="shrink-0 flex items-center justify-between px-5 sm:px-6 py-3.5 bg-[#16325C] text-white border-b border-[#0F2445]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-300/35 text-amber-300 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 fill-amber-300/90" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                  Daily Activity & Streak Calendar
                </h3>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/15 text-blue-50 border border-white/20">
                  {targetClass} PYQs
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Track daily consistency, solved PYQs, and habit milestones
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2. Four Hero Stats Strip (Crisp Full-Label KPI Cards) */}
        <div className="shrink-0 grid grid-cols-2 sm:grid-cols-4 gap-3 px-5 sm:px-6 py-3 bg-[#EAF1F6] border-b border-[#C9DAE6]">
          
          {/* Current Streak */}
          <div className="bg-white border border-[#C9DAE6] rounded-xl px-3.5 py-2.5 flex items-center gap-3 shadow-2xs">
            <div className="w-9 h-9 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 text-amber-600 fill-amber-500" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">Current Streak</div>
              <div className="text-base font-extrabold text-[#16325C] leading-tight">
                {streakData.streak} <span className="text-[11px] font-semibold text-slate-500">Day{streakData.streak === 1 ? '' : 's'}</span>
              </div>
            </div>
          </div>

          {/* Longest Streak */}
          <div className="bg-white border border-[#C9DAE6] rounded-xl px-3.5 py-2.5 flex items-center gap-3 shadow-2xs">
            <div className="w-9 h-9 rounded-lg bg-[#EAF1F6] border border-[#C9DAE6] flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4 text-[#16325C]" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">Longest Record</div>
              <div className="text-base font-extrabold text-[#16325C] leading-tight">
                {displayLongestStreak} <span className="text-[11px] font-semibold text-slate-500">Day{displayLongestStreak === 1 ? '' : 's'}</span>
              </div>
            </div>
          </div>

          {/* Total Solved Days */}
          <div className="bg-white border border-[#C9DAE6] rounded-xl px-3.5 py-2.5 flex items-center gap-3 shadow-2xs">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">Total Active</div>
              <div className="text-base font-extrabold text-[#16325C] leading-tight">
                {totalActiveDays} <span className="text-[11px] font-semibold text-slate-500">Day{totalActiveDays === 1 ? '' : 's'}</span>
              </div>
            </div>
          </div>

          {/* Streak XP */}
          <div className="bg-white border border-[#C9DAE6] rounded-xl px-3.5 py-2.5 flex items-center gap-3 shadow-2xs">
            <div className="w-9 h-9 rounded-lg bg-[#EAF1F6] border border-[#C9DAE6] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-[#4A7B9D]" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">Habit XP</div>
              <div className="text-base font-extrabold text-[#16325C] leading-tight">
                +{totalXp} <span className="text-[11px] font-semibold text-slate-500">XP</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Middle Content: Side-by-Side Calendar + Inspector on Desktop (Zero Clipping) */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 bg-white">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
            
            {/* Left Column: Month Header + Calendar Matrix */}
            <div className="md:col-span-7 flex flex-col gap-3">
              {/* Month Header Navigation */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h4 className="text-base sm:text-lg font-extrabold text-[#16325C]">
                    {MONTH_NAMES[currentMonth]} {currentYear}
                  </h4>
                  {!isViewingCurrentMonth && (
                    <button
                      onClick={handleJumpToToday}
                      type="button"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#EAF1F6] hover:bg-[#DCE9F1] text-[#16325C] border border-[#C9DAE6] transition-colors cursor-pointer"
                      title="Jump back to current month and today's date"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Today
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 bg-[#F4F7FA] rounded-xl p-1 border border-[#C9DAE6]">
                  <button
                    onClick={handlePrevMonth}
                    className="w-7 h-7 rounded-lg hover:bg-white flex items-center justify-center text-[#16325C] transition-colors cursor-pointer"
                    title="Previous Month"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleNextMonth}
                    className="w-7 h-7 rounded-lg hover:bg-white flex items-center justify-center text-[#16325C] transition-colors cursor-pointer"
                    title="Next Month"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Calendar Grid Container */}
              <div className="bg-[#F4F7FA] rounded-xl p-3 sm:p-3.5 border border-[#C9DAE6] flex-1 flex flex-col justify-between">
                <div>
                  {/* Weekday Labels */}
                  <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
                    {WEEKDAY_NAMES.map((d) => (
                      <div key={d} className="text-[11px] font-bold text-[#4A7B9D] uppercase tracking-wider py-0.5">
                        {d}
                      </div>
                    ))}
                  </div>

                  {/* Days Matrix */}
                  <div className="grid grid-cols-7 gap-1.5">
                    {/* Blank filler cells */}
                    {blanksArray.map((_, i) => (
                      <div key={`blank-${i}`} className="h-9 rounded-md bg-slate-200/35 border border-dashed border-slate-300/60" />
                    ))}

                    {/* Real month days */}
                    {daysArray.map((day) => {
                      const dayMonthStr = String(currentMonth + 1).padStart(2, '0');
                      const dayStr = String(day).padStart(2, '0');
                      const cellDateStr = `${currentYear}-${dayMonthStr}-${dayStr}`;
                      
                      const isToday = cellDateStr === todayStr;
                      const isSelected = cellDateStr === selectedDateStr;
                      const isSolved = !!streakData.activityHistory?.[cellDateStr] || (streakData.solvedToday && isToday);
                      const isPastMissed = !isSolved && cellDateStr < todayStr;

                      const cellClass = getDayCellClasses({
                        isSolved,
                        isToday,
                        isPastMissed,
                        isSelected,
                      });

                      const cellRecord = streakData.activityHistory?.[cellDateStr];
                      const cellXp = cellRecord?.xpEarned || 50;

                      return (
                        <button
                          key={cellDateStr}
                          type="button"
                          onClick={() => setSelectedDateStr(cellDateStr)}
                          className={`h-9 rounded-md flex items-center justify-center text-xs sm:text-sm transition-colors relative cursor-pointer ${cellClass}`}
                          title={`${cellDateStr}: ${isSolved ? `Solved (+${cellXp} XP)` : isToday ? "Today's Pending Challenge" : isPastMissed ? 'Missed' : 'Upcoming'}`}
                        >
                          <span>{day}</span>
                          {isSolved && (
                            <Flame className="w-2.5 h-2.5 text-amber-100 fill-amber-100 absolute bottom-1 right-1" />
                          )}
                          {isToday && !isSolved && (
                            <span className={`w-1.5 h-1.5 rounded-full absolute top-1.5 right-1.5 ${isSelected ? 'bg-amber-400' : 'bg-amber-500'}`} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Clean Legend Bar */}
                <div className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 pt-2.5 mt-3 border-t border-[#DCE5EC] text-[11px] font-medium text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-amber-500 border border-amber-600 inline-flex items-center justify-center">
                      <Flame className="w-2 h-2 text-white fill-white" />
                    </span>
                    Solved
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-[#16325C] border border-[#16325C] inline-flex items-center justify-center">
                      <span className="w-1 h-1 rounded-full bg-amber-400" />
                    </span>
                    Today / Selected
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-slate-200 border border-slate-300 inline-block" />
                    Missed
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-white border border-[#C9DAE6] inline-block" />
                    Upcoming
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Selected Date Inspector Card */}
            <div className="md:col-span-5 bg-[#F4F7FA] border border-[#C9DAE6] rounded-xl p-4 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4 text-[#16325C] shrink-0" />
                    <span className="text-xs sm:text-sm font-extrabold text-[#16325C]">
                      {new Date(selectedDateStr + 'T00:00:00').toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </span>
                    {isSelectedDateToday && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#16325C] text-white">
                        TODAY
                      </span>
                    )}
                  </div>

                  {/* Status Badge */}
                  {isSelectedDateSolved ? (
                    selectedRecord?.xpEarned === 25 ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        <CheckCircle2 className="w-3 h-3 text-amber-700" />
                        Streak Saved (+25 XP)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                        Completed (+{selectedRecord?.xpEarned || 50} XP)
                      </span>
                    )
                  ) : isSelectedDateToday ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                      <Zap className="w-3 h-3 text-amber-700" />
                      Pending Challenge
                    </span>
                  ) : isSelectedDateFuture ? (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white text-slate-600 border border-[#C9DAE6]">
                      Upcoming Challenge
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                      Missed Day
                    </span>
                  )}
                </div>

                {/* Question Details for that day */}
                <div className="bg-white rounded-lg p-3.5 border border-[#DCE5EC] space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#EAF1F6] text-[#16325C] border border-[#C9DAE6]">
                      {selectedQuestion.subject}
                    </span>
                    <span className="text-xs text-slate-700 font-semibold">
                      {selectedQuestion.topic}
                    </span>
                  </div>
                  <h5 className="text-sm font-bold text-[#16325C] leading-snug">
                    {selectedQuestion.title}
                  </h5>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-4">
                    {selectedQuestion.question}
                  </p>
                </div>
              </div>

              {/* Bottom Status / CTA inside Right Inspector */}
              {isSelectedDateToday && !isSelectedDateSolved ? (
                <div className="space-y-2 pt-1">
                  <p className="text-xs text-slate-700 font-medium">
                    Solve today's question on your dashboard to lock your streak!
                  </p>
                  <button
                    onClick={handleSolveTodayAction}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#16325C] hover:bg-[#0F2445] text-white transition-colors cursor-pointer shadow-xs"
                  >
                    Solve Today's PYQ (+50 XP)
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="bg-white/80 rounded-lg px-3 py-2 border border-[#DCE5EC] flex items-center justify-between text-xs text-slate-600">
                  <span>Daily PYQ Status</span>
                  <span className="font-bold text-[#16325C]">
                    {isSelectedDateSolved
                      ? `+${selectedRecord?.xpEarned || 50} XP Earned`
                      : isSelectedDateFuture
                        ? 'Unlocks at 12:00 AM'
                        : 'Practice Anytime'}
                  </span>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* 4. Modal Footer / Bottom Bar */}
        <div className="shrink-0 px-5 sm:px-6 py-3 bg-[#EAF1F6]/70 border-t border-[#C9DAE6] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2 text-slate-700 min-w-0">
            <Award className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong className="text-[#16325C]">Daily Habit:</strong> 1 PYQ a day builds to 365 mastered in a year.
            </span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <button
              onClick={handleShareStreak}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white hover:bg-[#F4F7FA] text-[#16325C] border border-[#C9DAE6] transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-[#4A7B9D]" />
              {shareCopied ? 'Stats Copied!' : 'Share Streak'}
            </button>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#16325C] hover:bg-[#0F2445] text-white transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
