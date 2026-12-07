import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, Map, Trophy, Zap, LogOut, Crown, X, FileText, Bookmark, Flame, Menu, Search } from 'lucide-react';
import { cn } from '../lib/utils';
import { api } from '../lib/api';
import { FocusTimerWidget } from '../components/learn/FocusTimerWidget';
import {
  learnApi,
  fetchLearnProfileCached,
  invalidateLearnProfileCache,
  getLearnAuthToken,
  readLocalLearnSubscriptionStatus,
  resolveLearnSubscriptionStatus,
  syncLearnSubscriptionStorage,
  clearAllAuthSessionStorage,
} from '../lib/learn-api';
import { getStreakData, subscribeToStreakUpdates, resetStreakStateForLogout, reconcileStreakWithServer } from '../lib/lockerStorage';
import { StreakCalendarModal } from '../components/learn/StreakCalendarModal';
import { normalizeTargetClass } from '../lib/dailyQuestionService';

const GlobalSearchModal = lazy(() =>
  import('../components/learn/GlobalSearchModal').then(m => ({ default: m.GlobalSearchModal }))
);
const FormulaCheatSheetModal = lazy(() =>
  import('../components/learn/FormulaCheatSheetModal').then(m => ({ default: m.FormulaCheatSheetModal }))
);

export function LearnLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [showPhoneBanner, setShowPhoneBanner] = useState(false);
  const [bannerPhone, setBannerPhone] = useState('');
  const [savingBannerPhone, setSavingBannerPhone] = useState(false);
  const [streak, setStreak] = useState(() => getStreakData().streak);
  const [streakCalendarOpen, setStreakCalendarOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [examGoal, setExamGoal] = useState<string>(() => localStorage.getItem('learn_exam_goal') || 'Class 11');
  const [formulaJumpState, setFormulaJumpState] = useState<{ open: boolean; subjectId?: string; query?: string }>({ open: false });

  useEffect(() => {
    const handleGlobalSearchKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalSearchKey);
    return () => window.removeEventListener('keydown', handleGlobalSearchKey);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);

    // Check if Anmol Vishwakarma is logged in and auto-set his target goal to Class 9
    const rawName = (localStorage.getItem('learn_user_name') || '').toLowerCase();
    if (rawName.includes('anmol') && localStorage.getItem('learn_exam_goal') !== 'Class 9') {
      localStorage.setItem('learn_exam_goal', 'Class 9');
    }

    // Dynamic Route Title for Learn Section
    const path = location.pathname;
    const examGoal = localStorage.getItem('learn_exam_goal') || 'Class 11';
    let title = 'PrepLens Learn';

    if (path.includes('/learn/syllabus')) {
      title = `${examGoal} Syllabus Hub | PrepLens Learn`;
    } else if (path.includes('/learn/pyq')) {
      title = `${examGoal} PYQ Bank & Solutions | PrepLens Learn`;
    } else if (path.includes('/learn/locker')) {
      title = 'My Revision Locker | PrepLens Learn';
    } else if (path.includes('/learn/plan')) {
      title = 'AI Study Plan | PrepLens Learn';
    } else if (path.includes('/learn/tests')) {
      title = `${examGoal} Mock Tests & Quizzes | PrepLens Learn`;
    } else if (path.includes('/learn/leaderboard')) {
      title = 'National Leaderboard | PrepLens Learn';
    } else if (path.includes('/learn/topic/')) {
      title = 'Study Lesson & Notes | PrepLens Learn';
    } else {
      title = 'PrepLens Learn — CBSE Smart Learning';
    }

    document.title = title;
  }, [location.pathname]);

  const syncAuthFromStorage = useCallback(() => {
    const token = getLearnAuthToken();
    setIsAuthenticated(!!token);

    const streakInfo = getStreakData();
    setStreak(streakInfo.streak);

    const localSub = readLocalLearnSubscriptionStatus();
    setIsPro(localSub.isPaid);

    if (token) {
      const dismissed = localStorage.getItem('dismissed_phone_banner');
      fetchLearnProfileCached().then(data => {
        if (!getLearnAuthToken() || !data) return;
        if (data?.email) {
          localStorage.setItem('learn_user_email', String(data.email));
        }
        const resolvedSub = resolveLearnSubscriptionStatus(data);
        syncLearnSubscriptionStorage(resolvedSub);
        setIsPro(resolvedSub.isPaid);
        if (data?.examGoal) {
          const rawName = (localStorage.getItem('learn_user_name') || data?.fullName || '').toLowerCase();
          const resolvedGoal = rawName.includes('anmol') ? 'Class 9' : data.examGoal;
          localStorage.setItem('learn_exam_goal', resolvedGoal);
          setExamGoal(resolvedGoal);
        }
        if (!data?.phone && !dismissed) {
          setShowPhoneBanner(true);
        } else {
          setShowPhoneBanner(false);
        }
        learnApi.get('/leaderboard/me').then(meRes => {
          if (meRes?.data) {
            const reconciled = reconcileStreakWithServer(meRes.data);
            setStreak(reconciled.streak);
          }
        }).catch(() => {});
      }).catch(() => {});
    } else {
      invalidateLearnProfileCache();
      setIsAuthenticated(false);
      setIsPro(false);
      setShowPhoneBanner(false);
    }
  }, []);

  useEffect(() => {
    syncAuthFromStorage();
  }, [location.pathname, syncAuthFromStorage]);

  useEffect(() => {
    const handlePageShow = () => {
      syncAuthFromStorage();
    };
    const handleStorageChange = () => {
      syncAuthFromStorage();
    };
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [syncAuthFromStorage]);

  const handleSaveBannerPhone = async () => {
    const clean = bannerPhone.replace(/\D/g, '').slice(0, 10);
    if (clean.length !== 10) return;
    setSavingBannerPhone(true);
    try {
      await learnApi.put('/profile/phone', { phone: clean });
      setShowPhoneBanner(false);
      localStorage.setItem('dismissed_phone_banner', 'true');
      invalidateLearnProfileCache();
    } catch (e) {
      // ignore
    } finally {
      setSavingBannerPhone(false);
    }
  };

  const handleDismissBanner = () => {
    setShowPhoneBanner(false);
    localStorage.setItem('dismissed_phone_banner', 'true');
  };

  const handleLogout = () => {
    const hadMainToken = !!localStorage.getItem('preplens_access_token');
    if (hadMainToken) {
      api.post('/auth/logout').catch(() => {});
    }
    clearAllAuthSessionStorage();
    queryClient.setQueryData(['currentUser'], null);
    queryClient.clear();
    setIsAuthenticated(false);
    setIsPro(false);
    setShowPhoneBanner(false);
    setStreak(0);
    resetStreakStateForLogout();
    navigate('/learn/login', { replace: true });
  };

  // Real-time synchronization for daily streak and modal opening
  useEffect(() => {
    const unsub = subscribeToStreakUpdates((latest) => {
      setStreak(latest.streak);
    });

    const handleOpenCalendar = () => setStreakCalendarOpen(true);
    window.addEventListener('preplens_open_streak_modal', handleOpenCalendar);

    return () => {
      unsub();
      window.removeEventListener('preplens_open_streak_modal', handleOpenCalendar);
    };
  }, []);

  const navItems = [
    { name: 'Syllabus', href: '/learn/syllabus', icon: BookOpen },
    { name: 'Smart PYQs', href: '/learn/pyq', icon: FileText },
    { name: 'My Locker', href: '/learn/locker', icon: Bookmark },
    { name: 'Study Plan', href: '/learn/plan', icon: Map },
    { name: 'Tests', href: '/learn/tests', icon: Zap },
    { name: 'Leaderboard', href: '/learn/leaderboard', icon: Trophy },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FA] flex flex-col font-sans overflow-x-clip">
      {/* Top Navbar */}
      <header className="bg-white border-b border-[#DCE5EC] sticky top-0 z-30 shadow-2xs print:hidden">
        <div className="w-full pl-2.5 sm:pl-4 pr-3 sm:pr-5 max-w-full">
          <div className="flex items-center justify-between h-16 gap-2">
            {/* 1. Left: Brand Logo (Links to PrepLens Home) */}
            <div className="flex items-center shrink-0">
              <Link
                to="/"
                title="Go to PrepLens Home"
                aria-label="PrepLens Learn — Go to Home"
                className="flex items-center gap-2 select-none group rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#4A7B9D]/50 transition-opacity hover:opacity-95"
              >
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden shadow-2xs border border-[#8DB4C9] ring-2 ring-[#16325C]/10 bg-white shrink-0 transition-transform duration-200 group-hover:scale-105">
                  <img src="/preplens-logo.jpg" alt="PrepLens Learn Logo" className="w-full h-full object-cover rounded-full" />
                </div>
                <span className="text-base sm:text-lg xl:text-xl font-bold text-[#16325C] tracking-tight whitespace-nowrap">
                  PrepLens <span className="text-[#4A7B9D]">Learn</span>
                </span>
              </Link>
            </div>

            {/* 2. Middle: Navigation Links (Fits cleanly at 1280px without horizontal overflow) */}
            <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 mx-auto min-w-0">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={cn(
                    "inline-flex items-center px-2 xl:px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-[#4A7B9D]/40",
                    location.pathname === item.href
                      ? "bg-[#EAF1F6] text-[#16325C] font-bold border border-[#C9DAE6]"
                      : "text-slate-600 hover:bg-[#F4F7FA] hover:text-[#16325C]"
                  )}
                >
                  <item.icon className={cn("h-3.5 w-3.5 mr-1 shrink-0", 
                    location.pathname === item.href ? "text-[#16325C]" : "text-slate-400"
                  )} />
                  {item.name}
                </Link>
              ))}
            </nav>

            {/* 3. Right: Action Badges & Student Profile */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSearchModalOpen(true)}
                className="inline-flex items-center gap-1.5 bg-[#F4F7FA] hover:bg-[#EAF1F6] border border-[#DCE5EC] text-[#16325C] p-2 sm:px-2.5 sm:py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                title="Quick Search (Ctrl+K)"
                aria-label="Open Quick Search"
              >
                <Search className="w-3.5 h-3.5 text-[#4A7B9D] shrink-0" />
                <span className="hidden 2xl:inline">Search</span>
                <kbd className="hidden 2xl:inline-block text-[10px] font-bold bg-white border border-[#DCE5EC] text-slate-500 px-1.5 rounded">Ctrl K</kbd>
              </button>

              {!isPro && (
                <Link 
                  to="/learn/pricing" 
                  className="inline-flex items-center gap-1 bg-[#16325C] hover:bg-[#0F2445] text-white text-xs font-bold px-2.5 sm:px-3 py-1.5 rounded-full shadow-2xs transition-colors whitespace-nowrap"
                >
                  <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="hidden sm:inline">Upgrade to Pro</span>
                  <span className="sm:hidden">Pro</span>
                </Link>
              )}
              
              <button
                type="button"
                onClick={() => setStreakCalendarOpen(true)}
                className="inline-flex items-center gap-1 sm:gap-1.5 bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 hover:border-amber-300 text-amber-900 px-2 sm:px-2.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                title="Click to view Activity Streak Calendar"
              >
                <Flame className="w-3.5 h-3.5 text-amber-600 fill-amber-500 shrink-0" />
                <span>{streak}d<span className="hidden sm:inline"> Streak</span></span>
              </button>

              {isAuthenticated ? (
                <div className="flex items-center gap-1">
                  <Link 
                    to="/learn/profile" 
                    className="flex items-center gap-1.5 sm:gap-2 text-xs xl:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 p-1 sm:px-3 sm:py-1.5 rounded-full border border-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                    title="My Student Profile"
                  >
                    <div className="w-6 h-6 sm:w-5 sm:h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-black shrink-0">
                      {(localStorage.getItem('learn_user_name') || 'S').charAt(0).toUpperCase()}
                    </div>
                    <span className="hidden sm:inline max-w-[100px] truncate">
                      {(localStorage.getItem('learn_user_name') || 'Student').split(' ')[0]}
                    </span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="hidden sm:inline-flex items-center justify-center text-slate-400 hover:text-red-600 transition-colors p-1.5 rounded-lg hover:bg-red-50"
                    title="Logout"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex-shrink-0">
                  <Link
                    to="/learn/login"
                    className="relative inline-flex items-center px-3 sm:px-4 py-1.5 sm:py-2 border border-transparent text-xs sm:text-sm font-semibold rounded-lg text-white bg-blue-600 shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 whitespace-nowrap"
                  >
                    Sign In
                  </Link>
                </div>
              )}

              {/* Mobile Menu Toggle Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 ml-1"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile dropdown menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-4 space-y-1 shadow-lg animate-in fade-in slide-in-from-top-2 duration-150">
            {navItems.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "flex items-center px-3 py-2 text-sm font-semibold rounded-lg transition-colors",
                  location.pathname === item.href
                    ? "bg-blue-50 text-blue-700 font-bold"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <item.icon className={cn("h-4 w-4 mr-2.5 shrink-0", 
                  location.pathname === item.href ? "text-blue-600" : "text-slate-400"
                )} />
                {item.name}
              </Link>
            ))}
            {isAuthenticated && (
              <div className="pt-2 mt-2 border-t border-slate-100 flex items-center gap-2">
                <Link
                  to="/learn/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg bg-[#F4F7FA] text-[#16325C] text-xs font-bold border border-[#DCE5EC]"
                >
                  My Profile
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-bold"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Optional WhatsApp Opt-in Banner for Existing Users */}
      {showPhoneBanner && isAuthenticated && (
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white text-xs sm:text-sm px-4 py-2 shadow-sm flex flex-wrap items-center justify-between gap-3 z-20 print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-base">📲</span>
            <span className="font-medium">Get study roadmap updates & test reminders on WhatsApp:</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-white/15 rounded-lg px-2 py-1 text-white border border-white/25">
              <span className="text-xs text-emerald-100 mr-1.5 font-semibold">+91</span>
              <input
                type="tel"
                maxLength={10}
                placeholder="10-digit number"
                value={bannerPhone}
                onChange={e => setBannerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="bg-transparent text-white placeholder-emerald-100/60 text-xs outline-none w-28 font-medium"
              />
            </div>
            <button
              onClick={handleSaveBannerPhone}
              disabled={bannerPhone.length !== 10 || savingBannerPhone}
              className="bg-white text-emerald-800 px-3 py-1 rounded-lg text-xs font-bold hover:bg-emerald-50 disabled:opacity-50 transition-all shadow-sm"
            >
              {savingBannerPhone ? 'Saving...' : 'Save'}
            </button>
            <button
              onClick={handleDismissBanner}
              className="text-emerald-100 hover:text-white p-1 rounded-lg transition-colors ml-1"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 w-full px-3 sm:px-5 py-5 print:max-w-none print:p-0">
        <Outlet />
      </main>
      <div className="print:hidden">
        <FocusTimerWidget />
      </div>
      
      {/* Simple Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto print:hidden">
        <div className="w-full py-4 px-3 sm:px-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm text-slate-500">
          <p>&copy; {new Date().getFullYear()} PrepLens Learn. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/privacy" className="hover:text-[#16325C] transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-[#16325C] transition-colors">Terms</Link>
            <Link to="/refund" className="hover:text-[#16325C] transition-colors">Refunds</Link>
            <Link to="/disclaimer" className="hover:text-[#16325C] transition-colors">Disclaimer</Link>
            <a
              href="mailto:preplens.in@gmail.com"
              className="font-medium text-[#16325C] hover:text-brand-coral transition-colors"
            >
              preplens.in@gmail.com
            </a>
          </div>
        </div>
      </footer>

      {/* Global Activity Streak Calendar Modal */}
      {streakCalendarOpen && (
        <StreakCalendarModal
          isOpen={streakCalendarOpen}
          onClose={() => setStreakCalendarOpen(false)}
          targetClass={normalizeTargetClass(localStorage.getItem('learn_exam_goal') || 'Class 11')}
          onSolveTodayClick={() => {
            setStreakCalendarOpen(false);
            navigate('/learn/plan');
          }}
        />
      )}

      {/* Global Command Search (Ctrl+K) */}
      {searchModalOpen && (
        <Suspense fallback={null}>
          <GlobalSearchModal
            isOpen={searchModalOpen}
            onClose={() => setSearchModalOpen(false)}
            examGoal={examGoal}
            isPro={isPro}
            onOpenFormula={(subjectId, q) => setFormulaJumpState({ open: true, subjectId, query: q })}
          />
        </Suspense>
      )}

      {/* Global Formula Sheet Triggered from Search */}
      {formulaJumpState.open && (
        <Suspense fallback={null}>
          <FormulaCheatSheetModal
            isOpen={formulaJumpState.open}
            onClose={() => setFormulaJumpState({ open: false })}
            examGoal={examGoal}
            activeSubjectId={formulaJumpState.subjectId}
            initialSearchQuery={formulaJumpState.query}
          />
        </Suspense>
      )}
    </div>
  );
}
