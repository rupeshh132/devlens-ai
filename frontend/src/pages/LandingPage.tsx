import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Check,
  Code2,
  Cpu,
  GraduationCap,
  ShieldCheck,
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
import { cn } from "@/lib/utils";

type HomeWing = "student" | "dev";

const ACADEMIC_TRACK_CHIPS = [
  { label: "Class 9", sub: "NCERT + PYQs", goal: "Class 9", badge: "Foundation" },
  { label: "Class 10", sub: "Boards + Keys", goal: "Class 10", badge: "Boards" },
  { label: "Class 11", sub: "PCM / PCB Core", goal: "Class 11", badge: "Senior" },
  { label: "Class 12", sub: "Boards + Notes", goal: "Class 12", badge: "Boards" },
  { label: "NEET UG", sub: "NCERT + PYQs", goal: "NEET UG", badge: "Medical" },
  { label: "JEE Mains", sub: "Mock Tests + PYQs", goal: "JEE Mains", badge: "Engineering" },
  { label: "JEE Advanced", sub: "Paper 1 & 2", goal: "JEE Advanced", badge: "IIT" },
];

const DEVELOPER_PILLARS = [
  {
    title: "Full Stack & Web",
    tracks: "4 Tracks · ₹999",
    stack: "Java Spring Boot, MERN, Next.js & React Native",
    icon: Code2,
    href: "/courses?category=" + encodeURIComponent("Full Stack & Web"),
  },
  {
    title: "AI & Data Science",
    tracks: "3 Tracks · ₹999",
    stack: "RAG Apps, AI Agents, Python, SQL & Analytics",
    icon: Cpu,
    href: "/courses?category=" + encodeURIComponent("AI & Data"),
  },
  {
    title: "DSA & System Design",
    tracks: "2 Tracks · ₹999",
    stack: "Interview Prep, System Design & Go Backend",
    icon: Terminal,
    href: "/courses?category=" + encodeURIComponent("DSA & Systems"),
  },
  {
    title: "Cloud, Security & QA",
    tracks: "3 Tracks · ₹999",
    stack: "Docker, Kubernetes, AWS, Security & Testing",
    icon: ShieldCheck,
    href: "/courses?category=" + encodeURIComponent("Cloud, Security & QA"),
  },
];

const HOME_FAQS = [
  {
    q: "Who is PrepLens made for?",
    a: "PrepLens has two separate spaces: one for Class 9–12, NEET & JEE students, and another for software developers preparing for tech jobs.",
  },
  {
    q: "Can students use PrepLens for free?",
    a: "Yes. You can browse chapters and solve sample past papers right away without paying. Free accounts also include daily practice questions and 2 free mock tests.",
  },
  {
    q: "How does it help students focus better?",
    a: "Everything you need — clean NCERT notes, past papers with step-by-step answers, a built-in focus timer, and a mistake tracker — stays in one ad-free place.",
  },
  {
    q: "Is my GitHub code safe during developer audits?",
    a: "Yes. We only read your repository structure in memory to generate your review. Your source code is never saved on our servers.",
  },
  {
    q: "How do developer certificates work?",
    a: "Complete any career track (₹999), submit your final GitHub project, and our engineers review it within 48 hours to issue a verified certificate link.",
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
      {/* 1. Clean Editorial Hero with Real Human Photography */}
      <section className="relative bg-gradient-to-b from-[#F4F8FB] via-[#FBF9F5] to-white py-10 sm:py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left 6 Cols: Short, Clear Copy */}
            <div className="lg:col-span-6 min-w-0">
              {/* Wing Switcher */}
              <div
                className="flex flex-col sm:inline-flex sm:flex-row items-stretch sm:items-center gap-1.5 rounded-2xl sm:rounded-full bg-white border border-[#D4DFE9] p-1.5 mb-7 shadow-2xs w-full sm:w-auto"
                role="tablist"
                aria-label="Choose PrepLens experience"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeWing === "student"}
                  onClick={() => handleSwitchWing("student")}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-xl sm:rounded-full px-4 min-h-[42px] sm:min-h-0 py-2 text-xs font-bold transition-all cursor-pointer",
                    activeWing === "student"
                      ? "bg-[#16325C] text-white"
                      : "text-slate-600 hover:text-[#16325C]"
                  )}
                >
                  <GraduationCap className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>Students · Class 9–12, JEE &amp; NEET</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeWing === "dev"}
                  onClick={() => handleSwitchWing("dev")}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-xl sm:rounded-full px-4 min-h-[42px] sm:min-h-0 py-2 text-xs font-bold transition-all cursor-pointer",
                    activeWing === "dev"
                      ? "bg-brand-coral text-white"
                      : "text-slate-600 hover:text-brand-navy"
                  )}
                >
                  <Code2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>Developers · Coding &amp; Jobs</span>
                </button>
              </div>

              {activeWing === "student" ? (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-coral mb-3">
                    Class 9–12 · JEE · NEET
                  </p>

                  <h1 className="text-3xl sm:text-4xl lg:text-[3.25rem] font-serif text-brand-navy tracking-tight leading-[1.15] mb-4 sm:mb-5">
                    Study Without Distractions.{" "}
                    <span className="text-brand-coral">Score Higher.</span>
                  </h1>

                  <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-lg mb-7">
                    Clean NCERT notes, real past exam papers, and a focus timer — all in one ad-free place.
                  </p>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 mb-8">
                    <Link to="/learn/syllabus">
                      <Button className="w-full sm:w-auto h-12 px-7 rounded-full font-bold text-xs uppercase tracking-wider bg-[#16325C] hover:bg-[#0F2445] text-white cursor-pointer">
                        Start Studying Free <ArrowRight className="ml-2 w-4 h-4" />
                      </Button>
                    </Link>
                    <Link to="/learn/pyq">
                      <Button
                        variant="outline"
                        className="w-full sm:w-auto h-12 px-7 rounded-full font-bold text-xs uppercase tracking-wider bg-white border-[#C9DAE6] text-[#16325C] hover:bg-[#EAF1F6] cursor-pointer"
                      >
                        Solve Past Papers
                      </Button>
                    </Link>
                  </div>

                  <div className="pt-6 border-t border-[#DCE5EC] grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm text-slate-700">
                    {[
                      "No ads or YouTube shorts",
                      "Past papers with step answers",
                      "Save & revise wrong questions",
                      "Monthly topper cash prizes",
                    ].map((item) => (
                      <div key={item} className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={2.25} />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-coral mb-3">
                    For Software Developers
                  </p>

                  <h1 className="text-3xl sm:text-4xl lg:text-[3.25rem] font-serif text-brand-navy tracking-tight leading-[1.15] mb-4 sm:mb-5">
                    Build Real Projects.{" "}
                    <span className="text-brand-coral">Get Hired Faster.</span>
                  </h1>

                  <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-lg mb-7">
                    Review your GitHub code, match your resume to job roles, and earn engineer-reviewed certificates.
                  </p>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 mb-8">
                    <Link to="/login">
                      <Button className="w-full sm:w-auto h-12 px-7 rounded-full font-bold text-xs uppercase tracking-wider bg-brand-coral hover:bg-[#e55d4b] text-white cursor-pointer">
                        Developer Sign In <ArrowRight className="ml-2 w-4 h-4" />
                      </Button>
                    </Link>
                    <Link to="/courses">
                      <Button
                        variant="outline"
                        className="w-full sm:w-auto h-12 px-7 rounded-full font-bold text-xs uppercase tracking-wider bg-white border-[#C9DAE6] text-[#16325C] hover:bg-[#EAF1F6] cursor-pointer"
                      >
                        Explore 12 Courses
                      </Button>
                    </Link>
                  </div>

                  <div className="pt-6 border-t border-[#DCE5EC] grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm text-slate-700">
                    {[
                      "Private code (never stored)",
                      "Resume vs job skill check",
                      "12 guided career courses",
                      "Verified project certificates",
                    ].map((item) => (
                      <div key={item} className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={2.25} />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right 6 Cols: Real Human Photograph */}
            <div className="lg:col-span-6 min-w-0">
              <div className="relative rounded-3xl overflow-hidden border border-[#DCE5EC] bg-white shadow-[0_20px_50px_rgba(22,50,92,0.12)]">
                <img
                  src={
                    activeWing === "student"
                      ? "/images/learn-scholars-cohort.jpg"
                      : "/images/hero-dev-coding.jpg"
                  }
                  alt={
                    activeWing === "student"
                      ? "Indian students studying together with textbooks and notes in a quiet library"
                      : "Software developer working on a laptop at a clean wooden desk"
                  }
                  className="w-full h-[300px] sm:h-[380px] lg:h-[430px] object-cover object-center"
                />
                <div className="px-5 py-4 bg-white border-t border-[#E6EDF3] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#16325C]">
                      {activeWing === "student"
                        ? "416+ Past Papers & Clean Notes"
                        : "12 Career Tracks & GitHub Audits"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {activeWing === "student"
                        ? "Class 9–12, NEET UG & JEE Mains · Free to explore"
                        : "Real project reviews within 48 hours"}
                    </p>
                  </div>
                  <Link
                    to={activeWing === "student" ? "/learn/syllabus" : "/courses"}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-coral hover:text-[#16325C] transition-colors shrink-0"
                  >
                    {activeWing === "student" ? "Open Student Hub" : "View Courses"}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Clean Stats Bar */}
      <section className="bg-[#16325C] text-white border-y border-[#234579]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/15">
            <div className="py-5 pr-4 lg:px-6 lg:first:pl-0">
              <p className="text-lg sm:text-xl font-bold text-white">7 Exam Tracks</p>
              <p className="text-xs text-[#A5C5DA] mt-0.5">Class 9–12, NEET &amp; JEE</p>
            </div>
            <div className="py-5 pl-4 lg:px-6">
              <p className="text-lg sm:text-xl font-bold text-white">416+ Past Papers</p>
              <p className="text-xs text-[#A5C5DA] mt-0.5">With step-by-step solutions</p>
            </div>
            <div className="py-5 pr-4 lg:px-6">
              <p className="text-lg sm:text-xl font-bold text-white">12 Dev Courses</p>
              <p className="text-xs text-[#A5C5DA] mt-0.5">Full Stack, AI, DSA &amp; Cloud</p>
            </div>
            <div className="py-5 pl-4 lg:px-6 lg:last:pr-0">
              <p className="text-lg sm:text-xl font-bold text-white">₹2,100 Top Prize</p>
              <p className="text-xs text-[#A5C5DA] mt-0.5">Monthly rewards for students</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Simple Comparison: Why Students Prefer PrepLens */}
      <section className="py-12 sm:py-16 lg:py-20 bg-white border-b border-[#E6E3DC]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
            <div className="max-w-xl space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-coral">
                Why PrepLens
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif text-brand-navy leading-tight">
                Less Clutter. More Focus.
              </h2>
            </div>
            <Link
              to="/features"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16325C] hover:text-brand-coral shrink-0"
            >
              See all features <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            {/* Before PrepLens */}
            <div className="lg:col-span-5 rounded-3xl bg-[#F7F5F0] border border-[#E6E0D4] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-rose-700 mb-3">
                  Without PrepLens
                </p>
                <h3 className="font-serif text-xl sm:text-2xl text-brand-navy mb-5">
                  Where Study Time Gets Wasted
                </h3>
                <ul className="space-y-4 text-sm text-slate-700 leading-relaxed">
                  {[
                    "YouTube lectures lead straight to Shorts and distractions.",
                    "Telegram PDFs are messy and miss marking keys.",
                    "Wrong answers get forgotten before the real exam.",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <X className="w-4 h-4 text-rose-600 shrink-0 mt-1" strokeWidth={2.25} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* With PrepLens */}
            <div className="lg:col-span-7 rounded-3xl bg-[#16325C] text-white p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-3">
                  With PrepLens
                </p>
                <h3 className="font-serif text-xl sm:text-2xl text-white mb-6">
                  One Calm Workspace Until Exam Day
                </h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    {
                      title: "Clean Study Notes",
                      body: "Chapter notes, formulas, and lectures in one tab.",
                    },
                    {
                      title: "Past Papers + Keys",
                      body: "Real board & entrance papers with step marking.",
                    },
                    {
                      title: "Mistake Tracker",
                      body: "Wrong MCQs are saved so you revise them daily.",
                    },
                    {
                      title: "Flexible Study Plan",
                      body: "Missed a day? Your schedule adjusts in 1 click.",
                    },
                  ].map((point) => (
                    <div
                      key={point.title}
                      className="rounded-2xl bg-[#0F2344] border border-white/10 p-4 space-y-1"
                    >
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0" strokeWidth={2.25} />
                        <p className="font-bold text-white text-sm">{point.title}</p>
                      </div>
                      <p className="text-xs text-white/75 leading-relaxed">{point.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Choose Your Track */}
      <section className="py-12 sm:py-16 lg:py-20 bg-[#F7F5F0] border-b border-[#E6E3DC]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
          <div className="max-w-xl space-y-2 mb-8 sm:mb-10">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4A7B9D]">
              19 Guided Tracks
            </p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif text-brand-navy leading-tight">
              Pick Your Class or Career Track
            </h2>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            {/* Academic Wing */}
            <div className="lg:col-span-6 bg-white rounded-3xl border border-[#DCE5EC] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-6">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#4A7B9D]">
                      For Students
                    </p>
                    <h3 className="font-serif text-xl sm:text-2xl text-brand-navy mt-0.5">
                      Class 9–12, JEE &amp; NEET
                    </h3>
                  </div>
                  <Link
                    to="/learn/pyq"
                    className="text-xs font-bold text-[#16325C] hover:text-brand-coral shrink-0"
                  >
                    Past Papers →
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                  {ACADEMIC_TRACK_CHIPS.map((track) => (
                    <button
                      key={track.goal}
                      type="button"
                      onClick={() => handleOpenAcademicTrack(track.goal)}
                      className="rounded-2xl border border-[#DCE5EC] bg-[#F7FAFC] hover:bg-[#16325C] hover:text-white hover:border-[#16325C] p-3.5 text-left transition-colors group cursor-pointer space-y-1"
                    >
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#4A7B9D] group-hover:text-[#A5C5DA]">
                        {track.badge}
                      </span>
                      <p className="text-sm font-bold text-[#16325C] group-hover:text-white">
                        {track.label}
                      </p>
                      <p className="text-xs text-slate-500 group-hover:text-white/80">
                        {track.sub}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Free to explore · Passes from ₹999/yr
                </span>
                <Link to="/learn/syllabus">
                  <Button className="h-10 px-5 rounded-xl bg-[#16325C] hover:bg-[#0F2445] text-white text-xs font-bold cursor-pointer">
                    Open Student Hub
                  </Button>
                </Link>
              </div>
            </div>

            {/* Developer Wing */}
            <div className="lg:col-span-6 bg-white rounded-3xl border border-[#DCE5EC] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-6">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-coral">
                      For Developers
                    </p>
                    <h3 className="font-serif text-xl sm:text-2xl text-brand-navy mt-0.5">
                      12 Job-Ready Courses
                    </h3>
                  </div>
                  <Link
                    to="/repositories"
                    className="text-xs font-bold text-brand-coral hover:text-brand-navy shrink-0"
                  >
                    Code Audit →
                  </Link>
                </div>

                <div className="divide-y divide-slate-100 border-y border-slate-100 mb-6">
                  {DEVELOPER_PILLARS.map((pillar) => {
                    const Icon = pillar.icon;
                    return (
                      <Link
                        key={pillar.title}
                        to={pillar.href}
                        className="py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAFBFD] px-2 -mx-2 rounded-xl transition-colors group"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <Icon className="w-5 h-5 text-[#16325C] group-hover:text-brand-coral shrink-0" strokeWidth={1.75} />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-brand-navy group-hover:text-brand-coral transition-colors">
                              {pillar.title}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {pillar.stack}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-[#16325C] bg-[#EAF1F6] px-2.5 py-1 rounded-full shrink-0">
                          {pillar.tracks}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  48h project review · Verified certificate
                </span>
                <Link to="/courses">
                  <Button className="h-10 px-5 rounded-xl bg-brand-coral hover:bg-[#e55d4b] text-white text-xs font-bold cursor-pointer">
                    Browse 12 Courses
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Rewards & Real Mentorship (With Real Human Photo) */}
      <section className="py-12 sm:py-16 lg:py-20 bg-white border-b border-[#E6E3DC]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
            {/* Student Monthly Awards */}
            <div className="rounded-3xl bg-[#FDF8EE] border border-[#EADBC0] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800 mb-3">
                  <Trophy className="w-4 h-4 text-amber-700" strokeWidth={1.75} />
                  Student Monthly Rewards
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl text-brand-navy leading-snug mb-3">
                  Stay Consistent. Win Monthly Prizes.
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  Practice daily papers and mock tests to climb the leaderboard. Top 3 students each month win cash prizes.
                </p>

                <div className="grid grid-cols-3 gap-3 mb-6 text-center">
                  <div className="rounded-2xl bg-white border border-[#EADBC0] p-3.5">
                    <p className="text-[11px] font-bold uppercase text-amber-700">1st</p>
                    <p className="text-lg sm:text-xl font-black text-[#16325C] mt-0.5">₹2,100</p>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#EADBC0] p-3.5">
                    <p className="text-[11px] font-bold uppercase text-[#4A7B9D]">2nd</p>
                    <p className="text-lg sm:text-xl font-black text-[#16325C] mt-0.5">₹1,100</p>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#EADBC0] p-3.5">
                    <p className="text-[11px] font-bold uppercase text-brand-coral">3rd</p>
                    <p className="text-lg sm:text-xl font-black text-[#16325C] mt-0.5">₹500</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <Link to="/learn/leaderboard">
                  <Button className="h-10 px-5 rounded-xl bg-[#16325C] text-white hover:bg-[#0F2445] font-bold text-xs cursor-pointer">
                    View Leaderboard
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

            {/* Developer Capstone Review with Real Photo */}
            <div className="rounded-3xl bg-[#0F172A] text-white border border-slate-800 overflow-hidden flex flex-col justify-between">
              <div className="h-44 sm:h-48 w-full overflow-hidden border-b border-white/10">
                <img
                  src="/assets/features/mock-interview.jpg"
                  alt="Developer practicing technical interview and project review on video call"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-coral mb-2.5">
                    <Award className="w-4 h-4" strokeWidth={1.75} />
                    Developer Certificates
                  </div>
                  <h2 className="font-serif text-2xl sm:text-3xl text-white leading-snug mb-3">
                    Real Project Reviews in 48 Hours.
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed mb-6">
                    Pick a ₹999 course, push your final project to GitHub, and get engineer feedback plus a verified certificate link.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <Link to="/courses">
                    <Button className="h-10 px-5 rounded-xl bg-brand-coral hover:bg-[#e55d4b] text-white font-bold text-xs cursor-pointer">
                      Enroll in a Track — ₹999
                    </Button>
                  </Link>
                  <Link
                    to="/dev-pricing"
                    className="text-xs font-bold text-[#8DB4C9] hover:text-white transition-colors"
                  >
                    Dev Pro (₹399/mo) →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Simple Pricing + Short FAQs */}
      <section className="py-12 sm:py-16 lg:py-20 bg-[#FBF9F5]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Pricing Summary */}
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-coral">
                  Simple Pricing
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-brand-navy leading-tight">
                  Start Free. Upgrade Anytime.
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Pay securely in INR via UPI, Cards, or NetBanking.
                </p>
              </div>

              <div className="bg-white rounded-3xl border border-[#DCE5EC] p-6 space-y-4">
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-bold text-[#4A7B9D] uppercase">Students</p>
                    <p className="font-serif text-lg text-brand-navy">Class 9–12, JEE &amp; NEET</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-black text-[#16325C]">₹999 – ₹1,499</p>
                    <p className="text-xs text-slate-500">per year</p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 pb-1">
                  <div>
                    <p className="text-xs font-bold text-brand-coral uppercase">Developers</p>
                    <p className="font-serif text-lg text-brand-navy">Courses &amp; Dev Pro</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-black text-[#16325C]">₹999 / track</p>
                    <p className="text-xs text-slate-500">Dev Pro ₹399/mo · ₹3,199/yr</p>
                  </div>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <Link to="/pricing" className="flex-1">
                    <Button className="w-full h-11 rounded-xl bg-[#16325C] hover:bg-[#0F2445] text-white text-xs font-bold cursor-pointer">
                      Compare Plans
                    </Button>
                  </Link>
                  <Link to="/learn/pricing" className="flex-1">
                    <Button
                      variant="outline"
                      className="w-full h-11 rounded-xl border-[#C9DAE6] text-[#16325C] hover:bg-[#EAF1F6] text-xs font-bold cursor-pointer"
                    >
                      Student Passes
                    </Button>
                  </Link>
                </div>
              </div>
            </div>

            {/* Short FAQs */}
            <div className="lg:col-span-7">
              <div className="flex items-center justify-between gap-3 mb-4 pb-4 border-b border-[#E2DFD7]">
                <h2 className="font-serif text-2xl sm:text-3xl text-brand-navy">
                  Common Questions
                </h2>
                <Link
                  to="/faq"
                  className="text-xs font-bold text-brand-coral hover:text-brand-navy shrink-0"
                >
                  All FAQs →
                </Link>
              </div>

              <Accordion type="single" collapsible defaultValue="faq-0" className="w-full">
                {HOME_FAQS.map((item, i) => (
                  <AccordionItem
                    key={item.q}
                    value={`faq-${i}`}
                    className="border-b border-[#E2DFD7] last:border-0"
                  >
                    <AccordionTrigger className="text-left font-serif text-base sm:text-lg text-brand-navy hover:text-brand-coral hover:no-underline py-4 cursor-pointer">
                      {item.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm text-slate-600 leading-relaxed pb-4">
                      {item.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Bottom CTA */}
      <section className="py-10 sm:py-12 bg-[#16325C] text-white border-t border-[#234579]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h2 className="font-serif text-2xl sm:text-3xl text-white">
              Ready to Start Free Today?
            </h2>
            <p className="text-sm text-[#B8D2E3]">
              Students start in Study Hub. Developers start in the Engineering Portal.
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
                Developer Sign Up
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
