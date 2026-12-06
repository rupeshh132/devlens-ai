import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  BookmarkCheck,
  BrainCircuit,
  Check,
  Code2,
  FileCheck2,
  FileText,
  Flame,
  GitBranch,
  GraduationCap,
  Layers,
  MessageSquareCode,
  ShieldCheck,
  Target,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicLayout } from "@/layouts/PublicLayout";
import { cn } from "@/lib/utils";

type FeatureWing = "all" | "learn" | "developer";

interface FeatureItem {
  wing: "learn" | "developer";
  tag: string;
  metric: string;
  title: string;
  description: string;
  highlights: string[];
  href: string;
  ctaLabel: string;
  icon: typeof BookOpen;
}

const LEARN_FEATURES: FeatureItem[] = [
  {
    wing: "learn",
    tag: "Class 9–12 · JEE · NEET",
    metric: "CBT + Clean PDF",
    title: "Smart PYQs & Marking Schemes",
    description:
      "Actual CBSE, JEE Mains, JEE Advanced (SCQ/MSQ), and NEET UG papers with step-marking splits, examiner tips, and distraction-free PDFs.",
    highlights: [
      "Half-mark CBSE step evaluation breakdown",
      "Toggle Practice Mode & Official PDF anytime",
    ],
    href: "/learn/pyq",
    ctaLabel: "Open Smart PYQs",
    icon: FileText,
  },
  {
    wing: "learn",
    tag: "Topic Study Studio",
    metric: "80/20 Priority",
    title: "Syllabus Notes & NCERT Traps",
    description:
      "Structured Master Notes PDFs, lecture player, line-by-line NCERT trap callouts, and an 80/20 high-weightage Final Sprint filter.",
    highlights: [
      "Class 9–12 + NMC 79-Ch NEET & JEE syllabus",
      "Built-in Formula Cheat Sheets per chapter",
    ],
    href: "/learn/syllabus",
    ctaLabel: "Open Syllabus Hub",
    icon: BookOpen,
  },
  {
    wing: "learn",
    tag: "24×7 AI Tutor",
    metric: "100 / day Pro",
    title: "Chapter AI Doubt Solver",
    description:
      "Ask derivation, mechanism, or numerical doubts inside any active topic for instant step-by-step explanations and practice MCQs.",
    highlights: [
      "5 free doubts daily; 100 daily on Student Pass",
      "Context-locked to your current chapter & board",
    ],
    href: "/learn/syllabus",
    ctaLabel: "Try Inside Study Hub",
    icon: BrainCircuit,
  },
  {
    wing: "learn",
    tag: "Diagnostics",
    metric: "Topic Heatmap",
    title: "Timed Mocks & Weakness Heatmap",
    description:
      "Take full-length subject mocks or build custom multi-chapter mini-tests, then inspect exact mark leaks chapter by chapter.",
    highlights: [
      "Full + custom chapter difficulty filters",
      "Instant answer keys & accuracy heatmaps",
    ],
    href: "/learn/tests",
    ctaLabel: "Explore Mock Tests",
    icon: Target,
  },
  {
    wing: "learn",
    tag: "Retention Queue",
    metric: "Auto-Sync",
    title: "Personal Mistake Locker",
    description:
      "Every wrong answer and bookmarked PYQ routes straight into daily redemption drills so weak concepts convert into exam marks.",
    highlights: [
      "1-click PYQ & question bookmarking",
      "Unlimited recovery drills on Student Pass",
    ],
    href: "/learn/locker",
    ctaLabel: "Open My Locker",
    icon: BookmarkCheck,
  },
  {
    wing: "learn",
    tag: "Roadmap & Prizes",
    metric: "₹2,100 1st Prize",
    title: "Self-Healing Plan & Leaderboard",
    description:
      "Exam-date study calendar that reschedules missed days automatically while daily XP streaks compete for monthly cash prizes & trophies.",
    highlights: [
      "1-click reschedule when days are missed",
      "Monthly prizes: ₹2,100 / ₹1,100 / ₹500",
    ],
    href: "/learn/plan",
    ctaLabel: "View Study Plan",
    icon: Flame,
  },
];

const DEVELOPER_FEATURES: FeatureItem[] = [
  {
    wing: "developer",
    tag: "GitHub OAuth",
    metric: "In-Memory",
    title: "GitHub Architecture & Code Audits",
    description:
      "Connect GitHub to inspect repo modularity, code smells, tech depth, and security risks transiently in-memory without retaining code.",
    highlights: [
      "Multi-file architecture & security diagnostics",
      "Zero source-code retention or model training",
    ],
    href: "/repositories",
    ctaLabel: "Analyze Repositories",
    icon: GitBranch,
  },
  {
    wing: "developer",
    tag: "ATS + Evidence",
    metric: "JD Tailoring",
    title: "AI Resume ATS & JD Matcher",
    description:
      "Benchmark resumes against target job descriptions while verifying your claimed skills directly against shipped GitHub repositories.",
    highlights: [
      "Contextual ATS score + bullet rewrites",
      "Tailor summaries to any pasted JD",
    ],
    href: "/resume",
    ctaLabel: "Scan Your Resume",
    icon: FileCheck2,
  },
  {
    wing: "developer",
    tag: "Role Readiness",
    metric: "Gap Radar",
    title: "Skill Gap & Learning Roadmaps",
    description:
      "Spot missing production competencies against Backend, Full Stack, AI, or DevOps roles and get a clear project-first roadmap.",
    highlights: [
      "Verified strengths vs missing skill breakdown",
      "Milestone projects mapped to high-ROI gaps",
    ],
    href: "/skill-gap",
    ctaLabel: "Check Skill Gaps",
    icon: TrendingUp,
  },
  {
    wing: "developer",
    tag: "Live Simulation",
    metric: "Adaptive AI",
    title: "AI Technical Mock Interviews",
    description:
      "Run realistic technical and behavioral rounds with live follow-ups tailored to your stack and detailed clarity feedback.",
    highlights: [
      "Dynamic follow-ups on your exact answers",
      "Covers HLD/LLD, frameworks & behavioral rounds",
    ],
    href: "/interview",
    ctaLabel: "Start Mock Interview",
    icon: MessageSquareCode,
  },
  {
    wing: "developer",
    tag: "Academy LMS",
    metric: "12 Career Tracks",
    title: "Specialized Developer Tracks",
    description:
      "Production cohorts in Java 21 Spring Boot, MERN, Next.js SaaS, React Native, AI/RAG, Agentic AI (LangGraph & MCP), Go gRPC, DevOps & QA.",
    highlights: [
      "Distraction-free Focus Mode video workspace",
      "Cohort leaderboard & module progress sync",
    ],
    href: "/courses",
    ctaLabel: "Browse 12 Dev Tracks",
    icon: Code2,
  },
  {
    wing: "developer",
    tag: "Verified Outcomes",
    metric: "48h Review",
    title: "Virtual Internship Certificates",
    description:
      "Push your capstone GitHub project on any ₹999 track for human admin review within 48 hours and earn a public `/verify/:id` credential.",
    highlights: [
      "Unlimited resubmissions with admin feedback",
      "Instant public link for LinkedIn & recruiters",
    ],
    href: "/courses",
    ctaLabel: "Explore Internship Track",
    icon: Award,
  },
];

function FeatureCard({ feature }: { feature: FeatureItem }) {
  const Icon = feature.icon;
  const isLearn = feature.wing === "learn";

  return (
    <div className="group flex flex-col justify-between bg-white border border-[#DCE5EC] rounded-2xl p-5 shadow-[0_4px_16px_rgba(22,50,92,0.03)] hover:shadow-[0_14px_28px_rgba(22,50,92,0.08)] hover:border-[#8DB4C9] transition-all duration-200">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                "w-9 h-9 rounded-xl flex items-center justify-center border shrink-0",
                isLearn
                  ? "bg-[#EAF1F6] border-[#C9DAE6] text-[#16325C]"
                  : "bg-brand-coral/10 border-brand-coral/20 text-brand-coral"
              )}
            >
              <Icon className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
              {feature.tag}
            </span>
          </div>
          <span
            className={cn(
              "text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 border",
              isLearn
                ? "bg-[#F4F7FA] text-[#16325C] border-[#DCE5EC]"
                : "bg-brand-coral/10 text-brand-coral border-brand-coral/20"
            )}
          >
            {feature.metric}
          </span>
        </div>

        <h3 className="text-lg font-serif text-brand-navy mb-1.5 tracking-tight leading-snug">
          {feature.title}
        </h3>
        <p className="text-slate-600 text-[13px] leading-relaxed mb-3.5">
          {feature.description}
        </p>

        <ul className="space-y-1.5 border-t border-slate-100 pt-3 mb-4">
          {feature.highlights.map((point) => (
            <li
              key={point}
              className="flex items-start gap-2 text-xs text-slate-700 leading-snug"
            >
              <Check
                className={cn(
                  "w-3.5 h-3.5 shrink-0 mt-0.5",
                  isLearn ? "text-[#4A7B9D]" : "text-brand-coral"
                )}
              />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>

      <Link
        to={feature.href}
        className={cn(
          "inline-flex items-center justify-between w-full rounded-xl px-3.5 py-2 text-xs font-bold border transition-colors",
          isLearn
            ? "bg-[#F4F7FA] border-[#DCE5EC] text-[#16325C] hover:bg-[#16325C] hover:text-white"
            : "bg-brand-cream border-[#E2E0DB] text-brand-navy hover:bg-brand-coral hover:text-white hover:border-brand-coral"
        )}
      >
        <span>{feature.ctaLabel}</span>
        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}

export function FeaturesPage() {
  const [activeWing, setActiveWing] = useState<FeatureWing>("all");

  return (
    <PublicLayout>
      <div className="bg-brand-cream text-foreground selection:bg-brand-coral/30">
        <div className="container mx-auto px-4 max-w-screen-xl pt-6 pb-14 md:pt-8 md:pb-16">
          {/* Compact 2-Column Editorial Hero */}
          <div className="grid lg:grid-cols-12 gap-5 items-stretch mb-6">
            <div className="lg:col-span-7 bg-white rounded-3xl border border-[#DCE5EC] p-6 sm:p-7 shadow-2xs flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE5EC] bg-[#F4F7FA] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#16325C] mb-3.5">
                  <Layers className="w-3.5 h-3.5 text-brand-coral" />
                  Two Wings · One Unified Ecosystem
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-serif tracking-tight text-brand-navy leading-[1.1] mb-3">
                  Every Tool Built Inside <span className="text-brand-coral">PrepLens</span>
                </h1>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                  Designed cleanly for two journeys: <strong>PrepLens Learn</strong> for Class 9–12, NEET UG, and JEE aspirants, and the <strong>Developer Suite</strong> for engineers building production projects and cracking interviews.
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#16325C]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F7FA] border border-[#DCE5EC] px-3 py-1">
                  <GraduationCap className="w-3.5 h-3.5 text-[#4A7B9D]" /> 7 Student Tracks
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-cream border border-[#E2E0DB] px-3 py-1">
                  <Code2 className="w-3.5 h-3.5 text-brand-coral" /> 12 Engineering Tracks
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 px-3 py-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Verified Certificates
                </span>
              </div>
            </div>

            {/* Right: Interactive Dual-Wing Overview Card (Eliminates Empty Hero Margin) */}
            <div className="lg:col-span-5 grid sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
              <div className="bg-[#16325C] text-white rounded-2xl p-5 border border-[#24477D] flex flex-col justify-between">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#8DB4C9]">
                      Wing 01 · Academic Hub
                    </span>
                    <h2 className="text-lg font-serif text-white mt-0.5">
                      PrepLens Learn (Class 9–12, JEE &amp; NEET)
                    </h2>
                  </div>
                  <Link
                    to="/learn/pyq"
                    className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-[11px] font-bold text-white transition-colors"
                  >
                    Smart PYQs <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <p className="text-xs text-white/75 mt-2 leading-relaxed">
                  Step-marking PYQ Vault, NCERT Line-Traps, 80/20 Crash Mode, Mistake Locker, Mock Heatmaps &amp; ₹999–₹1,499 annual passes.
                </p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#DCE5EC] flex flex-col justify-between">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-brand-coral">
                      Wing 02 · Engineering Suite
                    </span>
                    <h2 className="text-lg font-serif text-brand-navy mt-0.5">
                      GitHub Analyzer &amp; 12 Career Tracks
                    </h2>
                  </div>
                  <Link
                    to="/courses"
                    className="shrink-0 inline-flex items-center gap-1 rounded-full bg-brand-coral/10 hover:bg-brand-coral hover:text-white text-brand-coral px-3 py-1 text-[11px] font-bold transition-colors"
                  >
                    12 Tracks <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  In-memory GitHub code audits, ATS JD tailoring, AI technical interviews &amp; ₹999 capstone tracks with 48-hr human review.
                </p>
              </div>
            </div>
          </div>

          {/* Sticky / Compact Filter Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[#DCE5EC] rounded-2xl px-4 py-3 mb-6 shadow-2xs">
            <div
              className="inline-flex flex-wrap items-center gap-1.5"
              role="tablist"
              aria-label="Filter platform features by wing"
            >
              {[
                { id: "all" as const, label: "All Platform Tools (12)" },
                { id: "learn" as const, label: "PrepLens Learn (6)" },
                { id: "developer" as const, label: "Developer & Tracks (6)" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeWing === tab.id}
                  onClick={() => setActiveWing(tab.id)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
                    activeWing === tab.id
                      ? "bg-[#16325C] text-white shadow-2xs"
                      : "text-slate-600 hover:bg-[#F4F7FA] hover:text-[#16325C]"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs font-semibold text-slate-500">
              <Link to="/pricing" className="hover:text-[#16325C] transition-colors">
                Compare Plans →
              </Link>
              <Link to="/how-it-works" className="hover:text-[#16325C] transition-colors">
                See Workflows →
              </Link>
            </div>
          </div>

          {/* Grouped Sections (Zero Dead Air, Clear Visual Rhythm) */}
          <div className="space-y-8">
            {(activeWing === "all" || activeWing === "learn") && (
              <section aria-label="PrepLens Learn Features">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 px-1">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center justify-center rounded-lg bg-[#16325C] text-white text-[11px] font-black px-2 py-0.5">
                      01
                    </span>
                    <h2 className="text-xl sm:text-2xl font-serif text-brand-navy tracking-tight">
                      PrepLens Learn — Class 9–12, NEET UG &amp; JEE Suite
                    </h2>
                  </div>
                  <Link
                    to="/learn/syllabus"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#16325C] hover:text-[#4A7B9D]"
                  >
                    Enter Student Hub <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {LEARN_FEATURES.map((feature) => (
                    <FeatureCard key={feature.title} feature={feature} />
                  ))}
                </div>
              </section>
            )}

            {(activeWing === "all" || activeWing === "developer") && (
              <section aria-label="Developer Suite Features">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 px-1">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center justify-center rounded-lg bg-brand-coral text-white text-[11px] font-black px-2 py-0.5">
                      02
                    </span>
                    <h2 className="text-xl sm:text-2xl font-serif text-brand-navy tracking-tight">
                      Developer Analyzer, Mock Interviews &amp; 12 Career Tracks
                    </h2>
                  </div>
                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-coral hover:text-brand-navy"
                  >
                    Browse Career Tracks <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {DEVELOPER_FEATURES.map((feature) => (
                    <FeatureCard key={feature.title} feature={feature} />
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Compact Dual-Audience Bottom CTA */}
          <div className="mt-10 bg-[#16325C] text-white rounded-3xl p-6 sm:p-8 lg:px-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 border border-[#24477D]">
            <div className="max-w-2xl">
              <span className="inline-block text-[10px] font-bold uppercase tracking-widest text-[#8DB4C9] mb-1.5">
                Start In Seconds
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif tracking-tight mb-2 text-white">
                Ready to practice Smart PYQs or ship production code?
              </h2>
              <p className="text-sm text-white/75 leading-relaxed">
                Explore CBSE, JEE &amp; NEET Syllabus as a guest, or sign in with GitHub to inspect repositories and join any Developer Career Track.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <Link to="/learn/syllabus">
                <Button className="w-full sm:w-auto h-11 px-6 rounded-full font-bold bg-white text-[#16325C] hover:bg-[#EAF1F6] text-xs cursor-pointer">
                  Open Student Hub <ArrowRight className="ml-1.5 w-4 h-4" />
                </Button>
              </Link>
              <Link to="/courses">
                <Button className="w-full sm:w-auto h-11 px-6 rounded-full font-bold bg-brand-coral hover:bg-brand-coral/90 text-white text-xs cursor-pointer">
                  Explore 12 Dev Tracks
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
