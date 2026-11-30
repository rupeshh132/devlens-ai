import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { Lock, Play, GraduationCap, Award, Briefcase, CheckCircle2, Code, BookOpen, ClipboardCheck, X, Clock, Search, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { CohortLeaderboardModal } from '@/components/lms/CohortLeaderboardModal';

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
  color: string;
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
    description: 'Master Core Java 21, Spring Boot 3 microservices, React 18, and PostgreSQL. Build a production-grade E-Commerce Banking Engine and get AI-reviewed.',
    price: 999,
    techs: ['Core Java 21', 'Spring Boot 3', 'Microservices', 'React', 'PostgreSQL'],
    capstoneProject: 'Banking Microservice API Engine',
    color: 'from-amber-500 to-orange-600',
  },
  {
    id: 'track-devops-cloud',
    title: 'Master in DevOps & Cloud Engineering',
    subtitle: 'Career Track & Virtual Internship',
    category: 'Cloud, Security & QA',
    description: 'Learn Linux, Docker, Kubernetes, AWS, Terraform, and CI/CD. Build an automated multi-cloud deployment pipeline.',
    price: 999,
    techs: ['Linux', 'Docker', 'Kubernetes', 'AWS', 'Terraform', 'CI/CD'],
    capstoneProject: 'Automated CI/CD Kubernetes Pipeline',
    color: 'from-blue-600 to-indigo-700',
  },
  {
    id: 'track-ai-data',
    title: 'Master in AI & Data Engineering',
    subtitle: 'Career Track & Virtual Internship',
    category: 'AI & Data',
    description: 'Build real LLM apps with Python, FastAPI, Pandas, Groq AI API, and Vector DBs (Chroma). Create an AI Document Q&A Search Engine.',
    price: 999,
    techs: ['Python', 'FastAPI', 'Pandas', 'Groq AI API', 'Vector DB'],
    capstoneProject: 'RAG Document Search Engine',
    color: 'from-purple-600 to-violet-700',
  },
  {
    id: 'track-mern-fullstack',
    title: 'Master in Full Stack MERN Development',
    subtitle: 'Career Track & Virtual Internship',
    category: 'Full Stack & Web',
    description: 'Master MongoDB, Express.js, React 18, Node.js, and Tailwind CSS. Build a real-time SaaS Collaboration tool with WebSockets.',
    price: 999,
    techs: ['MongoDB', 'Express', 'React 18', 'Node.js', 'Socket.io'],
    capstoneProject: 'Real-time SaaS Collaboration Tool',
    color: 'from-emerald-600 to-teal-700',
  },
  {
    id: 'track-dsa-sysdesign',
    title: 'Master in DSA, System Design (LLD/HLD) & Interview Prep',
    subtitle: 'Tier 1 Career Track & Internship',
    category: 'DSA & Systems',
    description: 'Master Core DSA patterns, OOP/SOLID Low-Level Design, and High-Scale Distributed System Design. Build a Rate Limiter & URL Shortener Visualizer.',
    price: 999,
    techs: ['Arrays & Graphs', 'Dynamic Programming', 'SOLID LLD', 'Caching & Sharding', 'Consistent Hashing'],
    capstoneProject: 'Distributed URL Shortener, Rate Limiter & Visualizer',
    color: 'from-rose-600 to-pink-700',
  },
  {
    id: 'track-nextjs-saas',
    title: 'Master in Next.js 15, TypeScript, PostgreSQL & Full-Stack SaaS',
    subtitle: 'Tier 1 Career Track & Internship',
    category: 'Full Stack & Web',
    description: 'Master strict TypeScript, Next.js 15 App Router & Server Actions, Prisma + PostgreSQL, Auth, and SaaS Billing. Build a Multi-Tenant SaaS Portal.',
    price: 999,
    techs: ['TypeScript', 'Next.js 15', 'Server Actions', 'Prisma + Postgres', 'Billing Webhooks'],
    capstoneProject: 'Multi-Tenant SaaS Subscription & Team Billing Portal',
    color: 'from-slate-800 to-zinc-900',
  },
  {
    id: 'track-agentic-ai',
    title: 'Master in Agentic AI, LangGraph, MCP & AI Automation',
    subtitle: 'Tier 1 Career Track & Internship',
    category: 'AI & Data',
    description: 'Master AI Agents, Function/Tool Calling, Stateful LangGraph Workflows, Model Context Protocol (MCP) Servers, and Guardrail Evals.',
    price: 999,
    techs: ['Agentic Loops', 'LangGraph', 'MCP Servers', 'Pydantic Schemas', 'AI Evals'],
    capstoneProject: 'Autonomous PR Review & Support Triage Agent Console',
    color: 'from-violet-600 to-fuchsia-700',
  },
  {
    id: 'track-data-analytics',
    title: 'Master in Data Analytics, SQL, Python & Business Intelligence',
    subtitle: 'Tier 1 Career Track & Internship',
    category: 'AI & Data',
    description: 'Master Advanced SQL (CTEs, Window Functions), Python Pandas/NumPy cleaning, Cohort/Funnel KPIs, and Executive BI Dashboards.',
    price: 999,
    techs: ['PostgreSQL Window SQL', 'Python Pandas', 'Cohort Retention', 'A/B Math', 'BI Charts'],
    capstoneProject: 'Interactive E-Commerce Revenue & Cohort BI Dashboard',
    color: 'from-sky-600 to-cyan-700',
  },
  {
    id: 'track-cybersecurity',
    title: 'Master in Cybersecurity, Ethical Hacking & Web/API Pentesting',
    subtitle: 'Tier 2 Career Track & Internship',
    category: 'Cloud, Security & QA',
    description: 'Master Networking/TLS, Linux security, OWASP Top 10, API/JWT pentesting, SQLi/XSS/SSRF mitigation, and DevSecOps security gates.',
    price: 999,
    techs: ['OWASP Top 10', 'API & JWT Pentest', 'SSRF/SQLi Defense', 'Trivy & DevSecOps', 'TLS & Headers'],
    capstoneProject: 'Web Security Header, CORS & Vulnerability Audit Portal',
    color: 'from-red-600 to-orange-700',
  },
  {
    id: 'track-react-native',
    title: 'Master in Mobile App Development (React Native, Expo & TypeScript)',
    subtitle: 'Tier 2 Career Track & Internship',
    category: 'Full Stack & Web',
    description: 'Master React Native primitives, Expo Router file-based navigation, SecureStore offline state, 60 FPS animations, and cross-platform builds.',
    price: 999,
    techs: ['React Native', 'Expo Router', 'TypeScript', 'SecureStore', 'Expo Web & EAS'],
    capstoneProject: 'FinTech Expense Split & Budget Tracker (Expo)',
    color: 'from-teal-600 to-emerald-700',
  },
  {
    id: 'track-playwright-qa',
    title: 'Master in QA Automation, Playwright & SDET Engineering',
    subtitle: 'Tier 2 Career Track & Internship',
    category: 'Cloud, Security & QA',
    description: 'Master Playwright with TypeScript, Auto-Waiting Locators, Page Object Model, API Contract Testing, CI Sharding, and Visual/A11y QA.',
    price: 999,
    techs: ['Playwright TS', 'Page Object Model', 'API Testing', 'CI Sharding', 'axe-core A11y'],
    capstoneProject: 'Automated E2E Test Suite & Live QA Telemetry Portal',
    color: 'from-indigo-600 to-blue-700',
  },
  {
    id: 'track-golang-grpc',
    title: 'Master in Golang, gRPC & High-Concurrency Microservices',
    subtitle: 'Tier 2 Career Track & Internship',
    category: 'DSA & Systems',
    description: 'Master Idiomatic Go, Goroutines, Channels & Worker Pools, Context cancellation, gRPC/Protobuf services, and Postgres pgx SKIP LOCKED.',
    price: 999,
    techs: ['Golang', 'Goroutines & Channels', 'gRPC & Protobuf', 'Postgres pgx', 'Distroless Docker'],
    capstoneProject: 'Distributed Job Queue & Live Worker Telemetry Monitor',
    color: 'from-cyan-600 to-blue-800',
  },
];

export function CourseLibraryPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<MasterTrack[]>(MASTER_TRACKS);
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set());
  const [selectedCategory, setSelectedCategory] = useState<'All' | TrackCategory>('All');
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
                t => t.title.toLowerCase().trim() === (c.title || '').toLowerCase().trim()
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
                color: matchedTemplate?.color || 'from-blue-600 to-indigo-700'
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

      // 1. Create Order on Backend (handles both Razorpay live mode & dev sandbox mode)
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

      // 2. Open Razorpay Checkout Modal
      const options = {
        key: orderRes.data?.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || '',
        amount: orderRes.data?.amount || track.price * 100, // paise
        currency: 'INR',
        name: 'PrepLens Academy',
        description: `Unlock ${track.title}`,
        order_id: orderId,
        handler: async function (response: any) {
          try {
            await api.post('/payments/verify', {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature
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
        theme: { color: '#0f111a' },
        modal: {
          ondismiss: function () {
            setProcessing(null);
          }
        }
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
        toast.error(err?.response?.data?.error || err?.response?.data?.message || 'Unable to initiate payment checkout. Please try again later.');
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
    return <div className="p-8 text-center text-slate-500">Loading PrepLens Academy Master Tracks...</div>;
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
    <div className="p-6 sm:p-8 max-w-7xl mx-auto pb-32">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-md">
              <GraduationCap className="h-6 w-6" />
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">PrepLens Academy</h1>
          </div>
          <p className="text-slate-600 mt-2 text-base max-w-2xl">
            Master high-demand tech stacks through hands-on capstone projects, AI code reviews, and earn dual verified credentials.
          </p>
        </div>

        {/* Credentials Guarantee Badge + Enrolled Cohort Leaderboard CTA */}
        <div className="flex flex-wrap items-center gap-3">
          {enrolledIds.size > 0 && (
            <button
              type="button"
              onClick={() => setShowAcademyLeaderboard(true)}
              className="bg-white border border-amber-300 hover:bg-amber-50 text-amber-900 rounded-2xl px-4 py-3.5 flex items-center gap-2.5 text-xs font-extrabold shadow-2xs transition-colors"
            >
              <Trophy className="w-5 h-5 text-amber-500" />
              <span>Academy Cohort Leaderboard</span>
            </button>
          )}
          <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-center gap-3">
            <Award className="w-8 h-8 text-amber-600 flex-shrink-0" />
            <div>
              <p className="text-xs font-bold text-amber-900 uppercase tracking-wider">Dual Credentials Included</p>
              <p className="text-xs text-amber-700">Course Cert + Virtual Internship Cert (with QR Verification)</p>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter Pills & Search */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
        <div className="flex flex-wrap gap-2">
          {TRACK_CATEGORIES.map((category) => {
            const count = category === 'All' ? courses.length : courses.filter((c) => c.category === category).length;
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {category} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search stack (e.g. DSA, Next.js, Go)..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
          />
        </div>
      </div>

      {filteredCourses.length === 0 && (
        <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-12 text-center space-y-3 mb-8">
          <p className="text-base font-bold text-slate-800">No tracks match your filter</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
          >
            Show All {courses.length} Tracks
          </button>
        </div>
      )}

      {/* Master Track Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {filteredCourses.map(track => (
          <div
            key={track.id}
            className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
          >
            {/* Header Gradient */}
            <div className={`bg-gradient-to-r ${track.color || 'from-blue-600 to-indigo-600'} p-6 text-white relative`}>
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-extrabold uppercase tracking-widest bg-white/20 px-3 py-1 rounded-full backdrop-blur-sm">
                  {track.subtitle || 'Career Track'}
                </span>
                <span className="bg-white/20 backdrop-blur-sm text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                  {enrolledIds.has(track.id) ? (
                    <><CheckCircle2 className="w-3 h-3" /> Enrolled</>
                  ) : (
                    <><Lock className="w-3 h-3" /> Premium</>
                  )}
                </span>
              </div>
              <h3 className="text-2xl font-black mt-2 leading-tight">{track.title}</h3>
            </div>

            {/* Content */}
            <div className="p-6 flex-1 flex flex-col justify-between space-y-6">
              <p className="text-slate-600 text-sm leading-relaxed">{track.description}</p>

              {/* Technologies Pill List */}
              {track.techs && track.techs.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2 flex items-center gap-1">
                    <Code className="w-3.5 h-3.5" /> Technologies Mastered
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {track.techs.map(t => (
                      <span key={t} className="bg-slate-100 text-slate-700 text-xs font-semibold px-2.5 py-1 rounded-md">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Capstone Project Box */}
              {track.capstoneProject && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-medium">Capstone Project & AI Code Audit</p>
                    <p className="text-xs font-bold text-slate-900">{track.capstoneProject}</p>
                  </div>
                </div>
              )}

              {/* Dual Certificate Features */}
              <div className="space-y-1.5 border-t border-slate-100 pt-4">
                <div className="flex items-center text-xs font-semibold text-slate-700 gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Course Completion Certificate</span>
                </div>
                <div className="flex items-center text-xs font-semibold text-slate-700 gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Virtual Internship Experience Certificate</span>
                </div>
                <div className="flex items-center text-xs font-semibold text-slate-700 gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>QR Code & Public Employer Verification Link</span>
                </div>
              </div>

              {/* Pricing & CTA */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 mt-auto">
                <div>
                  {enrolledIds.has(track.id) ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
                      <CheckCircle2 className="w-4 h-4" /> Full Access Unlocked
                    </span>
                  ) : (
                    <>
                      <span className="text-3xl font-extrabold text-slate-900">₹{track.price}</span>
                      <span className="text-slate-500 text-xs ml-1">/ lifetime access</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenSyllabus(track)}
                    className="flex items-center gap-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 px-3.5 py-2.5 rounded-xl font-semibold text-xs transition-colors"
                  >
                    <BookOpen className="h-3.5 w-3.5" /> View Syllabus
                  </button>
                  {enrolledIds.has(track.id) ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/course/${track.id}/play`)}
                      className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all"
                    >
                      Continue Learning <Play className="h-4 w-4" fill="currentColor" />
                    </button>
                  ) : (
                    <button
                      disabled={processing === track.id}
                      onClick={() => handleUnlock(track)}
                      className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md hover:scale-105 transition-all disabled:opacity-50"
                    >
                      {processing === track.id ? 'Processing...' : 'Unlock Track'} <Play className="h-4 w-4" fill="currentColor" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Syllabus Preview Modal */}
      {previewTrack && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className={`bg-gradient-to-r ${previewTrack.color} p-6 text-white flex items-start justify-between gap-4`}>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-white/80">Structured Syllabus & Real-Time Capstone</p>
                <h3 className="text-xl font-extrabold mt-1">{previewTrack.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTrack(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3 flex-1">
              {loadingSyllabus ? (
                <p className="text-sm text-slate-500 py-8 text-center">Loading syllabus modules & topics...</p>
              ) : syllabusItems.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">Syllabus details are available after signing in.</p>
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
                    <div key={mod.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                            {mod.topicGroup || 'Module'}
                          </span>
                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                            mod.type === 'MOCK_TEST'
                              ? 'bg-indigo-100 text-indigo-700'
                              : mod.type === 'PROJECT'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-blue-100 text-blue-700'
                          }`}>
                            {mod.type === 'MOCK_TEST' ? 'Practice Set' : mod.type === 'PROJECT' ? 'Real-Time Capstone' : 'Lectures + Notes'}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900">{mod.orderIndex}. {mod.title}</p>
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

            <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
              <span className="text-xs text-slate-600 inline-flex items-center gap-1.5">
                <ClipboardCheck className="h-4 w-4 text-emerald-600" />
                Includes Practice Sets + Admin-Verified Capstone + Dual Certificates
              </span>
              {enrolledIds.has(previewTrack.id) ? (
                <button
                  type="button"
                  onClick={() => navigate(`/course/${previewTrack.id}/play`)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl font-bold text-xs"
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
                  className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-xl font-bold text-xs"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className={`bg-gradient-to-r ${demoCheckout.track.color} p-6 text-white flex items-start justify-between gap-4`}>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">Local Dev Sandbox Checkout</p>
                <h3 className="text-lg font-extrabold mt-1">{demoCheckout.track.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setDemoCheckout(null)}
                disabled={verifyingDemo}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Razorpay live keys are not configured in this local environment, so PrepLens Dev Sandbox generated test order <code className="font-mono font-bold">{demoCheckout.orderId}</code>.
              </div>
              <div className="flex items-center justify-between text-sm border-y border-slate-100 py-3">
                <span className="text-slate-600 font-medium">Master Track + Dual Certificates</span>
                <span className="text-lg font-extrabold text-slate-900">₹{demoCheckout.track.price}</span>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setDemoCheckout(null)}
                  disabled={verifyingDemo}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDemoCheckout}
                  disabled={verifyingDemo}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow disabled:opacity-60"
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
