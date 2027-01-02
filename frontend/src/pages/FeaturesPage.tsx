import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  BookmarkCheck,
  Code2,
  FileCheck2,
  FileText,
  Flame,
  GitBranch,
  HelpCircle,
  MessageSquareCode,
  Target,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicLayout } from "@/layouts/PublicLayout";
import { cn } from "@/lib/utils";

type FeatureWing = "all" | "learn" | "developer";

interface FeatureItem {
  wing: "learn" | "developer";
  label: string;
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
  icon: typeof BookOpen;
}

const LEARN_FEATURES: FeatureItem[] = [
  {
    wing: "learn",
    label: "Past Papers",
    title: "Board & Exam Past Papers",
    description:
      "Practice real CBSE, JEE, and NEET papers with step-by-step solutions and clean PDFs.",
    href: "/learn/pyq",
    ctaLabel: "Open Past Papers",
    icon: FileText,
  },
  {
    wing: "learn",
    label: "Notes",
    title: "Chapter Notes & Formulas",
    description:
      "Read clean NCERT notes, watch lectures, and revise chapter formula sheets in one tab.",
    href: "/learn/syllabus",
    ctaLabel: "Open Syllabus",
    icon: BookOpen,
  },
  {
    wing: "learn",
    label: "Doubts",
    title: "24×7 Doubt Helper",
    description:
      "Ask any question inside a chapter and get simple step-by-step explanations.",
    href: "/learn/syllabus",
    ctaLabel: "Ask in Study Hub",
    icon: HelpCircle,
  },
  {
    wing: "learn",
    label: "Tests",
    title: "Timed Mock Tests",
    description:
      "Take full-subject or chapter-wise tests and see which topics need more practice.",
    href: "/learn/tests",
    ctaLabel: "Take a Test",
    icon: Target,
  },
  {
    wing: "learn",
    label: "Revision",
    title: "Mistake Locker",
    description:
      "Wrong answers are saved automatically so you can revise them before exam day.",
    href: "/learn/locker",
    ctaLabel: "Open Locker",
    icon: BookmarkCheck,
  },
  {
    wing: "learn",
    label: "Schedule & Prizes",
    title: "Study Plan & Leaderboard",
    description:
      "Follow a flexible daily plan and win up to ₹2,100 in monthly student prizes.",
    href: "/learn/plan",
    ctaLabel: "Open Study Plan",
    icon: Flame,
  },
];

const DEVELOPER_FEATURES: FeatureItem[] = [
  {
    wing: "developer",
    label: "Code Review",
    title: "GitHub Code Audit",
    description:
      "Scan your GitHub repos for bugs, structure, and security issues without storing code.",
    href: "/repositories",
    ctaLabel: "Audit a Repo",
    icon: GitBranch,
  },
  {
    wing: "developer",
    label: "Resume",
    title: "Resume & Job Matcher",
    description:
      "Check your ATS score and match your resume skills against real job descriptions.",
    href: "/resume",
    ctaLabel: "Check Resume",
    icon: FileCheck2,
  },
  {
    wing: "developer",
    label: "Roadmap",
    title: "Skill Gap Checker",
    description:
      "See which skills are missing for your target role and what projects to build next.",
    href: "/skill-gap",
    ctaLabel: "Check Skill Gaps",
    icon: TrendingUp,
  },
  {
    wing: "developer",
    label: "Interview",
    title: "Mock Tech Interviews",
    description:
      "Practice coding, system design, and behavioral questions with instant feedback.",
    href: "/interview",
    ctaLabel: "Start Practice",
    icon: MessageSquareCode,
  },
  {
    wing: "developer",
    label: "Courses",
    title: "12 Career Courses",
    description:
      "Learn Java, MERN, Next.js, AI Agents, Go, and Cloud in a clean distraction-free player.",
    href: "/courses",
    ctaLabel: "Browse Courses",
    icon: Code2,
  },
  {
    wing: "developer",
    label: "Certificate",
    title: "Verified Project Certificates",
    description:
      "Submit your final GitHub project for 48-hour engineer review and earn a public badge.",
    href: "/courses",
    ctaLabel: "View Certificates",
    icon: Award,
  },
];

function FeatureCard({ feature }: { feature: FeatureItem }) {
  const Icon = feature.icon;
  const isLearn = feature.wing === "learn";

  return (
    <div className="flex flex-col justify-between bg-white border border-slate-200/90 rounded-2xl p-6 hover:border-[#8DB4C9] hover:shadow-sm transition-all">
      <div>
        <div className="flex items-center gap-2.5 mb-3">
          <Icon
            className={cn(
              "w-5 h-5 shrink-0",
              isLearn ? "text-[#16325C]" : "text-brand-coral"
            )}
            strokeWidth={1.75}
          />
          <span
            className={cn(
              "text-xs font-semibold uppercase tracking-wider",
              isLearn ? "text-[#4A7B9D]" : "text-brand-coral"
            )}
          >
            {feature.label}
          </span>
        </div>

        <h3 className="text-lg font-serif text-[#16325C] mb-2 leading-snug">
          {feature.title}
        </h3>
        <p className="text-slate-600 text-sm leading-relaxed mb-5">
          {feature.description}
        </p>
      </div>

      <Link
        to={feature.href}
        className={cn(
          "inline-flex items-center justify-between w-full rounded-xl px-4 py-2.5 text-xs font-semibold border transition-colors",
          isLearn
            ? "bg-[#F4F8FB] border-slate-200 text-[#16325C] hover:bg-[#16325C] hover:text-white hover:border-[#16325C]"
            : "bg-[#FFF5F3] border-brand-coral/25 text-brand-coral hover:bg-brand-coral hover:text-white hover:border-brand-coral"
        )}
      >
        <span>{feature.ctaLabel}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}

export function FeaturesPage() {
  const [activeWing, setActiveWing] = useState<FeatureWing>("all");

  const showLearn = activeWing === "all" || activeWing === "learn";
  const showDeveloper = activeWing === "all" || activeWing === "developer";

  return (
    <PublicLayout>
      {/* 1. Clean Hero */}
      <section className="bg-gradient-to-b from-[#F5F8FB] to-white border-b border-slate-200/70 py-10 sm:py-14">
        <div className="w-full px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-coral">
                Platform Tools
              </p>
              <h1 className="text-[1.75rem] sm:text-4xl lg:text-5xl font-serif text-[#16325C] leading-[1.2]">
                Everything Inside PrepLens
              </h1>
              <p className="text-[15px] sm:text-base text-slate-600 leading-relaxed">
                Two clean workspaces — one for Class 9–12, JEE &amp; NEET students, and one for software developers. Click any tool below to open it directly.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 shrink-0 w-full lg:w-auto">
              <Link to="/learn/syllabus">
                <Button className="w-full sm:w-auto h-11 px-6 rounded-full bg-[#16325C] hover:bg-[#0F2445] text-white text-xs font-semibold cursor-pointer">
                  Open Student Hub <ArrowRight className="ml-1.5 w-4 h-4" />
                </Button>
              </Link>
              <Link to="/how-it-works">
                <Button
                  variant="outline"
                  className="w-full sm:w-auto h-11 px-6 rounded-full border-slate-300 bg-white text-[#16325C] hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                >
                  Step-by-Step Guide →
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Filter Bar + Simplified Feature Cards */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="w-full px-4 sm:px-6 lg:px-10 space-y-12">
          {/* Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all" as const, label: "All Tools (12)" },
                { id: "learn" as const, label: "For Students (6)" },
                { id: "developer" as const, label: "For Developers (6)" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveWing(tab.id)}
                  className={cn(
                    "px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer",
                    activeWing === tab.id
                      ? "bg-[#16325C] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-[#16325C]"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-5 text-xs font-semibold">
              <Link to="/pricing" className="text-[#16325C] hover:text-brand-coral">
                See Pricing →
              </Link>
              <Link to="/faq" className="text-slate-600 hover:text-[#16325C]">
                Common Questions →
              </Link>
            </div>
          </div>

          {showLearn && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-2xl font-serif text-[#16325C]">
                    For Students (Class 9–12, JEE &amp; NEET)
                  </h2>
                  <p className="text-sm text-slate-500">
                    Study notes, past papers, tests, and revision tools in one place.
                  </p>
                </div>
                <Link
                  to="/learn/syllabus"
                  className="text-xs font-semibold text-brand-coral hover:text-[#16325C]"
                >
                  Open Student Hub →
                </Link>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {LEARN_FEATURES.map((feature) => (
                  <FeatureCard key={feature.title} feature={feature} />
                ))}
              </div>
            </div>
          )}

          {showDeveloper && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-2xl font-serif text-[#16325C]">
                    For Software Developers
                  </h2>
                  <p className="text-sm text-slate-500">
                    Code audits, resume matching, interview practice, and job courses.
                  </p>
                </div>
                <Link
                  to="/courses"
                  className="text-xs font-semibold text-brand-coral hover:text-[#16325C]"
                >
                  Browse 12 Courses →
                </Link>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {DEVELOPER_FEATURES.map((feature) => (
                  <FeatureCard key={feature.title} feature={feature} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. Bottom CTA */}
      <section className="py-12 bg-[#16325C] text-white">
        <div className="w-full px-4 sm:px-6 lg:px-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-serif text-white">
              Ready to Get Started?
            </h2>
            <p className="text-sm text-[#B8D2E3]">
              Start free — no credit card needed to explore.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/learn/syllabus">
              <Button className="h-11 px-6 rounded-full bg-white text-[#16325C] hover:bg-slate-100 text-xs font-semibold cursor-pointer">
                Start as Student
              </Button>
            </Link>
            <Link to="/register">
              <Button className="h-11 px-6 rounded-full bg-brand-coral hover:bg-[#e55d4b] text-white text-xs font-semibold cursor-pointer">
                Start as Developer
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
