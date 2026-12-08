import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Code2,
  Compass,
  GraduationCap,
  HeartHandshake,
  Mail,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";
import { PublicLayout } from "@/layouts/PublicLayout";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type StoryAudience = "student" | "dev";

const AUDIENCE_STORIES: Record<
  StoryAudience,
  {
    label: string;
    problemTitle: string;
    problems: string[];
    solutionTitle: string;
    solutions: string[];
    ctaLabel: string;
    ctaTo: string;
  }
> = {
  student: {
    label: "For Students & Parents (Class 9–12, NEET, JEE)",
    problemTitle: "Why Students Lose Focus Every Day",
    problems: [
      "Opening YouTube for one chapter often turns into 60+ minutes of Shorts and distractions.",
      "Searching Telegram for free notes brings watermarked PDFs without proper marking keys.",
      "Repeatedly making the same MCQ mistakes because there is no simple revision locker.",
    ],
    solutionTitle: "How PrepLens Makes Prep Simple",
    solutions: [
      "Clean chapters, notes, formulas, and a built-in Focus Timer in one calm study tab.",
      "Past-year questions (Smart PYQs) with clear step-by-step marking keys and trap alerts.",
      "Wrong answers auto-save to your Mistake Locker, plus ₹2,100 monthly topper prizes.",
    ],
    ctaLabel: "Open Free Student Hub",
    ctaTo: "/learn/syllabus",
  },
  dev: {
    label: "For Developers (Students, Freshers & Engineers)",
    problemTitle: "Why Resumes Alone Don't Stand Out",
    problems: [
      "Listing frameworks on a resume doesn't prove you can structure clean, secure code.",
      "Watching random coding tutorials without real project reviews leaves gaps unnoticed.",
      "Generic certificates with zero verification carry little weight with hiring teams.",
    ],
    solutionTitle: "How PrepLens Proves Your Skills",
    solutions: [
      "Instant GitHub code & security audit over OAuth — zero source code stored on our servers.",
      "12 structured Career Tracks (Full Stack, AI, Cloud, DSA) built around real projects.",
      "Human engineers review your capstone in 48 hours and issue a public /verify/:id badge.",
    ],
    ctaLabel: "Browse 12 Career Tracks",
    ctaTo: "/courses",
  },
};

const CORE_PROMISES = [
  {
    step: "01",
    title: "Built for Calm Focus",
    text: "Zero ads, zero shorts feeds, and zero clickbait popups inside your study or coding workspace.",
    icon: Target,
    accent: "bg-[#EAF1F6] text-[#16325C]",
  },
  {
    step: "02",
    title: "Privacy Comes First",
    text: "Developer repositories are scanned in-memory only. We never store private code or train AI on it.",
    icon: ShieldCheck,
    accent: "bg-emerald-50 text-emerald-700",
  },
  {
    step: "03",
    title: "Two Separate Worlds",
    text: "School students never see developer tools inside Learn, and engineers get a dedicated pro workspace.",
    icon: Compass,
    accent: "bg-amber-50 text-amber-700",
  },
  {
    step: "04",
    title: "Honest & Verifiable",
    text: "Transparent INR pricing, real monthly leaderboard XP, and human-checked /verify/:id certificates.",
    icon: HeartHandshake,
    accent: "bg-brand-coral/10 text-brand-coral",
  },
];

export function AboutPage() {
  const [audience, setAudience] = useState<StoryAudience>("student");
  const activeStory = AUDIENCE_STORIES[audience];

  useEffect(() => {
    document.title = "About Us | PrepLens";
  }, []);

  return (
    <PublicLayout>
      {/* 1. Balanced 2-Column Editorial Hero (Zero Empty Half-Screen Space) */}
      <section className="bg-[radial-gradient(ellipse_at_top_right,_#E1EEF7_0%,_#FBF9F5_55%,_#FFFFFF_100%)] border-b border-[#E6E3DC] py-6 sm:py-10 md:py-14">
        <div className="w-full px-3 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center">
            {/* Left 6 Cols: Simple Human Story */}
            <div className="lg:col-span-6 min-w-0 space-y-4 sm:space-y-5">
              <span className="inline-flex items-center gap-2 rounded-full bg-white border border-[#D4DFE9] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#16325C]">
                <Sparkles className="w-3.5 h-3.5 text-brand-coral" />
                About PrepLens
              </span>

              <h1 className="fluid-h1 lg:text-5xl font-serif text-brand-navy leading-[1.24] tracking-[-0.01em]">
                Built for Deep Focus,{" "}
                <span className="text-brand-coral">Not Endless Feeds.</span>
              </h1>

              <p className="text-base sm:text-[17px] text-slate-600 leading-[1.72] max-w-xl">
                PrepLens is an Indian learning platform designed around one simple idea: students crack exams faster without YouTube distractions, and developers grow faster when real code gets real feedback.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Link to="/learn/syllabus">
                  <Button className="w-full sm:w-auto h-11 px-6 rounded-full bg-[#16325C] hover:bg-[#0F2445] text-white text-xs font-bold uppercase tracking-wider cursor-pointer">
                    <GraduationCap className="w-4 h-4 mr-2" />
                    For Students (9–12, NEET, JEE)
                  </Button>
                </Link>
                <Link to="/?wing=dev">
                  <Button
                    variant="outline"
                    className="w-full sm:w-auto h-11 px-6 rounded-full bg-white border-[#C9DAE6] text-[#16325C] hover:bg-[#EAF1F6] text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    <Code2 className="w-4 h-4 mr-2 text-brand-coral" />
                    For Developers
                  </Button>
                </Link>
              </div>
            </div>

            {/* Right 6 Cols: PrepLens At-a-Glance Visual Card */}
            <div className="lg:col-span-6 min-w-0">
              <div className="rounded-2xl sm:rounded-3xl bg-[#16325C] text-white p-4 sm:p-6 lg:p-8 shadow-[0_24px_56px_rgba(22,50,92,0.18)] border border-[#264A80] space-y-4 sm:space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b border-white/15 pb-3.5 sm:pb-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#8DB4C9]">
                      PrepLens at a Glance
                    </span>
                    <h2 className="font-serif fluid-h2 sm:text-2xl text-white leading-snug mt-0.5">
                      Two Clean Portals Under One Roof
                    </h2>
                  </div>
                  <span className="rounded-full bg-emerald-400/15 border border-emerald-300/30 px-3 py-1 text-[11px] font-bold text-emerald-300 shrink-0">
                    Made in India
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
                  <div className="rounded-2xl bg-[#0F2344] border border-white/10 p-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl sm:text-3xl font-black text-white">7</span>
                      <BookOpen className="w-4 h-4 text-[#8DB4C9]" />
                    </div>
                    <p className="text-xs font-bold text-white">Student Exam Tracks</p>
                    <p className="text-[11px] text-[#A5C5DA] leading-snug">
                      Class 9, 10, 11, 12, NEET UG, JEE Mains &amp; Adv
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#0F2344] border border-white/10 p-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl sm:text-3xl font-black text-brand-coral">12</span>
                      <Code2 className="w-4 h-4 text-brand-coral" />
                    </div>
                    <p className="text-xs font-bold text-white">Developer Career Tracks</p>
                    <p className="text-[11px] text-[#A5C5DA] leading-snug">
                      Full Stack, AI Agents, DSA, Go, Cloud &amp; QA
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#0F2344] border border-white/10 p-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl sm:text-3xl font-black text-amber-300">₹2,100</span>
                      <Trophy className="w-4 h-4 text-amber-300" />
                    </div>
                    <p className="text-xs font-bold text-white">Monthly Scholar Prize</p>
                    <p className="text-[11px] text-[#A5C5DA] leading-snug">
                      Rewards consistent daily PYQ &amp; test streaks
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#0F2344] border border-white/10 p-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl sm:text-3xl font-black text-emerald-400">48h</span>
                      <Award className="w-4 h-4 text-emerald-400" />
                    </div>
                    <p className="text-xs font-bold text-white">Human Code Review</p>
                    <p className="text-[11px] text-[#A5C5DA] leading-snug">
                      Every Dev Capstone gets real review &amp; /verify/:id
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive "Who Are You?" Visual Story (Simple Before vs. After) */}
      <section className="py-10 md:py-14 bg-white border-b border-[#E6E3DC]">
        <div className="w-full px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-7">
            <div className="space-y-2 max-w-2xl">
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand-coral">
                Understand PrepLens in 10 Seconds
              </span>
              <h2 className="font-serif text-2xl sm:text-4xl text-brand-navy leading-[1.26]">
                How PrepLens Helps You Specifically
              </h2>
            </div>

            {/* Interactive Switcher */}
            <div
              className="inline-flex flex-wrap gap-1.5 rounded-full bg-[#F4F7FA] border border-[#DCE5EC] p-1.5 self-start md:self-auto"
              role="tablist"
              aria-label="Choose your story"
            >
              <button
                type="button"
                role="tab"
                aria-selected={audience === "student"}
                onClick={() => setAudience("student")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all cursor-pointer",
                  audience === "student"
                    ? "bg-[#16325C] text-white shadow-xs"
                    : "text-slate-600 hover:text-[#16325C]"
                )}
              >
                <GraduationCap className="w-4 h-4" />
                I&apos;m a Student / Parent
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={audience === "dev"}
                onClick={() => setAudience("dev")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all cursor-pointer",
                  audience === "dev"
                    ? "bg-brand-coral text-white shadow-xs"
                    : "text-slate-600 hover:text-brand-navy"
                )}
              >
                <Code2 className="w-4 h-4" />
                I&apos;m a Developer
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 items-stretch">
            {/* Problem Side */}
            <div className="rounded-3xl bg-[#FDFBF7] border border-[#E6E0D4] p-6 sm:p-8 space-y-5">
              <span className="inline-block rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-[11px] font-bold text-rose-700">
                The Everyday Problem
              </span>
              <h3 className="font-serif text-2xl text-brand-navy leading-[1.3]">
                {activeStory.problemTitle}
              </h3>
              <ul className="space-y-4">
                {activeStory.problems.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm text-slate-600 leading-[1.68]">
                    <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Solution Side */}
            <div className="rounded-3xl bg-[#F4F7FA] border border-[#CFE0EC] p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-5">
                <span className="inline-block rounded-full bg-[#16325C] px-3 py-1 text-[11px] font-bold text-white">
                  The PrepLens Way
                </span>
                <h3 className="font-serif text-2xl text-brand-navy leading-[1.3]">
                  {activeStory.solutionTitle}
                </h3>
                <ul className="space-y-4">
                  {activeStory.solutions.map((point) => (
                    <li key={point} className="flex items-start gap-3 text-sm text-[#16325C] font-medium leading-[1.68]">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <Link to={activeStory.ctaTo}>
                  <Button
                    className={cn(
                      "h-11 px-6 rounded-full text-white text-xs font-bold uppercase tracking-wider cursor-pointer",
                      audience === "student"
                        ? "bg-[#16325C] hover:bg-[#0F2445]"
                        : "bg-brand-coral hover:bg-[#e55d4b]"
                    )}
                  >
                    {activeStory.ctaLabel} <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Simple 4-Step Promises (Clean, Scannable, Zero Clutter) */}
      <section className="py-10 md:py-14 bg-[#FBF9F5] border-b border-[#E6E3DC]">
        <div className="w-full px-4 sm:px-6">
          <div className="max-w-2xl mb-8 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#4A7B9D]">
              Our Core Values
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl text-brand-navy leading-[1.26]">
              Four Promises We Never Break
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CORE_PROMISES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white rounded-3xl border border-[#DCE5EC] p-6 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.accent}`}>
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-400">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl text-brand-navy leading-[1.3]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-[1.68]">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Human Founder Note + Official Desk */}
      <section className="py-10 md:py-12 bg-white">
        <div className="w-full px-4 sm:px-6">
          <div className="rounded-3xl bg-[#16325C] text-white p-7 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8DB4C9]">
                Founder &amp; Creator · Rupesh Vishwakarma
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl text-white leading-[1.28]">
                Have a Question, Suggestion, or School Partnership Idea?
              </h2>
              <p className="text-sm text-[#B8D2E3] leading-[1.7]">
                We personally read every message sent to{" "}
                <a
                  href="mailto:preplens.in@gmail.com"
                  className="font-bold text-white underline underline-offset-4 hover:text-brand-coral"
                >
                  preplens.in@gmail.com
                </a>
                . Explore verified outcomes or reach our support team anytime.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <a href="mailto:preplens.in@gmail.com">
                <Button className="h-11 px-6 rounded-full bg-brand-coral hover:bg-[#e55d4b] text-white text-xs font-bold uppercase tracking-wider cursor-pointer">
                  <Mail className="w-4 h-4 mr-2" /> preplens.in@gmail.com
                </Button>
              </a>
              <Link to="/results">
                <Button
                  variant="outline"
                  className="h-11 px-6 rounded-full border-white/25 bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Results &amp; Testimonials
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
