import { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, Flame, Timer, Minimize2, Users, ShieldAlert } from 'lucide-react';
import { learnApi, invalidateLearnProfileCache } from '../../lib/learn-api';
import { toast } from 'sonner';

const FOCUS_SESSION_STORAGE_KEY = 'preplens_active_focus_session';

function getCurrentFocusOwner(): string {
  try {
    const token = localStorage.getItem('learn_token');
    const email = (localStorage.getItem('learn_user_email') || '').trim().toLowerCase();
    if (!token || !email) return 'guest';
    return email;
  } catch {
    return 'guest';
  }
}

// Peaceful 3-tone synthesizer chime via Web Audio API (C5 -> E5 -> G5)
const playCompletionChime = () => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const playTone = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
      gain.gain.setValueAtTime(0.12, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + duration);
    };

    playTone(523.25, 0, 0.35);      // C5
    playTone(659.25, 0.18, 0.35);   // E5
    playTone(783.99, 0.36, 0.75);   // G5
  } catch (e) {
    // Ignore if audio restricted by browser autoplay policy
  }
};

const saveSessionSnapshot = (data: {
  isActive: boolean;
  isPaused: boolean;
  selectedDurationMins: number;
  timeRemaining: number;
  isStrictMode: boolean;
  strictModeFailed: boolean;
  targetEndTime: number | null;
}) => {
  try {
    if (!data.isActive) {
      localStorage.removeItem(FOCUS_SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(
        FOCUS_SESSION_STORAGE_KEY,
        JSON.stringify({ ...data, ownerEmail: getCurrentFocusOwner() })
      );
    }
  } catch (e) {}
};

export function FocusTimerWidget() {
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedDurationMins, setSelectedDurationMins] = useState(25);
  const [timeRemaining, setTimeRemaining] = useState(25 * 60);
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Strict Mode State & Toggle
  const [isStrictMode, setIsStrictMode] = useState(false);
  const [strictModeFailed, setStrictModeFailed] = useState(false);
  const graceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // Live Stats State
  const [liveCount, setLiveCount] = useState(1);
  const [liveNames, setLiveNames] = useState<string[]>([]);
  
  const lastActivityRef = useRef<number>(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasStartedSessionRef = useRef<boolean>(false);

  // Restore session from localStorage on mount (survives F5 / page reload, strictly scoped to owner)
  useEffect(() => {
    try {
      const savedRaw = localStorage.getItem(FOCUS_SESSION_STORAGE_KEY);
      if (!savedRaw) return;
      const saved = JSON.parse(savedRaw);
      const currentOwner = getCurrentFocusOwner();
      if (!saved || !saved.ownerEmail || saved.ownerEmail !== currentOwner) {
        localStorage.removeItem(FOCUS_SESSION_STORAGE_KEY);
        return;
      }
      if (saved.isActive) {
        setSelectedDurationMins(saved.selectedDurationMins || 25);
        setIsStrictMode(!!saved.isStrictMode);
        setStrictModeFailed(!!saved.strictModeFailed);

        if (saved.isPaused) {
          setIsActive(true);
          setIsPaused(true);
          setTimeRemaining(saved.timeRemaining || 25 * 60);
        } else if (saved.targetEndTime) {
          const now = Date.now();
          const remaining = Math.floor((saved.targetEndTime - now) / 1000);
          if (remaining > 0) {
            setIsActive(true);
            setIsPaused(false);
            setTimeRemaining(remaining);
          } else {
            // Finished while away!
            localStorage.removeItem(FOCUS_SESSION_STORAGE_KEY);
            const wasStrict = saved.isStrictMode && !saved.strictModeFailed;
            logSessionToBackend(saved.selectedDurationMins, 'FOCUS_TIMER', wasStrict);
            playCompletionChime();
          }
        }
      }
    } catch (e) {
      localStorage.removeItem(FOCUS_SESSION_STORAGE_KEY);
    }
  }, []);

  // Focus Timer Logic with Anti-AFK (Idle) Detection & Periodic State Sync
  useEffect(() => {
    if (isActive && !isPaused && timeRemaining > 0) {
      timerRef.current = setInterval(() => {
        // Anti-Cheat: If user is inactive for 5 minutes (no mouse/keyboard), pause the timer!
        if (Date.now() - lastActivityRef.current > 5 * 60 * 1000) {
            setIsPaused(true);
            saveSessionSnapshot({
              isActive: true,
              isPaused: true,
              selectedDurationMins,
              timeRemaining,
              isStrictMode,
              strictModeFailed,
              targetEndTime: null
            });
            toast.error("Timer Paused 💤 Are you still studying? You went AFK!");
        } else {
            setTimeRemaining((prev) => {
              const next = prev - 1;
              // Sync to localStorage every 5 seconds
              if (next % 5 === 0) {
                saveSessionSnapshot({
                  isActive: true,
                  isPaused: false,
                  selectedDurationMins,
                  timeRemaining: next,
                  isStrictMode,
                  strictModeFailed,
                  targetEndTime: Date.now() + next * 1000
                });
              }
              return next;
            });
        }
      }, 1000);
    } else if (isActive && timeRemaining === 0) {
      handleCompleteFocusSession();
    }
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, isPaused, timeRemaining, selectedDurationMins, isStrictMode, strictModeFailed]);
  
  // Strict Mode Visibility Tracking (with 5-second Grace Window)
  useEffect(() => {
    const handleVisibility = async () => {
      // If Strict Mode is OFF, tab switching is completely safe!
      if (!isStrictMode || !isActive || isPaused || strictModeFailed) return;

      if (document.hidden) {
        // Tab hidden: Start 5-second grace window before penalty
        toast.warning("⚠️ Warning: Leaving this tab will break focus in 5 seconds!", {
          id: 'focus-grace-toast',
          duration: 5000,
        });

        graceTimerRef.current = setTimeout(async () => {
          setStrictModeFailed(true);
          try {
            await learnApi.post('/analytics/session/penalty');
            invalidateLearnProfileCache();
            window.dispatchEvent(new Event('study_session_logged'));
            toast.error("Focus Broken! 💔 Switched tabs for >5s. -20 XP Penalty & 1.5x Multiplier lost!");
          } catch (e) {
            toast.error("Focus Broken! 💔 Switched tabs for >5s. 1.5x Multiplier lost!");
          }
        }, 5000);
      } else {
        // Returned before 5 seconds!
        if (graceTimerRef.current) {
          clearTimeout(graceTimerRef.current);
          graceTimerRef.current = null;
          toast.dismiss('focus-grace-toast');
          toast.success("Focus saved! Stay on this tab to protect your 1.5x boost.", { duration: 3000 });
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      if (graceTimerRef.current) clearTimeout(graceTimerRef.current);
    };
  }, [isActive, isPaused, strictModeFailed, isStrictMode]);

  // Live Stats Polling
  useEffect(() => {
    const fetchLiveStats = async () => {
      if (!isActive && !isExpanded) return;
      try {
        await learnApi.post('/analytics/session/ping', { timerRunning: isActive && !isPaused });
        const res = await learnApi.get('/analytics/session/live-stats');
        if (res.data) {
          setLiveCount(res.data.activeCount);
          setLiveNames(res.data.activeNames || []);
        }
      } catch (e) {
        // silently fail
      }
    };
    
    fetchLiveStats();
    const interval = setInterval(fetchLiveStats, 30000);
    return () => clearInterval(interval);
  }, [isActive, isExpanded]);

  // Activity Tracking for AFK Detection during Active Focus Session
  useEffect(() => {
    const handleActivity = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('scroll', handleActivity);
    
    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('scroll', handleActivity);
    };
  }, []);

  const logSessionToBackend = async (minutes: number, type: 'FOCUS_TIMER', wasStrict: boolean) => {
    try {
      const response = await learnApi.post('/analytics/session/log', {
        durationMinutes: minutes,
        sessionType: type,
        wasStrict: wasStrict
      });
      if (wasStrict) {
        toast.success('🎉 +' + response.data.earnedXp + ' XP! Perfect Deep Focus Session (1.5x Multiplier)!');
      } else if (isStrictMode && strictModeFailed) {
        toast.success('+' + response.data.earnedXp + ' XP. Session completed, but strict multiplier was lost.');
      } else {
        toast.success('+' + response.data.earnedXp + ' XP. Study session completed!');
      }
      invalidateLearnProfileCache();
      window.dispatchEvent(new Event('study_session_logged'));
    } catch (error) {
      console.error('Failed to log session', error);
    }
  };

  const setDuration = (mins: number) => {
    if (isActive && !isPaused) return; 
    setSelectedDurationMins(mins);
    setTimeRemaining(mins * 60);
  };

  const handleStart = () => {
    if (!hasStartedSessionRef.current) {
      hasStartedSessionRef.current = true;
      learnApi.post('/analytics/session/start').catch(() => {});
    } else {
      learnApi.post('/analytics/session/ping', { timerRunning: true }).catch(() => {});
    }
    setIsActive(true);
    setIsPaused(false);
    lastActivityRef.current = Date.now(); // reset activity when manually playing
    const resetFailed = timeRemaining === selectedDurationMins * 60;
    if (resetFailed) {
      setStrictModeFailed(false); // reset strict mode on fresh start
    }
    saveSessionSnapshot({
      isActive: true,
      isPaused: false,
      selectedDurationMins,
      timeRemaining,
      isStrictMode,
      strictModeFailed: resetFailed ? false : strictModeFailed,
      targetEndTime: Date.now() + timeRemaining * 1000
    });
  };

  const handlePause = () => {
    learnApi.post('/analytics/session/ping', { timerRunning: false }).catch(() => {});
    setIsPaused(true);
    saveSessionSnapshot({
      isActive: true,
      isPaused: true,
      selectedDurationMins,
      timeRemaining,
      isStrictMode,
      strictModeFailed,
      targetEndTime: null
    });
  };

  const handleStop = () => {
    // Partial Credit logic: If active and user focused for >= 5 minutes, award partial XP!
    const elapsedSeconds = (selectedDurationMins * 60) - timeRemaining;
    const elapsedMins = Math.floor(elapsedSeconds / 60);

    if (isActive && elapsedMins >= 5) {
      const wasStrictSuccess = isStrictMode && !strictModeFailed;
      logSessionToBackend(elapsedMins, 'FOCUS_TIMER', wasStrictSuccess);
      toast.info(`Early stop: Saved ${elapsedMins} mins of study XP! 🎯`);
    }

    setIsActive(false);
    setIsPaused(false);
    hasStartedSessionRef.current = false;
    if (graceTimerRef.current) {
      clearTimeout(graceTimerRef.current);
      graceTimerRef.current = null;
      toast.dismiss('focus-grace-toast');
    }
    setTimeRemaining(selectedDurationMins * 60);
    setStrictModeFailed(false);
    saveSessionSnapshot({
      isActive: false,
      isPaused: false,
      selectedDurationMins,
      timeRemaining: selectedDurationMins * 60,
      isStrictMode,
      strictModeFailed: false,
      targetEndTime: null
    });
  };

  const handleCompleteFocusSession = () => {
    setIsActive(false);
    hasStartedSessionRef.current = false;
    if (graceTimerRef.current) {
      clearTimeout(graceTimerRef.current);
      graceTimerRef.current = null;
      toast.dismiss('focus-grace-toast');
    }
    playCompletionChime();
    const wasStrictSuccess = isStrictMode && !strictModeFailed;
    logSessionToBackend(selectedDurationMins, 'FOCUS_TIMER', wasStrictSuccess);
    setTimeRemaining(selectedDurationMins * 60);
    setStrictModeFailed(false);
    saveSessionSnapshot({
      isActive: false,
      isPaused: false,
      selectedDurationMins,
      timeRemaining: selectedDurationMins * 60,
      isStrictMode,
      strictModeFailed: false,
      targetEndTime: null
    });
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m.toString().padStart(2, '0') + ":" + s.toString().padStart(2, '0');
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'S';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  if (!isExpanded) {
    const pillBg = strictModeFailed
      ? 'bg-red-600 hover:bg-red-700 border-red-400/50'
      : isActive && isStrictMode
        ? 'bg-amber-600 hover:bg-amber-700 border-amber-300/50'
        : 'bg-[#16325C] hover:bg-[#0F2445] border-[#8DB4C9]/40';

    return (
      <button
        type="button"
        onClick={() => setIsExpanded(true)}
        className={`fixed bottom-[4.75rem] right-3 sm:right-auto sm:bottom-5 sm:left-5 text-white rounded-full ${isActive ? 'px-3 sm:px-3.5' : 'w-11 h-11 justify-center sm:w-auto sm:px-3.5'} min-h-[44px] sm:min-h-0 py-2 sm:py-2.5 shadow-lg border cursor-pointer transition-colors z-40 sm:z-50 flex items-center gap-2 ${pillBg}`}
        title={isActive ? 'Expand Focus Mode' : 'Open PrepLens Focus Mode'}
        aria-label={isActive ? 'Expand Focus Mode' : 'Open PrepLens Focus Mode'}
      >
        <Timer className="w-4 h-4 shrink-0" />
        <span className={`text-xs font-bold tracking-tight ${isActive ? 'inline' : 'hidden sm:inline'}`}>
          {isActive ? formatTime(timeRemaining) : 'Focus'}
        </span>
        {isActive && !isPaused && (
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
        )}
      </button>
    );
  }

  const durations = [15, 25, 50, 120];
  const totalSeconds = selectedDurationMins * 60;
  const remainingFraction = totalSeconds > 0 ? Math.max(0, Math.min(1, timeRemaining / totalSeconds)) : 1;
  const elapsedMinutes = Math.floor((totalSeconds - timeRemaining) / 60);
  const potentialXp = isStrictMode && !strictModeFailed
    ? Math.round(selectedDurationMins * 1.5)
    : selectedDurationMins;

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - remainingFraction);

  const headerBg = strictModeFailed
    ? 'bg-red-600'
    : isStrictMode
      ? 'bg-amber-600'
      : 'bg-[#16325C]';

  const ringStrokeColor = strictModeFailed
    ? '#DC2626'
    : isStrictMode
      ? '#D97706'
      : '#16325C';

  const avatarPalette = ['bg-[#16325C]', 'bg-[#4A7B9D]', 'bg-slate-700'];

  return (
    <div className="fixed bottom-[4.75rem] left-3 right-3 sm:right-auto sm:bottom-5 sm:left-5 sm:w-80 max-h-[75dvh] sm:max-h-[82dvh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-[#C9DAE6] z-50 animate-in slide-in-from-bottom-4">
      {/* Header (Explicit text-white to override global heading color) */}
      <div
        className={`px-4 py-3 text-white flex justify-between items-center cursor-pointer ${headerBg}`}
        onClick={() => setIsExpanded(false)}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <Flame className="w-3.5 h-3.5 text-amber-300" />
          </div>
          <h3 className="text-sm font-bold text-white tracking-tight truncate">
            PrepLens Focus Mode
          </h3>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsExpanded(false);
          }}
          className="hover:bg-white/15 text-white/90 hover:text-white p-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
          title="Minimize timer"
          aria-label="Minimize timer"
        >
          <Minimize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="p-4 space-y-3.5">
        {/* Live Peers Pill (Brand-matched avatars, zero ping animation) */}
        <div className="flex justify-center">
          <div className="bg-[#F4F7FA] rounded-full px-3 py-1 flex items-center gap-2 border border-[#DCE5EC]">
            <div className="flex -space-x-1.5">
              {liveNames.slice(0, 3).map((n, i) => (
                <span
                  key={i}
                  title={n}
                  className={`w-5 h-5 rounded-full border border-white text-[9px] font-bold text-white flex items-center justify-center ${avatarPalette[i % avatarPalette.length]}`}
                >
                  {getInitials(n)}
                </span>
              ))}
              {liveNames.length === 0 && (
                <Users className="w-3.5 h-3.5 text-[#4A7B9D]" />
              )}
            </div>
            <span className="text-[10px] font-bold text-[#16325C] tracking-wide uppercase">
              {liveCount} {liveCount === 1 ? 'student' : 'students'} focusing
            </span>
            <span className="inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </div>
        </div>

        {/* Circular SVG Countdown Ring */}
        <div className="flex justify-center">
          <div className="relative w-28 h-28 flex items-center justify-center">
            <svg className="w-28 h-28 -rotate-90" viewBox="0 0 108 108">
              <circle
                cx="54"
                cy="54"
                r={ringRadius}
                fill="none"
                stroke="#E2ECF3"
                strokeWidth="7"
              />
              <circle
                cx="54"
                cy="54"
                r={ringRadius}
                fill="none"
                stroke={ringStrokeColor}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-2xl font-extrabold font-mono tabular-nums tracking-tight ${strictModeFailed ? 'text-red-600' : 'text-[#16325C]'}`}>
                {formatTime(timeRemaining)}
              </span>
              <span className={`text-[10px] font-bold mt-0.5 ${strictModeFailed ? 'text-red-600' : isStrictMode ? 'text-amber-700' : 'text-[#4A7B9D]'}`}>
                {strictModeFailed ? 'Streak Broken' : `+${potentialXp} XP`}
              </span>
            </div>
          </div>
        </div>

        {/* Duration Selector (Idle) or Active Mode Pill */}
        {!isActive ? (
          <div className="space-y-2.5">
            <div className="grid grid-cols-4 gap-1 bg-[#F4F7FA] p-1 rounded-xl border border-[#DCE5EC]">
              {durations.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDuration(m)}
                  className={`py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    selectedDurationMins === m
                      ? 'bg-[#16325C] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-[#16325C] hover:bg-white/70'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>

            {/* Strict Mode Toggle Card */}
            <div
              className={`flex items-center justify-between px-3 py-2 rounded-xl border transition-colors ${
                isStrictMode
                  ? 'bg-amber-50/80 border-amber-200'
                  : 'bg-[#F4F7FA] border-[#DCE5EC]'
              }`}
            >
              <div className="flex items-center gap-2 text-left min-w-0">
                <Flame className={`w-4 h-4 shrink-0 ${isStrictMode ? 'text-amber-600 fill-amber-500' : 'text-[#4A7B9D]'}`} />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#16325C] flex items-center gap-1.5">
                    Strict Mode
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-extrabold uppercase ${
                        isStrictMode
                          ? 'bg-amber-200/80 text-amber-900'
                          : 'bg-[#E2ECF3] text-[#16325C]'
                      }`}
                    >
                      {isStrictMode ? '1.5x XP' : 'Standard'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-600 truncate">
                    {isStrictMode ? 'Stay on tab · -20 XP if broken' : 'Tab switching allowed freely'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsStrictMode(!isStrictMode)}
                aria-label="Toggle Strict Mode"
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  isStrictMode ? 'bg-amber-500' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                    isStrictMode ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center">
            <span
              className={`text-[11px] px-3 py-1 rounded-full font-bold flex items-center gap-1.5 border ${
                strictModeFailed
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : isStrictMode
                    ? 'bg-amber-50 text-amber-900 border-amber-200'
                    : 'bg-[#EAF1F6] text-[#16325C] border-[#C9DAE6]'
              }`}
            >
              {strictModeFailed ? (
                <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
              ) : (
                <Flame className={`w-3.5 h-3.5 ${isStrictMode ? 'text-amber-600 fill-amber-500' : 'text-[#4A7B9D]'}`} />
              )}
              {strictModeFailed
                ? 'Focus Broken · Boost Lost'
                : isStrictMode
                  ? 'Strict Mode · 1.5x Boost Active'
                  : 'Standard Focus · Tab Safe'}
            </span>
          </div>
        )}

        {/* Primary Action Controls */}
        <div className="flex items-center gap-2">
          {!isActive || isPaused ? (
            <button
              type="button"
              onClick={handleStart}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs ${
                isStrictMode
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-[#16325C] hover:bg-[#0F2445]'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              {isPaused ? 'Resume Focus' : 'Start Focus'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePause}
              className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              Pause
            </button>
          )}

          {isActive && (
            <button
              type="button"
              onClick={handleStop}
              className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              title={elapsedMinutes >= 5 ? `End and save ${elapsedMinutes} mins XP` : 'End session'}
            >
              <Square className="w-3 h-3 fill-rose-600" />
              End
            </button>
          )}
        </div>

        {/* Single Compact Context Footer */}
        <div
          className={`text-[11px] font-medium px-3 py-1.5 rounded-lg text-center border ${
            strictModeFailed
              ? 'bg-red-50 text-red-700 border-red-200'
              : isStrictMode
                ? 'bg-amber-50/70 text-amber-900 border-amber-200'
                : 'bg-[#F4F7FA] text-slate-600 border-[#DCE5EC]'
          }`}
        >
          {strictModeFailed
            ? 'Multiplier lost on tab switch. End & restart to retry.'
            : isActive
              ? elapsedMinutes >= 5
                ? `${elapsedMinutes} min logged — stopping now saves partial XP.`
                : 'Focus at least 5 mins to bank partial XP.'
              : isStrictMode
                ? `Stay focused ${selectedDurationMins}m -> +${potentialXp} XP (1.5x Boost)`
                : `Earn 1 XP/min (+${selectedDurationMins} XP) · Pause anytime`}
        </div>
      </div>
    </div>
  );
}
