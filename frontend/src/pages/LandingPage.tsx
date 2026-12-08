import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Atom,
  Award,
  BookmarkCheck,
  BookOpen,
  Check,
  Clock,
  Code2,
  Cpu,
  FileText,
  GitBranch,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Terminal,
  Trophy,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PublicLayout } from "@/layouts/PublicLayout";
import {
  DeveloperSuitePreview,
  StudentStudyOsPreview,
} from "@/components/landing/LandingHeroVisuals";
import { cn } from "@/lib/utils";

type HomeWing = "student" | "dev";

const ACADEMIC_TRACK_CHIPS = [
  { label: "Class 9", sub: "NCERT + PYQs", goal: "Class 9", badge: "Foundation" },
  { label: "Class 10", sub: "105+ PYQs & Keys", goal: "Class 10", badge: "Boards" },
  { label: "Class 11", sub: "PCM / PCB Core", goal: "Class 11", badge: "Senior" },
  { label: "Class 12", sub: "Boards + Formula Sync", goal: "Class 12", badge: "Boards" },
  { label: "NEET UG", sub: "79-Ch NMC + Traps", goal: "NEET UG", badge: "Medical", icon: Stethoscope },
  { label: "JEE Mains", sub: "NTA 75-Q CBT", goal: "JEE Mains", badge: "Engineering", icon: Atom },
  { label: "JEE Advanced", sub: "Paper 1 & 2 MSQ", goal: "JEE Advanced", badge: "IIT", icon: Layers },
];

const DEVELOPER_PILLARS = [
  {
    title: "Full Stack & Web",
    tracks: "4 Tracks · ₹999/track",
    stack: "Java 21 Spring Boot, MERN, Next.js 15 SaaS & React Native",
    icon: Code2,
    href: "/courses?category=" + encodeURIComponent("Full Stack & Web"),
  },
  {
    title: "AI, Agents & Data",
    tracks: "3 Tracks · ₹999/track",
    stack: "RAG Pipelines, LangGraph & MCP Servers, SQL & BI",
    icon: Cpu,
    href: "/courses?category=" + encodeURIComponent("AI & Data"),
  },
  {
    title: "DSA, System Design & Go",
    tracks: "2 Tracks · ₹999/track",
    stack: "LLD/HLD Interviews, Distributed Systems & Golang gRPC",
    icon: Terminal,
    href: "/courses?category=" + encodeURIComponent("DSA & Systems"),
  },
  {
    title: "Cloud, Security & QA",
    tracks: "3 Tracks · ₹999/track",
    stack: "DevOps K8s & AWS, OWASP Pentesting & Playwright SDET",
    icon: ShieldCheck,
    href: "/courses?category=" + encodeURIComponent("Cloud, Security & QA"),
  },
];

const HOME_FAQS = [
  {
    q: "Who is PrepLens built for — school/entrance students or developers?",
    a: "PrepLens runs two completely separate, distraction-free portals under one brand: PrepLens Learn (/learn/syllabus) for Class 9–12, NEET UG, and JEE aspirants, and the Developer Suite (/dashboard & /courses) for engineers doing GitHub repo audits, ATS resume matching, and 12 Career Tracks.",
  },
  {
    q: "How does PrepLens help students stop wasting hours on YouTube and Telegram?",
    a: "Instead of switching between YouTube shorts, ad-heavy PDF sites, and static timetables, PrepLens combines structured lectures, sanitized Smart PYQs with CBSE step-marking schemes, a built-in Focus Timer, Mistake Locker drills, Weakness Heatmaps, and a Self-Healing Study Plan inside one focused workspace.",
  },
  {
    q: "Can students browse Syllabus and Smart PYQs without paying or logging in?",
    a: "Yes. Guests can open /learn/syllabus and /learn/pyq right away to browse chapters and try Smart PYQs. Free accounts include 5 daily AI doubts, first 2 topics per chapter, sample PYQs, 2 free mock tests, and daily Mistake Locker recovery drills.",
  },
  {
    q: "How does PrepLens keep developer GitHub repositories private?",
    a: "GitHub analysis inspects code structure, modularity, and security patterns transiently in-memory over OAuth. PrepLens never permanently stores your proprietary source code or uses it to train external models.",
  },
  {
    q: "How do Developer Virtual Internship Certificates (₹999/track) get verified?",
    a: "After completing your chosen Career Track modules in Focus Mode, push your final capstone repository to GitHub. Human admins review your repo within 48 hours—approved submissions receive a unique verification URL on /verify/:id, and rejected submissions include actionable feedback with unlimited free retries.",
  },
];

export function LandingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const rawWing = searchParams.get("wing");
  const activeWing: HomeWing = rawWing === "dev" ? "dev" : "student";

  const handleSwitchWing = (wing: HomeWing) => {
    setSearchParams({ wing }, { replace: true });
  };

  const handleOpenAcademicTrack = (goal: string) => {
    try {
      localStorage.setItem("learn_exam_goal", goal);
    } catch {
      // ignore storage errors
    }
    navigate(`/learn/syllabus?goal=${encodeURIComponent(goal)}`);
  };

  return (
    <PublicLayout>
      {/* 1. Open-Canvas Dual-Wing Hero (Flush to Navbar Container, Zero Box-in-Box Clutter) */}
      <section className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top_right,_#E1EEF7_0%,_#FBF9F5_55%,_#FFFFFF_100%)] py-6 sm:py-8 lg:pt-10 lg:pb-11">
        {/* Subtle Architectural Blueprint Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(22,50,92,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(22,50,92,0.04) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        <div className="relative w-full px-3 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center">
            {/* Left 6 Cols: Open Editorial Typography with Generous Line-Height & Rhythm */}
            <div className="lg:col-span-6 min-w-0">
              {/* Wing Switcher Pill */}
              <div
                className="flex flex-col sm:inline-flex sm:flex-row items-stretch sm:items-center gap-1.5 rounded-2xl sm:rounded-full bg-white/95 border border-[#D4DFE9] p-1.5 mb-5 sm:mb-6 shadow-2xs w-full sm:w-auto max-w-full"
                role="tablist"
                aria-label="Choose PrepLens experience"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeWing === "student"}
                  onClick={() => handleSwitchWing("student")}
                  className={cn(
                    "inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl sm:rounded-full px-3.5 sm:px-4 min-h-[44px] sm:min-h-0 py-2 text-xs font-bold transition-all cursor-pointer",
                    activeWing === "student"
                      ? "bg-[#16325C] text-white shadow-xs"
                      : "text-slate-600 hover:text-[#16325C]"
                  )}
                >
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>Students · Class 9–12, JEE &amp; NEET</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeWing === "dev"}
                  onClick={() => handleSwitchWing("dev")}
                  className={cn(
                    "inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl sm:rounded-full px-3.5 sm:px-4 min-h-[44px] sm:min-h-0 py-2 text-xs font-bold transition-all cursor-pointer",
                    activeWing === "dev"
                      ? "bg-brand-coral text-white shadow-xs"
                      : "text-slate-600 hover:text-brand-navy"
                  )}
                >
                  <Code2 className="w-4 h-4 shrink-0" />
                  <span>Developers · GitHub AI &amp; 12 Tracks</span>
                </button>
              </div>

              {activeWing === "student" ? (
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#EAF1F6] border border-[#CFE0EC] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#16325C] mb-4">
                    <Sparkles className="w-3.5 h-3.5 text-brand-coral" />
                    Anti-Distraction Exam Preparation OS
                  </div>

                  <h1 className="text-[clamp(1.55rem,4.4vw,3.4rem)] font-serif text-brand-navy tracking-[-0.01em] leading-[1.2] mb-3.5 sm:mb-5">
                    Crack Boards, NEET &amp;{" "}
                    <span className="text-brand-coral">JEE Without Distractions.</span>
                  </h1>

                  <p className="text-sm sm:text-base lg:text-[17px] text-slate-600 leading-[1.6] sm:leading-[1.72] max-w-xl mb-5 sm:mb-7">
                    Stop losing hours to YouTube shorts and messy watermarked Telegram PDFs. Study CBSE &amp; NCERT chapters, solve step-marking Smart PYQs, track Mistakes, and follow an adaptive roadmap in one clean workspace.
                  </p>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 mb-8">
                    <Link to="/learn/syllabus">
                      <Button className="w-full sm:w-auto h-12 px-7 rounded-full font-bold text-xs uppercase tracking-wider bg-[#16325C] hover:bg-[#0F2445] text-white shadow-sm cursor-pointer">
                        Open Student Hub <ArrowRight className="ml-2 w-4 h-4" />
                      </Button>
                    </Link>
                    <Link to="/learn/pyq">
                      <Button
                        variant="outline"
                        className="w-full sm:w-auto h-12 px-7 rounded-full font-bold text-xs uppercase tracking-wider bg-white border-[#C9DAE6] text-[#16325C] hover:bg-[#EAF1F6] cursor-pointer"
                      >
                        Try Smart PYQs Free
                      </Button>
                    </Link>
                  </div>

                  {/* Airy 2x2 Feature Highlights (Zero Cramped 4-Col Collision) */}
                  <div className="pt-6 border-t border-[#DCE5EC] grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-[#EAF1F6] text-[#16325C] flex items-center justify-center shrink-0">
                        <Clock className="w-4 h-4" />
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-[13px] font-bold text-[#16325C]">Zero Ads &amp; Shorts</p>
                        <p className="text-xs text-slate-500 leading-relaxed">Built-in 25m Focus Timer &amp; clean PDFs</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-brand-coral/10 text-brand-coral flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-[13px] font-bold text-[#16325C]">CBSE Step Marking</p>
                        <p className="text-xs text-slate-500 leading-relaxed">Half-mark examiner split &amp; NCERT traps</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                        <BookmarkCheck className="w-4 h-4" />
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-[13px] font-bold text-[#16325C]">Mistake Locker + Heatmap</p>
                        <p className="text-xs text-slate-500 leading-relaxed">Auto-rebalances missed days automatically</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <Trophy className="w-4 h-4" />
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-[13px] font-bold text-[#16325C]">₹2,100 Topper Cash Awards</p>
                        <p className="text-xs text-slate-500 leading-relaxed">Monthly streak prizes + referral XP</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-brand-coral/10 border border-brand-coral/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-coral mb-4">
                    <GitBranch className="w-3.5 h-3.5" />
                    Engineering Intelligence &amp; Career Suite
                  </div>

                  <h1 className="text-[clamp(1.55rem,4.4vw,3.4rem)] font-serif text-brand-navy tracking-[-0.01em] leading-[1.2] mb-3.5 sm:mb-5">
                    Prove Your Code.{" "}
                    <span className="text-brand-coral">Ship Your Career.</span>
                  </h1>

                  <p className="text-sm sm:text-base lg:text-[17px] text-slate-600 leading-[1.6] sm:leading-[1.72] max-w-xl mb-5 sm:mb-7">
                    Run transient in-memory GitHub code &amp; security audits, verify ATS resume claims against actual shipped repos, practice adaptive AI technical interviews, and earn human-reviewed Capstone certificates.
                  </p>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 mb-8">
                    <Link to="/login">
                      <Button className="w-full sm:w-auto h-12 px-7 rounded-full font-bold text-xs uppercase tracking-wider bg-brand-coral hover:bg-[#e55d4b] text-white shadow-sm cursor-pointer">
                        Developer Sign In <ArrowRight className="ml-2 w-4 h-4" />
                      </Button>
                    </Link>
                    <Link to="/courses">
                      <Button
                        variant="outline"
                        className="w-full sm:w-auto h-12 px-7 rounded-full font-bold text-xs uppercase tracking-wider bg-white border-[#C9DAE6] text-[#16325C] hover:bg-[#EAF1F6] cursor-pointer"
                      >
                        Explore 12 Dev Tracks
                      </Button>
                    </Link>
                  </div>

                  {/* Airy 2x2 Engineering Highlights */}
                  <div className="pt-6 border-t border-[#DCE5EC] grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4" />
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-[13px] font-bold text-[#16325C]">Transient In-Memory Audit</p>
                        <p className="text-xs text-slate-500 leading-relaxed">Zero repository source code retention</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-[#EAF1F6] text-[#16325C] flex items-center justify-center shrink-0">
                        <GitBranch className="w-4 h-4" />
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-[13px] font-bold text-[#16325C]">ATS + JD Claim Match</p>
                        <p className="text-xs text-slate-500 leading-relaxed">Skills cross-checked against real commits</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-brand-coral/10 text-brand-coral flex items-center justify-center shrink-0">
                        <Code2 className="w-4 h-4" />
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-[13px] font-bold text-[#16325C]">12 Structured Career Tracks</p>
                        <p className="text-xs text-slate-500 leading-relaxed">Java 21, MERN, LangGraph AI, Go &amp; K8s</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <Award className="w-4 h-4" />
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-[13px] font-bold text-[#16325C]">48h Human Capstone Review</p>
                        <p className="text-xs text-slate-500 leading-relaxed">Public verified badge on /verify/:id</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right 6 Cols: Interactive Workspace Stage */}
            <div className="lg:col-span-6 min-w-0">
              {activeWing === "student" ? (
                <StudentStudyOsPreview />
              ) : (
                <DeveloperSuitePreview />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Flush Proof Ribbon — Bridges Hero to Content Without Dead Whitespace */}
      <section className="bg-[#16325C] text-white border-y border-[#234579]">
        <div className="w-full px-4 sm:px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/15">
            <div className="py-4 pr-4 lg:px-6 lg:first:pl-0">
              <p className="text-sm sm:text-base font-bold text-white">7 Academic Tracks</p>
              <p className="text-xs text-[#A5C5DA] mt-0.5 leading-relaxed">Class 9–12, NEET UG, JEE Mains &amp; Adv</p>
            </div>
            <div className="py-4 pl-4 lg:px-6">
              <p className="text-sm sm:text-base font-bold text-white">12 Developer Tracks</p>
              <p className="text-xs text-[#A5C5DA] mt-0.5 leading-relaxed">Full Stack, AI Agents, DSA, Go &amp; Cloud</p>
            </div>
            <div className="py-4 pr-4 lg:px-6">
              <p className="text-sm sm:text-base font-bold text-white">₹2,100 Top Rank Prize</p>
              <p className="text-xs text-[#A5C5DA] mt-0.5 leading-relaxed">Monthly scholar cash awards &amp; streaks</p>
            </div>
            <div className="py-4 pl-4 lg:px-6 lg:last:pr-0">
              <p className="text-sm sm:text-base font-bold text-white">Zero Code Retention</p>
              <p className="text-xs text-[#A5C5DA] mt-0.5 leading-relaxed">Transient in-memory GitHub OAuth scan</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. High-Contrast Asymmetric Split: Distraction Chaos vs. PrepLens Navy OS */}
      <section className="py-6 sm:py-10 md:py-14 bg-white border-b border-[#E6E3DC]">
        <div className="w-full px-3 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-8">
            <div className="max-w-2xl space-y-1.5 sm:space-y-2">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-brand-coral">
                Why Good Students Still Lose Marks
              </span>
              <h2 className="fluid-h2 lg:text-4xl font-serif text-brand-navy tracking-[-0.01em] leading-[1.25]">
                Replace Scattered Distractions with a Complete Study OS
              </h2>
            </div>
            <Link
              to="/features"
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 text-xs font-bold text-[#16325C] hover:text-brand-coral shrink-0"
            >
              Inspect all 12 platform tools <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
            {/* Chaos Side (Left 5 Cols) */}
            <div className="lg:col-span-5 min-w-0 rounded-2xl sm:rounded-3xl bg-[#F7F5F0] border border-[#E6E0D4] p-4 sm:p-6 lg:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-100/80 border border-rose-200 px-3 py-1 text-[11px] font-bold text-rose-800 mb-4">
                  <X className="w-3.5 h-3.5" /> Typical YouTube &amp; Telegram Prep
                </div>
                <h3 className="font-serif text-2xl text-brand-navy leading-[1.3] mb-5">
                  Where Focus &amp; Consistency Quietly Break
                </h3>
                <ul className="space-y-4 text-sm text-slate-700 leading-[1.65]">
                  {[
                    "Open YouTube for 1 chapter lecture → lose 90 minutes to Shorts & feed recommendations.",
                    "Download messy Telegram/coaching PDFs filled with watermarks and missing marking keys.",
                    "No automatic record of wrong MCQs — repeat the same conceptual traps on exam day.",
                    "One missed week makes rigid static PDF timetables useless, triggering backlog stress.",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <span className="w-5 h-5 rounded-full bg-rose-200/70 text-rose-700 flex items-center justify-center shrink-0 mt-1">
                        <X className="w-3 h-3" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* PrepLens OS Side (Right 7 Cols — Deep Navy Contrast Card) */}
            <div className="lg:col-span-7 min-w-0 rounded-2xl sm:rounded-3xl bg-[#16325C] text-white p-4 sm:p-6 lg:p-8 shadow-sm flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold text-emerald-300 mb-3 sm:mb-4">
                  <Check className="w-3.5 h-3.5" /> PrepLens Anti-Distraction OS
                </div>
                <h3 className="font-serif text-xl sm:text-[1.75rem] text-white leading-[1.3] mb-4 sm:mb-5">
                  Built to Keep You Locked In Till Exam Day
                </h3>
                <div className="mobile-swipe-row sm:grid sm:grid-cols-2 gap-3 sm:gap-4 text-sm leading-[1.65]">
                  {[
                    {
                      title: "All-in-One Topic Studio",
                      body: "Lectures, Master Notes PDFs, Formulas & NCERT Line-Traps without ever leaving your study tab.",
                    },
                    {
                      title: "Step-Marking Smart PYQs",
                      body: "Sanitized question archives with CBSE half-mark splits, examiner pitfalls, and timed CBT mode.",
                    },
                    {
                      title: "Mistake Locker + Heatmap",
                      body: "Every wrong MCQ routes straight into Mistake Locker recovery drills synced with your weak topics.",
                    },
                    {
                      title: "AI Self-Healing Roadmap",
                      body: "Missed 2 study days? Rebalance your daily schedule around your actual exam countdown in 1 click.",
                    },
                  ].map((point) => (
                    <div
                      key={point.title}
                      className="rounded-2xl bg-[#0F2344] border border-white/10 p-4 space-y-1.5"
                    >
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                        <p className="font-bold text-white text-[13px]">{point.title}</p>
                      </div>
                      <p className="text-xs text-white/75 leading-relaxed">{point.body}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-5 mt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#A5C5DA]">
                  Guest-friendly Syllabus &amp; Smart PYQs · Zero ads inside study tabs
                </span>
                <Link
                  to="/learn/syllabus"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-white hover:text-brand-coral transition-colors"
                >
                  Open Student Study Hub <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Architectural Track Directory: 7 Academic Chips + Clean Dev Ledger */}
      <section className="py-6 sm:py-10 md:py-14 bg-[#F7F5F0] border-b border-[#E6E3DC]">
        <div className="w-full px-3 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-8">
            <div className="max-w-2xl space-y-1.5 sm:space-y-2">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4A7B9D]">
                19 Structured Tracks Across 2 Independent Portals
              </span>
              <h2 className="fluid-h2 lg:text-4xl font-serif text-brand-navy tracking-[-0.01em] leading-[1.25]">
                Jump Straight Into Your Track
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md leading-relaxed">
              Students work strictly inside PrepLens Learn. Developers work inside the Engineering Portal — zero workspace overlap.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
            {/* Academic Wing (Left 6 Cols) */}
            <div className="lg:col-span-6 min-w-0 bg-white rounded-2xl sm:rounded-3xl border border-[#DCE5EC] p-4 sm:p-6 lg:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#EAF1F6] text-[#16325C] flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="space-y-0.5">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#4A7B9D]">
                        Academic &amp; Entrance Portal
                      </span>
                      <h3 className="font-serif text-xl sm:text-2xl text-brand-navy leading-[1.28]">
                        PrepLens Learn (7 Tracks)
                      </h3>
                    </div>
                  </div>
                  <Link
                    to="/learn/pyq"
                    className="text-xs font-bold text-[#16325C] hover:text-brand-coral shrink-0"
                  >
                    Smart PYQs →
                  </Link>
                </div>

                <div className="mobile-swipe-row sm:grid sm:grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3 mb-5 sm:mb-6">
                  {ACADEMIC_TRACK_CHIPS.map((track) => (
                    <button
                      key={track.goal}
                      type="button"
                      onClick={() => handleOpenAcademicTrack(track.goal)}
                      className="rounded-2xl border border-[#DCE5EC] bg-[#F7FAFC] hover:bg-[#16325C] hover:text-white hover:border-[#16325C] p-3.5 min-h-[44px] text-left transition-all group cursor-pointer space-y-1"
                    >
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#4A7B9D] group-hover:text-[#A5C5DA]">
                        {track.badge}
                      </span>
                      <p className="text-sm font-bold text-[#16325C] group-hover:text-white leading-snug">
                        {track.label}
                      </p>
                      <p className="text-xs text-slate-500 group-hover:text-white/80 leading-snug">
                        {track.sub}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500 leading-relaxed">
                  Guest exploration free · Yearly passes from ₹999
                </span>
                <Link to="/learn/syllabus">
                  <Button className="h-10 px-5 rounded-xl bg-[#16325C] hover:bg-[#0F2445] text-white text-xs font-bold cursor-pointer">
                    Open Student Hub
                  </Button>
                </Link>
              </div>
            </div>

            {/* Developer Wing (Right 6 Cols — Clean Architectural Ledger Rows) */}
            <div className="lg:col-span-6 min-w-0 bg-white rounded-2xl sm:rounded-3xl border border-[#DCE5EC] p-4 sm:p-6 lg:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-coral/10 text-brand-coral flex items-center justify-center shrink-0">
                      <Code2 className="w-5 h-5" />
                    </div>
                    <div className="space-y-0.5">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-brand-coral">
                        Software Engineering Portal
                      </span>
                      <h3 className="font-serif text-xl sm:text-2xl text-brand-navy leading-[1.28]">
                        Developer Suite (12 Career Tracks)
                      </h3>
                    </div>
                  </div>
                  <Link
                    to="/repositories"
                    className="text-xs font-bold text-brand-coral hover:text-brand-navy shrink-0"
                  >
                    Repo Audits →
                  </Link>
                </div>

                <div className="divide-y divide-slate-100 border-y border-slate-100 mb-6">
                  {DEVELOPER_PILLARS.map((pillar) => {
                    const Icon = pillar.icon;
                    return (
                      <Link
                        key={pillar.title}
                        to={pillar.href}
                        className="py-3.5 flex items-start justify-between gap-4 hover:bg-[#FAFBFD] px-2 -mx-2 rounded-xl transition-colors group"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-brand-cream border border-[#E6E3DC] text-brand-coral flex items-center justify-center shrink-0 mt-0.5">
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="space-y-1 min-w-0">
                            <p className="text-sm font-bold text-brand-navy group-hover:text-brand-coral transition-colors leading-snug">
                              {pillar.title}
                            </p>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {pillar.stack}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-[#16325C] bg-[#EAF1F6] px-2.5 py-1 rounded-full shrink-0 mt-0.5">
                          {pillar.tracks}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500 leading-relaxed">
                  48h human capstone review · Track &amp; Dev Pro options
                </span>
                <Link to="/courses">
                  <Button className="h-10 px-5 rounded-xl bg-brand-coral hover:bg-[#e55d4b] text-white text-xs font-bold cursor-pointer">
                    Browse 12 Dev Tracks
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Contrasting Verified Outcomes Band (Warm Scholar Awards vs. Dark Dev Capstone Studio) */}
      <section className="py-6 sm:py-10 md:py-14 bg-white border-b border-[#E6E3DC]">
        <div className="w-full px-3 sm:px-6">
          <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
            {/* Student Monthly Awards (Warm Editorial Highlight) */}
            <div className="min-w-0 rounded-2xl sm:rounded-3xl bg-[#FDF8EE] border border-[#EADBC0] p-4 sm:p-6 lg:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 border border-amber-300/60 px-3 py-1 text-[11px] font-bold text-amber-900 mb-3 sm:mb-4">
                  <Trophy className="w-3.5 h-3.5 text-amber-700" /> Student Habit &amp; Cash Rewards
                </div>
                <h2 className="font-serif fluid-h2 sm:text-3xl text-brand-navy leading-[1.28] mb-2.5 sm:mb-3">
                  Daily Streaks That Reward Consistency
                </h2>
                <p className="text-sm text-slate-600 leading-[1.6] sm:leading-[1.7] mb-4 sm:mb-6">
                  Consistent Daily PYQs, Mock Tests, and Mistake Locker drills earn Leaderboard XP. Top 3 monthly eligible Premium scholars win cash awards and trophies, plus +200 XP on referrals.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 mb-5 sm:mb-6 text-center">
                  <div className="rounded-2xl bg-white border border-[#EADBC0] p-3.5 space-y-1">
                    <p className="text-[11px] font-bold uppercase text-amber-700">1st Place</p>
                    <p className="text-xl font-black text-[#16325C]">₹2,100</p>
                    <p className="text-[11px] text-slate-500">+ Trophy</p>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#EADBC0] p-3.5 space-y-1">
                    <p className="text-[11px] font-bold uppercase text-[#4A7B9D]">2nd Place</p>
                    <p className="text-xl font-black text-[#16325C]">₹1,100</p>
                    <p className="text-[11px] text-slate-500">Monthly</p>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#EADBC0] p-3.5 space-y-1">
                    <p className="text-[11px] font-bold uppercase text-brand-coral">3rd Place</p>
                    <p className="text-xl font-black text-[#16325C]">₹500</p>
                    <p className="text-[11px] text-slate-500">Monthly</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to="/learn/leaderboard">
                  <Button className="h-10 px-5 rounded-xl bg-[#16325C] text-white hover:bg-[#0F2445] font-bold text-xs cursor-pointer">
                    View National Leaderboard
                  </Button>
                </Link>
                <Link
                  to="/learn/pricing"
                  className="text-xs font-bold text-[#16325C] hover:text-brand-coral transition-colors"
                >
                  Student Passes (₹999–₹1,499) →
                </Link>
              </div>
            </div>

            {/* Developer Capstone Review Studio (Deep Slate Contrast) */}
            <div className="min-w-0 rounded-2xl sm:rounded-3xl bg-[#0F172A] text-white border border-slate-800 p-4 sm:p-6 lg:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-brand-coral/20 border border-brand-coral/40 px-3 py-1 text-[11px] font-bold text-brand-coral mb-4">
                  <Award className="w-3.5 h-3.5" /> Mentored Developer Internships
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl text-white leading-[1.28] mb-3">
                  Build Real Capstones. Get Reviewed in 48 Hours.
                </h2>
                <p className="text-sm text-slate-300 leading-[1.7] mb-6">
                  Enroll per career track (₹999), learn in distraction-free Focus Mode, push your capstone architecture to GitHub, and get reviewed by engineers for a LinkedIn-ready /verify/:id certificate.
                </p>

                <div className="grid sm:grid-cols-2 gap-3 mb-6 text-xs">
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 flex items-start gap-3">
                    <FileText className="w-4 h-4 text-brand-coral shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold text-white text-[13px]">Actionable Code Feedback</p>
                      <p className="text-slate-300 leading-relaxed">Unlimited free resubmissions</p>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 flex items-start gap-3">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold text-white text-[13px]">Public Certificate ID</p>
                      <p className="text-slate-300 leading-relaxed">Verifiable on /verify/:id</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to="/courses">
                  <Button className="h-10 px-5 rounded-xl bg-brand-coral hover:bg-[#e55d4b] text-white font-bold text-xs cursor-pointer">
                    Enroll in a Track — ₹999
                  </Button>
                </Link>
                <Link
                  to="/dev-pricing"
                  className="text-xs font-bold text-[#8DB4C9] hover:text-white transition-colors"
                >
                  Compare Dev Pro (₹499/mo) →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Transparent INR Plans Card + Open Editorial FAQ */}
      <section className="py-6 sm:py-10 md:py-14 bg-[#FBF9F5]">
        <div className="w-full px-3 sm:px-6">
          <div className="grid lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-start">
            {/* Left 5 Cols: Real INR Plans Summary */}
            <div className="lg:col-span-5 min-w-0 space-y-5">
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-coral">
                  Zero Hidden Subscriptions
                </span>
                <h2 className="font-serif text-2xl sm:text-4xl text-brand-navy leading-[1.25]">
                  Honest INR Plans
                </h2>
                <p className="text-sm text-slate-600 leading-[1.7]">
                  Start free on both wings. Unlock full exams or engineering tracks via Razorpay (UPI / Cards / NetBanking).
                </p>
              </div>

              <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#DCE5EC] p-4 sm:p-6 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold text-[#4A7B9D] uppercase tracking-wider">Student Passes</p>
                    <p className="font-serif text-lg sm:text-xl text-brand-navy leading-snug">Class 9–12, JEE &amp; NEET</p>
                  </div>
                  <div className="sm:text-right shrink-0 space-y-0.5">
                    <p className="text-lg sm:text-xl font-black text-[#16325C]">₹999 – ₹1,499</p>
                    <p className="text-xs text-slate-500">per academic year</p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 pb-1">
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold text-brand-coral uppercase tracking-wider">Developer Wing</p>
                    <p className="font-serif text-lg sm:text-xl text-brand-navy leading-snug">Career Tracks &amp; Dev Pro</p>
                  </div>
                  <div className="sm:text-right shrink-0 space-y-0.5">
                    <p className="text-lg sm:text-xl font-black text-[#16325C]">₹999 / track</p>
                    <p className="text-xs text-slate-500">Dev Pro ₹499/mo · ₹3,999/yr</p>
                  </div>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <Link to="/pricing" className="flex-1">
                    <Button className="w-full h-11 rounded-xl bg-[#16325C] hover:bg-[#0F2445] text-white text-xs font-bold cursor-pointer">
                      Compare All Plans
                    </Button>
                  </Link>
                  <Link to="/learn/pricing" className="flex-1">
                    <Button
                      variant="outline"
                      className="w-full h-11 rounded-xl border-[#C9DAE6] text-[#16325C] hover:bg-[#EAF1F6] text-xs font-bold cursor-pointer"
                    >
                      Student Checkout
                    </Button>
                  </Link>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Open Editorial FAQ Accordion (Directly on Page Canvas, Distinct from Subpage Cards) */}
            <div className="lg:col-span-7 min-w-0">
              <div className="flex items-center justify-between gap-3 mb-4 pb-4 border-b border-[#E2DFD7]">
                <h2 className="font-serif text-2xl sm:text-3xl text-brand-navy leading-[1.28]">
                  Quick Answers
                </h2>
                <Link
                  to="/faq"
                  className="text-xs font-bold text-brand-coral hover:text-brand-navy shrink-0"
                >
                  View all 12 FAQs →
                </Link>
              </div>

              <Accordion type="single" collapsible defaultValue="faq-0" className="w-full">
                {HOME_FAQS.map((item, i) => (
                  <AccordionItem
                    key={item.q}
                    value={`faq-${i}`}
                    className="border-b border-[#E2DFD7] last:border-0"
                  >
                    <AccordionTrigger className="text-left font-serif text-lg text-brand-navy hover:text-brand-coral hover:no-underline py-4 leading-[1.4] cursor-pointer">
                      {item.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-slate-600 leading-[1.72] pb-4">
                      {item.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Crisp Navy Dual-Portal Footer CTA Band (Explicit text-white) */}
      <section className="py-6 sm:py-10 bg-[#16325C] text-white border-t border-[#234579]">
        <div className="w-full px-3 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl sm:text-3xl text-white tracking-[-0.01em] leading-[1.28]">
              Pick Your Wing and Start Free Today.
            </h2>
            <p className="text-sm text-[#B8D2E3] leading-relaxed">
              Class 9–12, NEET &amp; JEE aspirants enter the Study Hub. Engineers start inside the Developer Portal.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0 w-full md:w-auto">
            <Link to="/learn/syllabus">
              <Button className="w-full sm:w-auto h-11 px-6 rounded-full font-bold text-xs uppercase tracking-wider bg-white text-[#16325C] hover:bg-[#EAF1F6] cursor-pointer">
                Open Student Hub <ArrowRight className="ml-1.5 w-4 h-4" />
              </Button>
            </Link>
            <Link to="/register">
              <Button className="w-full sm:w-auto h-11 px-6 rounded-full font-bold text-xs uppercase tracking-wider bg-brand-coral hover:bg-[#e55d4b] text-white cursor-pointer">
                Create Developer Account
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
