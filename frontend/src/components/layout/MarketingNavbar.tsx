import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  GraduationCap,
  Code2,
  BookOpen,
  Cpu,
  ShieldCheck,
  Terminal,
  ArrowRight,
  Menu,
  X,
  Stethoscope,
  Atom,
  Award,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/logo';
import { cn } from '@/lib/utils';

type OpenMenu = 'categories' | 'courses' | null;

interface AcademicCourseItem {
  id: string;
  label: string;
  goal: string;
  badge: string;
  summary: string;
  href: string;
}

interface DeveloperCourseItem {
  id: string;
  title: string;
  shortTitle: string;
  category: 'Full Stack & Web' | 'AI & Data' | 'DSA & Systems' | 'Cloud, Security & QA';
  stack: string;
  href: string;
}

const ACADEMIC_CATEGORIES = [
  {
    title: 'Class 9 & Class 10 Foundations',
    subtitle: 'CBSE / NCERT Line-by-Line Notes, Video Studio & PYQs',
    icon: BookOpen,
    tracks: [
      { label: 'Class 9', goal: 'Class 9' },
      { label: 'Class 10', goal: 'Class 10' },
    ],
  },
  {
    title: 'Class 11 & Class 12 Senior',
    subtitle: 'PCM & PCB Board Mastery, Formulas & Chapter Tests',
    icon: GraduationCap,
    tracks: [
      { label: 'Class 11', goal: 'Class 11' },
      { label: 'Class 12', goal: 'Class 12' },
    ],
  },
  {
    title: 'NEET UG Medical',
    subtitle: 'NMC 79-Chapter Botany, Zoology, Chemistry & Physics',
    icon: Stethoscope,
    tracks: [{ label: 'Explore NEET UG', goal: 'NEET UG' }],
  },
  {
    title: 'JEE Mains & Advanced',
    subtitle: 'NTA 75-Q CBT Archives, IIT Dual-Paper & MSQ Drills',
    icon: Atom,
    tracks: [
      { label: 'JEE Mains', goal: 'JEE Mains' },
      { label: 'JEE Advanced', goal: 'JEE Advanced' },
    ],
  },
];

const DEVELOPER_CATEGORIES = [
  {
    title: 'Full Stack & Web',
    subtitle: 'Java 21 Spring Boot, MERN, Next.js 15 SaaS & React Native',
    count: 4,
    icon: Code2,
    href: '/courses?category=' + encodeURIComponent('Full Stack & Web'),
  },
  {
    title: 'AI, Agents & Data',
    subtitle: 'RAG Pipelines, LangGraph & MCP Servers, SQL & BI Analytics',
    count: 3,
    icon: Cpu,
    href: '/courses?category=' + encodeURIComponent('AI & Data'),
  },
  {
    title: 'DSA, System Design & Go',
    subtitle: 'LLD/HLD Interviews, Distributed Systems & Golang gRPC',
    count: 2,
    icon: Terminal,
    href: '/courses?category=' + encodeURIComponent('DSA & Systems'),
  },
  {
    title: 'Cloud, Security & QA',
    subtitle: 'DevOps K8s & AWS, OWASP Pentesting & Playwright SDET',
    count: 3,
    icon: ShieldCheck,
    href: '/courses?category=' + encodeURIComponent('Cloud, Security & QA'),
  },
];

const ALL_ACADEMIC_COURSES: AcademicCourseItem[] = [
  {
    id: 'class-9',
    label: 'Class 9 Foundation',
    goal: 'Class 9',
    badge: 'NCERT + PYQ',
    summary: 'Maths, Science & English foundations',
    href: '/learn/syllabus?goal=Class%209',
  },
  {
    id: 'class-10',
    label: 'Class 10 Board Special',
    goal: 'Class 10',
    badge: '105+ PYQs',
    summary: 'Step-marking solutions & board archive',
    href: '/learn/syllabus?goal=Class%2010',
  },
  {
    id: 'class-11',
    label: 'Class 11 PCM / PCB',
    goal: 'Class 11',
    badge: 'Core Track',
    summary: 'Physics, Chemistry, Maths & Biology',
    href: '/learn/syllabus?goal=Class%2011',
  },
  {
    id: 'class-12',
    label: 'Class 12 Boards & Prep',
    goal: 'Class 12',
    badge: 'Board + Sync',
    summary: 'Full syllabus, formulas & sample papers',
    href: '/learn/syllabus?goal=Class%2012',
  },
  {
    id: 'neet-ug',
    label: 'NEET UG Complete',
    goal: 'NEET UG',
    badge: '180 Qs Pattern',
    summary: 'Botany, Zoology, Chem & Physics CBT',
    href: '/learn/syllabus?goal=NEET%20UG',
  },
  {
    id: 'jee-mains',
    label: 'JEE Mains (NTA CBT)',
    goal: 'JEE Mains',
    badge: '75 Qs Shifts',
    summary: 'Rationalized PCM syllabus & shift PYQs',
    href: '/learn/syllabus?goal=JEE%20Mains',
  },
  {
    id: 'jee-advanced',
    label: 'JEE Advanced (IIT)',
    goal: 'JEE Advanced',
    badge: 'Paper 1 & 2',
    summary: 'SCQ, MSQ partial marking & numericals',
    href: '/learn/syllabus?goal=JEE%20Advanced',
  },
];

const ALL_DEVELOPER_COURSES: DeveloperCourseItem[] = [
  {
    id: 'track-java-fullstack',
    title: 'Master in Full Stack Java Development',
    shortTitle: 'Full Stack Java Development',
    category: 'Full Stack & Web',
    stack: 'Java 21 · Spring Boot 3 · React',
    href: '/courses?track=track-java-fullstack',
  },
  {
    id: 'track-mern-fullstack',
    title: 'Master in Full Stack MERN Development',
    shortTitle: 'Full Stack MERN Development',
    category: 'Full Stack & Web',
    stack: 'MongoDB · Express · React · Node',
    href: '/courses?track=track-mern-fullstack',
  },
  {
    id: 'track-nextjs-saas',
    title: 'Master in Next.js 15, TypeScript, PostgreSQL & Full-Stack SaaS',
    shortTitle: 'Next.js 15 & Full-Stack SaaS',
    category: 'Full Stack & Web',
    stack: 'TypeScript · App Router · Prisma',
    href: '/courses?track=track-nextjs-saas',
  },
  {
    id: 'track-react-native',
    title: 'Master in Mobile App Development (React Native, Expo & TypeScript)',
    shortTitle: 'Mobile Apps (React Native)',
    category: 'Full Stack & Web',
    stack: 'React Native · Expo Router · EAS',
    href: '/courses?track=track-react-native',
  },
  {
    id: 'track-ai-data',
    title: 'Master in AI & Data Engineering',
    shortTitle: 'AI & Data Engineering',
    category: 'AI & Data',
    stack: 'Python · FastAPI · RAG · Vector DB',
    href: '/courses?track=track-ai-data',
  },
  {
    id: 'track-agentic-ai',
    title: 'Master in Agentic AI, LangGraph, MCP & AI Automation',
    shortTitle: 'Agentic AI, LangGraph & MCP',
    category: 'AI & Data',
    stack: 'LangGraph · MCP Servers · Evals',
    href: '/courses?track=track-agentic-ai',
  },
  {
    id: 'track-data-analytics',
    title: 'Master in Data Analytics, SQL, Python & Business Intelligence',
    shortTitle: 'Data Analytics, SQL & BI',
    category: 'AI & Data',
    stack: 'Postgres Window SQL · Pandas · BI',
    href: '/courses?track=track-data-analytics',
  },
  {
    id: 'track-dsa-sysdesign',
    title: 'Master in DSA, System Design (LLD/HLD) & Interview Prep',
    shortTitle: 'DSA & System Design (LLD/HLD)',
    category: 'DSA & Systems',
    stack: 'Graphs · DP · Distributed Systems',
    href: '/courses?track=track-dsa-sysdesign',
  },
  {
    id: 'track-golang-grpc',
    title: 'Master in Golang, gRPC & High-Concurrency Microservices',
    shortTitle: 'Golang & gRPC Microservices',
    category: 'DSA & Systems',
    stack: 'Go · Goroutines · gRPC · Protobuf',
    href: '/courses?track=track-golang-grpc',
  },
  {
    id: 'track-devops-cloud',
    title: 'Master in DevOps & Cloud Engineering',
    shortTitle: 'DevOps & Cloud Engineering',
    category: 'Cloud, Security & QA',
    stack: 'Docker · Kubernetes · AWS · Terraform',
    href: '/courses?track=track-devops-cloud',
  },
  {
    id: 'track-cybersecurity',
    title: 'Master in Cybersecurity, Ethical Hacking & Web/API Pentesting',
    shortTitle: 'Cybersecurity & Pentesting',
    category: 'Cloud, Security & QA',
    stack: 'OWASP Top 10 · JWT · DevSecOps',
    href: '/courses?track=track-cybersecurity',
  },
  {
    id: 'track-playwright-qa',
    title: 'Master in QA Automation, Playwright & SDET Engineering',
    shortTitle: 'QA Automation & Playwright',
    category: 'Cloud, Security & QA',
    stack: 'Playwright TS · POM · CI Sharding',
    href: '/courses?track=track-playwright-qa',
  },
];

export function MarketingNavbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<'categories' | 'courses' | null>('courses');
  const navContainerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (navContainerRef.current && !navContainerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const clearHoverClose = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleHoverClose = () => {
    clearHoverClose();
    closeTimerRef.current = window.setTimeout(() => setOpenMenu(null), 160);
  };

  const handleOpenAcademicTrack = (goal: string, href?: string) => {
    try {
      localStorage.setItem('learn_exam_goal', goal);
    } catch {
      // ignore storage errors
    }
    setOpenMenu(null);
    setMobileOpen(false);
    navigate(href || `/learn/syllabus?goal=${encodeURIComponent(goal)}`);
  };

  const handleNavigateRoute = (href: string) => {
    setOpenMenu(null);
    setMobileOpen(false);
    navigate(href);
  };

  const staticNavLinks = [
    { label: 'Features', to: '/features' },
    { label: 'How It Works', to: '/how-it-works' },
    { label: 'Pricing', to: '/pricing' },
    { label: 'FAQ', to: '/faq' },
  ];

  return (
    <header
      ref={navContainerRef}
      className="fixed top-0 z-[100] w-full border-b border-[#E2E0DB]/90 bg-white/90 backdrop-blur-md shadow-[0_1px_12px_rgba(22,50,92,0.04)]"
    >
      <div className="w-full flex h-16 items-center justify-between gap-4 pl-2.5 sm:pl-4 pr-4 sm:pr-6">
        {/* Left: Brand Logo */}
        <div className="flex items-center shrink-0">
          <Logo size="sm" hideTextOnMobile={false} />
        </div>

        {/* Center: Modernised Pill Navigation */}
        <nav
          className="hidden lg:flex items-center gap-0.5 xl:gap-1 rounded-full border border-[#E2E0DB] bg-[#F7F6F2] p-1 shadow-2xs min-w-0"
          aria-label="Primary navigation"
        >
          {/* Categories Trigger */}
          <div
            onMouseEnter={() => {
              clearHoverClose();
              setOpenMenu('categories');
            }}
            onMouseLeave={scheduleHoverClose}
          >
            <button
              type="button"
              onClick={() => setOpenMenu((prev) => (prev === 'categories' ? null : 'categories'))}
              aria-expanded={openMenu === 'categories'}
              className={cn(
                'inline-flex items-center gap-1 xl:gap-1.5 rounded-full px-2.5 xl:px-3.5 py-1.5 text-xs font-bold transition-all outline-none focus-visible:ring-2 focus-visible:ring-[#16325C]/25 cursor-pointer whitespace-nowrap',
                openMenu === 'categories'
                  ? 'bg-[#16325C] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white hover:text-[#16325C]'
              )}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span>Categories</span>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 transition-transform duration-150 shrink-0',
                  openMenu === 'categories' && 'rotate-180'
                )}
              />
            </button>
          </div>

          {/* Courses Trigger */}
          <div
            onMouseEnter={() => {
              clearHoverClose();
              setOpenMenu('courses');
            }}
            onMouseLeave={scheduleHoverClose}
          >
            <button
              type="button"
              onClick={() => setOpenMenu((prev) => (prev === 'courses' ? null : 'courses'))}
              aria-expanded={openMenu === 'courses'}
              className={cn(
                'inline-flex items-center gap-1 xl:gap-1.5 rounded-full px-2.5 xl:px-3.5 py-1.5 text-xs font-bold transition-all outline-none focus-visible:ring-2 focus-visible:ring-[#16325C]/25 cursor-pointer whitespace-nowrap',
                openMenu === 'courses'
                  ? 'bg-[#16325C] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white hover:text-[#16325C]'
              )}
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0" />
              <span>Courses</span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.2 text-[10px] font-extrabold',
                  openMenu === 'courses'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#FF4B38]/10 text-[#FF4B38]'
                )}
              >
                19
              </span>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 transition-transform duration-150 shrink-0',
                  openMenu === 'courses' && 'rotate-180'
                )}
              />
            </button>
          </div>

          <div className="mx-0.5 xl:mx-1 h-4 w-px bg-[#E2E0DB] shrink-0" />

          {staticNavLinks.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'rounded-full px-2 xl:px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-[#16325C]/25',
                  active
                    ? 'bg-white text-[#16325C] font-bold shadow-2xs border border-[#DCE5EC]'
                    : 'text-slate-600 hover:bg-white/80 hover:text-[#16325C]'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Actions + Mobile Toggle */}
        <div className="flex items-center gap-1.5 xl:gap-2.5 shrink-0">
          <Link
            to="/learn/syllabus"
            title="Student Hub"
            aria-label="Student Hub"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#C9DAE6] bg-[#EAF1F6] px-2.5 xl:px-3 py-1.5 text-xs font-bold text-[#16325C] transition-colors hover:bg-[#DCE8F2] whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#4A7B9D] shrink-0" />
            <span className="hidden xl:inline">Student Hub</span>
          </Link>

          <Link to="/login" className="hidden sm:block">
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full font-bold text-[#16325C] hover:bg-[#F4F7FA] px-2.5 xl:px-3.5 text-xs whitespace-nowrap"
            >
              Log in
            </Button>
          </Link>

          <Link to="/register">
            <Button
              size="sm"
              className="bg-[#FF4B38] hover:bg-[#E8371E] text-white rounded-full font-bold text-xs min-h-[44px] sm:min-h-0 px-3.5 sm:px-4 shadow-sm transition-all flex items-center gap-1.5"
            >
              <span>Get Started</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-[#E2E0DB] bg-[#F7F6F2] p-2 text-[#16325C] hover:bg-white transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Desktop Mega-Menu: CATEGORIES */}
      {openMenu === 'categories' && (
        <div
          onMouseEnter={clearHoverClose}
          onMouseLeave={scheduleHoverClose}
          className="hidden lg:block border-t border-[#E2E0DB] bg-white/98 backdrop-blur-xl shadow-xl"
        >
          <div className="container mx-auto max-w-screen-2xl px-6 py-6">
            <div className="grid grid-cols-12 gap-6">
              {/* Academic & Entrance Wing */}
              <div className="col-span-6 rounded-2xl border border-[#DCE5EC] bg-[#F4F7FA]/75 p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[#DCE5EC] pb-3">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#4A7B9D]">
                      Academic &amp; Entrance Wing
                    </span>
                    <h3 className="text-base font-extrabold text-[#16325C]">
                      PrepLens Learn (Class 9–12, NEET &amp; JEE)
                    </h3>
                  </div>
                  <Link
                    to="/learn/pyq?track=ALL"
                    onClick={() => setOpenMenu(null)}
                    className="text-xs font-bold text-[#16325C] hover:text-[#4A7B9D] inline-flex items-center gap-1"
                  >
                    Smart PYQs <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {ACADEMIC_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <div
                        key={cat.title}
                        className="rounded-xl border border-[#DCE5EC] bg-white p-3.5 space-y-2.5 shadow-2xs hover:border-[#4A7B9D] transition-colors"
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="rounded-lg bg-[#EAF1F6] p-2 text-[#16325C] shrink-0">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#16325C]">{cat.title}</div>
                            <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{cat.subtitle}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {cat.tracks.map((tr) => (
                            <button
                              key={tr.goal}
                              type="button"
                              onClick={() => handleOpenAcademicTrack(tr.goal)}
                              className="rounded-lg border border-[#C9DAE6] bg-[#EAF1F6] px-2.5 py-1 text-[11px] font-bold text-[#16325C] hover:bg-[#16325C] hover:text-white transition-colors cursor-pointer"
                            >
                              {tr.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Developer Wing */}
              <div className="col-span-6 rounded-2xl border border-[#E2E0DB] bg-[#F7F6F2]/75 p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[#E2E0DB] pb-3">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF4B38]">
                      Software Engineering Wing
                    </span>
                    <h3 className="text-base font-extrabold text-[#16325C]">
                      PrepLens Developer Academy (12 Tracks)
                    </h3>
                  </div>
                  <Link
                    to="/courses"
                    onClick={() => setOpenMenu(null)}
                    className="text-xs font-bold text-[#FF4B38] hover:underline inline-flex items-center gap-1"
                  >
                    All Tracks <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {DEVELOPER_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.title}
                        type="button"
                        onClick={() => handleNavigateRoute(cat.href)}
                        className="text-left rounded-xl border border-[#E2E0DB] bg-white p-3.5 space-y-1.5 shadow-2xs hover:border-[#FF4B38] hover:shadow-sm transition-all cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className="rounded-lg bg-[#FFE9E5] p-1.5 text-[#FF4B38]">
                              <Icon className="h-4 w-4" />
                            </div>
                            <span className="text-xs font-extrabold text-[#16325C] group-hover:text-[#FF4B38] transition-colors">
                              {cat.title}
                            </span>
                          </div>
                          <span className="rounded-full bg-[#F7F6F2] px-2 py-0.5 text-[10px] font-bold text-slate-600 border border-[#E2E0DB]">
                            {cat.count} Courses
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-snug">{cat.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Mega-Menu: ALL COURSES (7 Academic + 12 Developer) */}
      {openMenu === 'courses' && (
        <div
          onMouseEnter={clearHoverClose}
          onMouseLeave={scheduleHoverClose}
          className="hidden lg:block border-t border-[#E2E0DB] bg-white/98 backdrop-blur-xl shadow-xl"
        >
          <div className="container mx-auto max-w-screen-2xl px-6 py-6 space-y-5">
            <div className="grid grid-cols-12 gap-6">
              {/* Left Column (4 cols): Class 9 to 12, NEET UG, JEE Mains & Advanced */}
              <div className="col-span-4 rounded-2xl border border-[#DCE5EC] bg-[#F4F7FA]/80 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[#DCE5EC] pb-2.5">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-[#16325C]" />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#16325C]">
                      Academic &amp; Entrance (7)
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-[#4A7B9D]">Class 9–12 · NEET · JEE</span>
                </div>

                <div className="space-y-1.5">
                  {ALL_ACADEMIC_COURSES.map((course) => (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => handleOpenAcademicTrack(course.goal, course.href)}
                      className="w-full text-left rounded-xl border border-transparent hover:border-[#C9DAE6] bg-white px-3 py-2 flex items-center justify-between gap-2 transition-all hover:shadow-2xs cursor-pointer group"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#16325C] group-hover:text-[#4A7B9D] truncate">
                          {course.label}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{course.summary}</div>
                      </div>
                      <span className="shrink-0 rounded-md bg-[#EAF1F6] px-2 py-0.5 text-[10px] font-extrabold text-[#16325C] border border-[#C9DAE6]">
                        {course.badge}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Column (8 cols): All 12 Developer Academy Master Tracks */}
              <div className="col-span-8 rounded-2xl border border-[#E2E0DB] bg-[#F7F6F2]/75 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[#E2E0DB] pb-2.5">
                  <div className="flex items-center gap-2">
                    <Code2 className="h-4 w-4 text-[#FF4B38]" />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#16325C]">
                      Developer Career Tracks &amp; Internships (12)
                    </span>
                  </div>
                  <Link
                    to="/courses"
                    onClick={() => setOpenMenu(null)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#FF4B38] hover:underline"
                  >
                    Browse Full Library <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 xl:grid-cols-3 gap-2.5">
                  {ALL_DEVELOPER_COURSES.map((course) => (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => handleNavigateRoute(course.href)}
                      className="text-left rounded-xl border border-[#E2E0DB] bg-white p-2.5 hover:border-[#FF4B38] hover:shadow-2xs transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#FF4B38]">
                          {course.category}
                        </span>
                        <Award className="h-3 w-3 text-slate-300 group-hover:text-[#FF4B38] transition-colors shrink-0" />
                      </div>
                      <div className="text-xs font-bold text-[#16325C] group-hover:text-[#FF4B38] transition-colors mt-0.5 line-clamp-1">
                        {course.shortTitle}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">{course.stack}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Strip inside Mega-Menu */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE5EC] bg-[#F4F7FA] px-4 py-2.5">
              <div className="text-xs text-slate-600 font-medium">
                Looking for exam practice or repository intelligence? Jump directly to PYQ Bank, Mock Tests, or Career Academy.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/learn/pyq?track=ALL"
                  onClick={() => setOpenMenu(null)}
                  className="rounded-lg border border-[#C9DAE6] bg-white px-3 py-1 text-xs font-bold text-[#16325C] hover:bg-[#EAF1F6] transition-colors"
                >
                  Smart PYQs
                </Link>
                <Link
                  to="/learn/tests"
                  onClick={() => setOpenMenu(null)}
                  className="rounded-lg border border-[#C9DAE6] bg-white px-3 py-1 text-xs font-bold text-[#16325C] hover:bg-[#EAF1F6] transition-colors"
                >
                  Mock Tests
                </Link>
                <Link
                  to="/courses"
                  onClick={() => setOpenMenu(null)}
                  className="rounded-lg bg-[#16325C] px-3 py-1 text-xs font-bold text-white hover:bg-[#0F2445] transition-colors"
                >
                  Developer Academy →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="lg:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-[#E2E0DB] bg-white px-3.5 sm:px-4 py-4 space-y-3 shadow-xl">
          {/* Categories Accordion */}
          <div className="rounded-xl border border-[#DCE5EC] bg-[#F4F7FA]/60 overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileSection((s) => (s === 'categories' ? null : 'categories'))}
              className="w-full min-h-[44px] flex items-center justify-between px-4 py-2.5 text-sm font-bold text-[#16325C]"
            >
              <span className="inline-flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#4A7B9D]" /> Categories
              </span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 transition-transform',
                  mobileSection === 'categories' && 'rotate-180'
                )}
              />
            </button>
            {mobileSection === 'categories' && (
              <div className="px-3 pb-3 space-y-2 border-t border-[#DCE5EC] pt-2.5 bg-white">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#4A7B9D] px-1">
                  School &amp; Entrance
                </div>
                <div className="flex flex-wrap gap-2">
                  {['Class 9', 'Class 10', 'Class 11', 'Class 12', 'NEET UG', 'JEE Mains', 'JEE Advanced'].map((goal) => (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => handleOpenAcademicTrack(goal)}
                      className="rounded-lg border border-[#C9DAE6] bg-[#EAF1F6] px-3 min-h-[44px] text-xs font-bold text-[#16325C]"
                    >
                      {goal}
                    </button>
                  ))}
                </div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF4B38] px-1 pt-2">
                  Developer Tracks
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DEVELOPER_CATEGORIES.map((cat) => (
                    <button
                      key={cat.title}
                      type="button"
                      onClick={() => handleNavigateRoute(cat.href)}
                      className="text-left rounded-lg border border-[#E2E0DB] bg-[#F7F6F2] px-3 min-h-[44px] py-2 text-xs font-bold text-[#16325C]"
                    >
                      {cat.title} ({cat.count})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* All Courses Accordion */}
          <div className="rounded-xl border border-[#DCE5EC] bg-[#F4F7FA]/60 overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileSection((s) => (s === 'courses' ? null : 'courses'))}
              className="w-full min-h-[44px] flex items-center justify-between px-4 py-2.5 text-sm font-bold text-[#16325C]"
            >
              <span className="inline-flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-[#4A7B9D]" /> All Courses (19)
              </span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 transition-transform',
                  mobileSection === 'courses' && 'rotate-180'
                )}
              />
            </button>
            {mobileSection === 'courses' && (
              <div className="px-3 pb-3 space-y-3 border-t border-[#DCE5EC] pt-2.5 bg-white">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#4A7B9D] px-1">
                  PrepLens Learn (Class 9–12, NEET, JEE)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_ACADEMIC_COURSES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleOpenAcademicTrack(c.goal, c.href)}
                      className="text-left rounded-lg border border-[#DCE5EC] bg-[#F4F7FA] px-3 min-h-[44px] py-2 text-xs font-bold text-[#16325C]"
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF4B38] px-1">
                  Developer Master Tracks (12)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_DEVELOPER_COURSES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleNavigateRoute(c.href)}
                      className="text-left rounded-lg border border-[#E2E0DB] bg-[#F7F6F2] px-3 min-h-[44px] py-2 text-xs font-bold text-[#16325C]"
                    >
                      {c.shortTitle}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {staticNavLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-[#E2E0DB] bg-[#F7F6F2] px-3 min-h-[44px] flex items-center justify-center text-center text-xs font-bold text-[#16325C]"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Link
              to="/learn/syllabus"
              onClick={() => setMobileOpen(false)}
              className="flex-1 rounded-xl border border-[#C9DAE6] bg-[#EAF1F6] min-h-[44px] flex items-center justify-center text-center text-xs font-bold text-[#16325C]"
            >
              Student Hub
            </Link>
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="flex-1 rounded-xl border border-[#E2E0DB] bg-white min-h-[44px] flex items-center justify-center text-center text-xs font-bold text-[#16325C]"
            >
              Log in
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
