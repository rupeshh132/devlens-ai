import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  Play,
  Award,
  Briefcase,
  CheckCircle2,
  BookOpen,
  ClipboardCheck,
  X,
  Clock,
  Search,
  Trophy,
  ArrowRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { CohortLeaderboardModal } from '@/components/lms/CohortLeaderboardModal';
import { CardsGridSkeleton } from '@/components/ui/PageSkeletons';

type TrackCategory = 'Full Stack & Web' | 'AI & Data' | 'DSA & Systems' | 'Cloud, Security & QA';

interface MasterTrack {
  id: string;
  title: string;
  subtitle: string;
  category: TrackCategory;
  description: string;
  price: number;
  techs: string[];
  capstoneProject: string;
  accentColor: string;
}

interface SyllabusModule {
  id: string;
  title: string;
  orderIndex: number;
  topicGroup?: string;
  subtopicsJson?: string;
  estimatedMinutes?: number;
  type: 'VIDEO' | 'LESSON' | 'MOCK_TEST' | 'PROJECT';
}

const TRACK_CATEGORIES: Array<'All' | TrackCategory> = [
  'All',
  'Full Stack & Web',
  'AI & Data',
  'DSA & Systems',
  'Cloud, Security & QA',
];

const MASTER_TRACKS: MasterTrack[] = [
  {
    id: 'track-java-fullstack',
    title: 'Master in Full Stack Java Development',
    subtitle: 'Career Track & Virtual Internship',
    category: 'Full Stack & Web',
    description:
      'Master Core Java 21, Spring Boot 3 microservices, React 18, and PostgreSQL. Build a production-grade E-Commerce Banking Engine and get AI-reviewed.',
    price: 999,
    techs: ['Core Java 21', 'Spring Boot 3', 'Microservices', 'React', 'PostgreSQL'],
    capstoneProject: 'Banking Microservice API Engine',
    accentColor: '#142D55',
  },
  {
    id: 'track-devops-cloud',
    title: 'Master in DevOps & Cloud Engineering',
    subtitle: 'Career Track & Virtual Internship',
    category: 'Cloud, Security & QA',
    description:
      'Learn Linux, Docker, Kubernetes, AWS, Terraform, and CI/CD. Build an automated multi-cloud deployment pipeline.',
    price: 999,
    techs: ['Linux', 'Docker', 'Kubernetes', 'AWS', 'Terraform', 'CI/CD'],
    capstoneProject: 'Automated CI/CD Kubernetes Pipeline',
    accentColor: '#1D4ED8',
  },
  {
    id: 'track-ai-data',
    title: 'Master in AI & Data Engineering',
    subtitle: 'Career Track & Virtual Internship',
    category: 'AI & Data',
    description:
      'Build real LLM apps with Python, FastAPI, Pandas, Groq AI API, and Vector DBs (Chroma). Create an AI Document Q&A Search Engine.',
    price: 999,
    techs: ['Python', 'FastAPI', 'Pandas', 'Groq AI API', 'Vector DB'],
    capstoneProject: 'RAG Document Search Engine',
    accentColor: '#0F766E',
  },
  {
    id: 'track-mern-fullstack',
    title: 'Master in Full Stack MERN Development',
    subtitle: 'Career Track & Virtual Internship',
    category: 'Full Stack & Web',
    description:
      'Master MongoDB, Express.js, React 18, Node.js, and Tailwind CSS. Build a real-time SaaS Collaboration tool with WebSockets.',
    price: 999,
    techs: ['MongoDB', 'Express', 'React 18', 'Node.js', 'Socket.io'],
    capstoneProject: 'Real-time SaaS Collaboration Tool',
    accentColor: '#142D55',
  },
  {
    id: 'track-dsa-sysdesign',
    title: 'Master in DSA, System Design (LLD/HLD) & Interview Prep',
    subtitle: 'Tier 1 Career Track & Internship',
    category: 'DSA & Systems',
    description:
      'Master Core DSA patterns, OOP/SOLID Low-Level Design, and High-Scale Distributed System Design. Build a Rate Limiter & URL Shortener Visualizer.',
    price: 999,
    techs: ['Arrays & Graphs', 'Dynamic Programming', 'SOLID LLD', 'Caching & Sharding', 'Consistent Hashing'],
    capstoneProject: 'Distributed URL Shortener, Rate Limiter & Visualizer',
    accentColor: '#B45309',
  },
  {
    id: 'track-nextjs-saas',
    title: 'Master in Next.js 15, TypeScript, PostgreSQL & Full-Stack SaaS',
    subtitle: 'Tier 1 Career Track & Internship',
    category: 'Full Stack & Web',
    description:
      'Master strict TypeScript, Next.js 15 App Router & Server Actions, Prisma + PostgreSQL, Auth, and SaaS Billing. Build a Multi-Tenant SaaS Portal.',
    price: 999,
    techs: ['TypeScript', 'Next.js 15', 'Server Actions', 'Prisma + Postgres', 'Billing Webhooks'],
    capstoneProject: 'Multi-Tenant SaaS Subscription & Team Billing Portal',
    accentColor: '#142D55',
  },
  {
    id: 'track-agentic-ai',
    title: 'Master in Agentic AI, LangGraph, MCP & AI Automation',
    subtitle: 'Tier 1 Career Track & Internship',
    category: 'AI & Data',
    description:
      'Master AI Agents, Function/Tool Calling, Stateful LangGraph Workflows, Model Context Protocol (MCP) Servers, and Guardrail Evals.',
    price: 999,
    techs: ['Agentic Loops', 'LangGraph', 'MCP Servers', 'Pydantic Schemas', 'AI Evals'],
    capstoneProject: 'Autonomous PR Review & Support Triage Agent Console',
    accentColor: '#0F766E',
  },
  {
    id: 'track-data-analytics',
    title: 'Master in Data Analytics, SQL, Python & Business Intelligence',
    subtitle: 'Tier 1 Career Track & Internship',
    category: 'AI & Data',
    description:
      'Master Advanced SQL (CTEs, Window Functions), Python Pandas/NumPy cleaning, Cohort/Funnel KPIs, and Executive BI Dashboards.',
    price: 999,
    techs: ['PostgreSQL Window SQL', 'Python Pandas', 'Cohort Retention', 'A/B Math', 'BI Charts'],
    capstoneProject: 'Interactive E-Commerce Revenue & Cohort BI Dashboard',
    accentColor: '#0F766E',
  },
  {
    id: 'track-cybersecurity',
    title: 'Master in Cybersecurity, Ethical Hacking & Web/API Pentesting',
    subtitle: 'Tier 2 Career Track & Internship',
    category: 'Cloud, Security & QA',
    description:
      'Master Networking/TLS, Linux security, OWASP Top 10, API/JWT pentesting, SQLi/XSS/SSRF mitigation, and DevSecOps security gates.',
    price: 999,
    techs: ['OWASP Top 10', 'API & JWT Pentest', 'SSRF/SQLi Defense', 'Trivy & DevSecOps', 'TLS & Headers'],
    capstoneProject: 'Web Security Header, CORS & Vulnerability Audit Portal',
    accentColor: '#1D4ED8',
  },
  {
    id: 'track-react-native',
    title: 'Master in Mobile App Development (React Native, Expo & TypeScript)',
    subtitle: 'Tier 2 Career Track & Internship',
    category: 'Full Stack & Web',
    description:
      'Master React Native primitives, Expo Router file-based navigation, SecureStore offline state, 60 FPS animations, and cross-platform builds.',
    price: 999,
    techs: ['React Native', 'Expo Router', 'TypeScript', 'SecureStore', 'Expo Web & EAS'],
    capstoneProject: 'FinTech Expense Split & Budget Tracker (Expo)',
    accentColor: '#142D55',
  },
  {
    id: 'track-playwright-qa',
    title: 'Master in QA Automation, Playwright & SDET Engineering',
    subtitle: 'Tier 2 Career Track & Internship',
    category: 'Cloud, Security & QA',
    description:
      'Master Playwright with TypeScript, Auto-Waiting Locators, Page Object Model, API Contract Testing, CI Sharding, and Visual/A11y QA.',
    price: 999,
    techs: ['Playwright TS', 'Page Object Model', 'API Testing', 'CI Sharding', 'axe-core A11y'],
    capstoneProject: 'Automated E2E Test Suite & Live QA Telemetry Portal',
    accentColor: '#1D4ED8',
  },
  {
    id: 'track-golang-grpc',
    title: 'Master in Golang, gRPC & High-Concurrency Microservices',
    subtitle: 'Tier 2 Career Track & Internship',
    category: 'DSA & Systems',
    description:
      'Master Idiomatic Go, Goroutines, Channels & Worker Pools, Context cancellation, gRPC/Protobuf services, and Postgres pgx SKIP LOCKED.',
    price: 999,
    techs: ['Golang', 'Goroutines & Channels', 'gRPC & Protobuf', 'Postgres pgx', 'Distroless Docker'],
    capstoneProject: 'Distributed Job Queue & Live Worker Telemetry Monitor',
    accentColor: '#B45309',
  },
];

export function CourseLibraryPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const urlCategory = searchParams.get('category');
  const urlTrackId = searchParams.get('track');
  const handledUrlTrackRef = useRef<string | null>(null);
  const [courses, setCourses] = useState<MasterTrack[]>(MASTER_TRACKS);
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set());
  const [selectedCategory, setSelectedCategory] = useState<'All' | TrackCategory>(() =>
    urlCategory && TRACK_CATEGORIES.includes(urlCategory as TrackCategory)
      ? (urlCategory as TrackCategory)
      : 'All'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const [previewTrack, setPreviewTrack] = useState<MasterTrack | null>(null);
  const [syllabusItems, setSyllabusItems] = useState<SyllabusModule[]>([]);
  const [loadingSyllabus, setLoadingSyllabus] = useState(false);
  const [demoCheckout, setDemoCheckout] = useState<{ track: MasterTrack; orderId: string } | null>(null);
  const [verifyingDemo, setVerifyingDemo] = useState(false);
  const [showAcademyLeaderboard, setShowAcademyLeaderboard] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.get('/courses'),
      api.get('/courses/enrollments/my').catch(() => ({ data: [] })),
    ])
      .then(([coursesRes, enrollmentsRes]) => {
        if (Array.isArray(enrollmentsRes?.data)) {
          setEnrolledIds(new Set(enrollmentsRes.data.map(String)));
        }
        if (coursesRes.data && Array.isArray(coursesRes.data) && coursesRes.data.length > 0) {
          const serverTracks = coursesRes.data
            .filter((c: any) => c.isPublished)
            .map((c: any) => {
              const matchedTemplate = MASTER_TRACKS.find(
                (t) => t.title.toLowerCase().trim() === (c.title || '').toLowerCase().trim()
              );
              return {
                id: c.id,
                title: c.title,
                subtitle: matchedTemplate?.subtitle || 'Career Track & Virtual Internship',
                category: matchedTemplate?.category || 'Full Stack & Web',
                description: c.description || matchedTemplate?.description || '',
                price: c.price > 1000 ? Math.round(c.price / 100) : c.price,
                techs: matchedTemplate?.techs || ['Enterprise Architecture', 'Production Ready', 'AI-Reviewed'],
                capstoneProject: matchedTemplate?.capstoneProject || 'Production Capstone Project',
                accentColor: matchedTemplate?.accentColor || '#142D55',
              };
            });
          if (serverTracks.length > 0) {
            setCourses(serverTracks);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleOpenSyllabus = async (track: MasterTrack) => {
    setPreviewTrack(track);
    setSyllabusItems([]);
    setLoadingSyllabus(true);
    try {
      const res = await api.get<SyllabusModule[]>(`/courses/${track.id}/syllabus`);
      setSyllabusItems(Array.isArray(res.data) ? res.data : []);
    } catch {
      setSyllabusItems([]);
    } finally {
      setLoadingSyllabus(false);
    }
  };

  useEffect(() => {
    if (urlCategory && TRACK_CATEGORIES.includes(urlCategory as TrackCategory)) {
      setSelectedCategory(urlCategory as TrackCategory);
    }
  }, [urlCategory]);

  useEffect(() => {
    if (!urlTrackId || handledUrlTrackRef.current === urlTrackId) return;
    const templateMatch = MASTER_TRACKS.find((t) => t.id === urlTrackId);
    const matchedCourse =
      courses.find((c) => c.id === urlTrackId) ||
      (templateMatch
        ? courses.find((c) => c.title.toLowerCase().trim() === templateMatch.title.toLowerCase().trim())
        : undefined);
    if (matchedCourse) {
      handledUrlTrackRef.current = urlTrackId;
      handleOpenSyllabus(matchedCourse);
    }
  }, [urlTrackId, courses]);

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleUnlock = async (track: MasterTrack) => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(track.id)) {
      toast.error('Courses are still syncing from server. Please wait a second or refresh.');
      return;
    }

    try {
      setProcessing(track.id);

      const orderRes = await api.post('/payments/create-order', { courseId: track.id, amount: track.price });
      const orderId: string = orderRes.data?.orderId || '';
      const mode: string = orderRes.data?.mode || (orderId.startsWith('order_mock_') ? 'demo' : 'razorpay');

      if (!orderId) {
        toast.error('Invalid payment order response from server.');
        setProcessing(null);
        return;
      }

      if (mode === 'demo' || orderId.startsWith('order_mock_')) {
        setDemoCheckout({ track, orderId });
        setProcessing(null);
        return;
      }

      const res = await loadRazorpay();
      if (!res) {
        toast.error('Razorpay SDK failed to load. Are you online?');
        setProcessing(null);
        return;
      }

      const options = {
        key: orderRes.data?.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || '',
        amount: orderRes.data?.amount || track.price * 100,
        currency: 'INR',
        name: 'PrepLens Academy',
        description: `Unlock ${track.title}`,
        order_id: orderId,
        handler: async function (response: any) {
          try {
            await api.post('/payments/verify', {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            setEnrolledIds((prev) => new Set([...prev, track.id]));
            toast.success('Master Track & Virtual Internship Unlocked! 🎉');
            navigate(`/course/${track.id}/play`);
          } catch {
            toast.error('Payment verification failed. Please contact support.');
          }
        },
        prefill: {
          name: user?.fullName || 'Developer Student',
          email: user?.email || '',
        },
        theme: { color: '#142D55' },
        modal: {
          ondismiss: function () {
            setProcessing(null);
          },
        },
      };

      const rzp1 = new (window as any).Razorpay(options);
      rzp1.on('payment.failed', function (response: any) {
        toast.error(response.error.description);
        setProcessing(null);
      });
      rzp1.open();
    } catch (err: any) {
      if (err?.response?.status === 409) {
        setEnrolledIds((prev) => new Set([...prev, track.id]));
        toast.success('You are already enrolled!');
        navigate(`/course/${track.id}/play`);
      } else {
        toast.error(
          err?.response?.data?.error ||
            err?.response?.data?.message ||
            'Unable to initiate payment checkout. Please try again later.'
        );
      }
      setProcessing(null);
    }
  };

  const handleConfirmDemoCheckout = async () => {
    if (!demoCheckout) return;
    setVerifyingDemo(true);
    try {
      await api.post('/payments/verify', {
        razorpayOrderId: demoCheckout.orderId,
        razorpayPaymentId: `pay_mock_${Date.now()}`,
        razorpaySignature: 'dev_sandbox_signature',
      });
      const unlockedId = demoCheckout.track.id;
      setEnrolledIds((prev) => new Set([...prev, unlockedId]));
      setDemoCheckout(null);
      toast.success('Master Track & Virtual Internship Unlocked! 🎉');
      navigate(`/course/${unlockedId}/play`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.response?.data?.message || 'Sandbox verification failed.');
    } finally {
      setVerifyingDemo(false);
    }
  };

  if (loading) {
    return <CardsGridSkeleton count={6} columns={3} />;
  }

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredCourses = courses.filter((track) => {
    const matchesCat = selectedCategory === 'All' || track.category === selectedCategory;
    const matchesSearch =
      !normalizedSearch ||
      track.title.toLowerCase().includes(normalizedSearch) ||
      track.description.toLowerCase().includes(normalizedSearch) ||
      track.techs.some((t) => t.toLowerCase().includes(normalizedSearch));
    return matchesCat && matchesSearch;
  });

  return (
    <div className="w-full space-y-5">
      {/* Compact Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#142D55] tracking-tight leading-tight">
            PrepLens Academy
          </h1>
          <p className="text-slate-600 mt-1 text-sm max-w-2xl">
            12 structured engineering tracks with audited GitHub capstones and dual QR-verified credentials.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700">
            <Award className="w-4 h-4 text-[#B45309] shrink-0" />
            <span>
              <strong className="font-semibold text-[#142D55]">Dual Certs:</strong> Course + Internship (QR)
            </span>
          </div>

          {enrolledIds.size > 0 && (
            <button
              type="button"
              onClick={() => setShowAcademyLeaderboard(true)}
              className="inline-flex items-center gap-2 bg-white border border-slate-200 hover:border-[#142D55]/40 hover:bg-slate-50 text-[#142D55] rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-amber-500" />
              Cohort Leaderboard
            </button>
          )}
        </div>
      </div>

      {/* Streamlined Category Filter + Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-1.5">
          {TRACK_CATEGORIES.map((category) => {
            const count =
              category === 'All'
                ? courses.length
                : courses.filter((c) => c.category === category).length;
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#142D55] text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-[#142D55]'
                }`}
              >
                {category} <span className={active ? 'text-white/75' : 'text-slate-400'}>({count})</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search stack (Go, DSA, Next.js)..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#142D55]/15 focus:border-[#142D55]"
          />
        </div>
      </div>

      {filteredCourses.length === 0 && (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-bold text-[#142D55]">No tracks match &ldquo;{searchQuery}&rdquo;</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-lg bg-[#142D55] text-white text-xs font-semibold hover:bg-[#1C3C6E] cursor-pointer"
          >
            Show All {courses.length} Tracks
          </button>
        </div>
      )}

      {/* Clean Editorial Track Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredCourses.map((track) => {
          const isEnrolled = enrolledIds.has(track.id);
          const visibleTechs = track.techs.slice(0, 4);
          const extraTechCount = track.techs.length - visibleTechs.length;

          return (
            <article
              key={track.id}
              className="bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_28px_-8px_rgba(20,45,85,0.12)] transition-all duration-200 flex flex-col overflow-hidden"
            >
              {/* Crisp 3px Top Accent Bar */}
              <div
                className="h-1 w-full"
                style={{ backgroundColor: isEnrolled ? '#0F766E' : track.accentColor }}
              />

              <div className="p-5 flex-1 flex flex-col gap-3.5">
                {/* Category & Enrollment Status */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-500 truncate">
                    {track.category}
                  </span>
                  {isEnrolled ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Enrolled
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold shrink-0">
                      Track + Certs
                    </span>
                  )}
                </div>

                {/* Title & Summary */}
                <div className="space-y-1.5">
                  <h2 className="text-[16px] font-bold text-[#142D55] leading-snug line-clamp-2">
                    {track.title}
                  </h2>
                  <p className="text-slate-600 text-xs leading-relaxed line-clamp-2">
                    {track.description}
                  </p>
                </div>

                {/* Compact Stack Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {visibleTechs.map((t) => (
                    <span
                      key={t}
                      className="bg-[#F5F7FA] border border-slate-200/70 text-slate-700 text-[11px] font-medium px-2 py-0.5 rounded-md"
                    >
                      {t}
                    </span>
                  ))}
                  {extraTechCount > 0 && (
                    <span className="text-[11px] font-medium text-slate-400 px-1 py-0.5">
                      +{extraTechCount}
                    </span>
                  )}
                </div>

                {/* Compact Capstone Row */}
                <div className="mt-auto bg-[#F8FAFC] border border-slate-200/75 rounded-lg px-3 py-2 flex items-start gap-2">
                  <Briefcase className="w-3.5 h-3.5 text-[#142D55] shrink-0 mt-0.5" />
                  <p className="text-[11.5px] text-slate-700 leading-snug line-clamp-1">
                    <span className="text-slate-400 font-medium">Capstone: </span>
                    <span className="font-semibold text-[#142D55]">{track.capstoneProject}</span>
                  </p>
                </div>

                {/* Card Footer: Price/Status + Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    {isEnrolled ? (
                      <span className="text-xs font-bold text-emerald-700">Unlocked</span>
                    ) : (
                      <div className="flex items-baseline gap-1">
                        <span className="text-lg font-extrabold text-[#142D55]">₹{track.price}</span>
                        <span className="text-[11px] text-slate-400">lifetime</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenSyllabus(track)}
                      className="inline-flex items-center gap-1 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 px-2.5 py-1.5 rounded-lg font-semibold text-xs transition-colors cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Syllabus
                    </button>

                    {isEnrolled ? (
                      <button
                        type="button"
                        onClick={() => navigate(`/course/${track.id}/play`)}
                        className="inline-flex items-center gap-1 bg-[#142D55] hover:bg-[#1C3C6E] text-white px-3.5 py-1.5 rounded-lg font-bold text-xs transition-colors cursor-pointer"
                      >
                        Continue <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={processing === track.id}
                        onClick={() => handleUnlock(track)}
                        className="inline-flex items-center gap-1 bg-brand-coral hover:bg-[#e55d4b] text-white px-3.5 py-1.5 rounded-lg font-bold text-xs transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {processing === track.id ? 'Opening...' : 'Unlock'}
                        <Play className="h-3 w-3" fill="currentColor" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Syllabus Preview Modal */}
      {previewTrack && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="bg-[#142D55] px-6 py-5 text-white flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Structured Syllabus &amp; Audited Capstone
                </p>
                <h3 className="text-lg sm:text-xl font-bold mt-1">{previewTrack.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTrack(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-2.5 flex-1">
              {loadingSyllabus ? (
                <p className="text-sm text-slate-500 py-8 text-center">Loading syllabus modules &amp; topics...</p>
              ) : syllabusItems.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Syllabus details are available after signing in.
                </p>
              ) : (
                syllabusItems.map((mod) => {
                  let subtopicCount = 0;
                  try {
                    const arr = mod.subtopicsJson ? JSON.parse(mod.subtopicsJson) : [];
                    subtopicCount = Array.isArray(arr) ? arr.length : 0;
                  } catch {
                    subtopicCount = 0;
                  }
                  return (
                    <div
                      key={mod.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                            {mod.topicGroup || 'Module'}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                              mod.type === 'MOCK_TEST'
                                ? 'bg-indigo-100 text-indigo-700'
                                : mod.type === 'PROJECT'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {mod.type === 'MOCK_TEST'
                              ? 'Practice Set'
                              : mod.type === 'PROJECT'
                                ? 'Real-Time Capstone'
                                : 'Lectures + Notes'}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[#142D55]">
                          {mod.orderIndex}. {mod.title}
                        </p>
                        {subtopicCount > 0 && (
                          <p className="text-xs text-slate-500">{subtopicCount} subtopics covered</p>
                        )}
                      </div>
                      {mod.estimatedMinutes && (
                        <span className="text-xs text-slate-500 inline-flex items-center gap-1 shrink-0">
                          <Clock className="h-3 w-3" /> {mod.estimatedMinutes}m
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
              <span className="text-xs text-slate-600 inline-flex items-center gap-1.5">
                <ClipboardCheck className="h-4 w-4 text-emerald-600" />
                Practice Sets + Admin-Verified Capstone + Dual Certificates
              </span>
              {enrolledIds.has(previewTrack.id) ? (
                <button
                  type="button"
                  onClick={() => navigate(`/course/${previewTrack.id}/play`)}
                  className="bg-[#142D55] hover:bg-[#1C3C6E] text-white px-4 py-2 rounded-lg font-bold text-xs cursor-pointer"
                >
                  Open Course Player
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const target = previewTrack;
                    setPreviewTrack(null);
                    handleUnlock(target);
                  }}
                  className="bg-brand-coral hover:bg-[#e55d4b] text-white px-4 py-2 rounded-lg font-bold text-xs cursor-pointer"
                >
                  Unlock ₹{previewTrack.price}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Local / Dev Sandbox Checkout Modal */}
      {demoCheckout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="bg-[#142D55] px-6 py-5 text-white flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Local Dev Sandbox Checkout
                </p>
                <h3 className="text-lg font-bold mt-1">{demoCheckout.track.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setDemoCheckout(null)}
                disabled={verifyingDemo}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Razorpay live keys are not configured in this local environment, so PrepLens Dev Sandbox generated test order{' '}
                <code className="font-mono font-bold">{demoCheckout.orderId}</code>.
              </div>
              <div className="flex items-center justify-between text-sm border-y border-slate-100 py-3">
                <span className="text-slate-600 font-medium">Master Track + Dual Certificates</span>
                <span className="text-lg font-extrabold text-[#142D55]">₹{demoCheckout.track.price}</span>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setDemoCheckout(null)}
                  disabled={verifyingDemo}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDemoCheckout}
                  disabled={verifyingDemo}
                  className="flex-1 py-2.5 rounded-xl bg-[#142D55] hover:bg-[#1C3C6E] text-white font-bold text-xs shadow disabled:opacity-60 cursor-pointer"
                >
                  {verifyingDemo ? 'Unlocking...' : 'Confirm & Unlock Track'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAcademyLeaderboard && enrolledIds.size > 0 && (
        <CohortLeaderboardModal
          enrolledCourses={courses
            .filter((c) => enrolledIds.has(c.id))
            .map((c) => ({ id: c.id, title: c.title }))}
          onClose={() => setShowAcademyLeaderboard(false)}
        />
      )}
    </div>
  );
}
