import { useState } from "react";
import { Link } from "react-router-dom";
import { PublicLayout } from "@/layouts/PublicLayout";
import {
  ArrowRight,
  Award,
  BookOpen,
  BookmarkCheck,
  BrainCircuit,
  CheckCircle2,
  Code2,
  FileCheck2,
  FileText,
  Flame,
  GitBranch,
  GraduationCap,
  Map,
  MessageSquareCode,
  Sparkles,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type FlowWing = "learn" | "developer";

interface WorkflowStep {
  stepNumber: string;
  tag: string;
  title: string;
  description: string;
  routeLabel: string;
  routeHref: string;
  previewBadge: string;
  previewTitle: string;
  previewSummary: string;
  previewPoints: string[];
}

const LEARN_STEPS: WorkflowStep[] = [
  {
    stepNumber: "01",
    tag: "Guest Friendly",
    title: "Select Your Track & Target Exam Date",
    description:
      "Pick Class 9, Class 10, Class 11, Class 12, NEET UG, JEE Mains, or JEE Advanced right inside the Student Hub—no login needed to browse.",
    routeLabel: "Open Syllabus Hub",
    routeHref: "/learn/syllabus",
    previewBadge: "Track Switcher · Synced",
    previewTitle: "One Click Between 7 Academic Tracks",
    previewSummary:
      "Subjects, rationalized chapter lists, weightage tags, and PYQ banks update immediately when you switch tracks.",
    previewPoints: [
      "CBSE Class 9, 10, 11 & 12 Boards",
      "NEET UG (79 NMC Chapters) + JEE Mains & Advanced",
    ],
  },
  {
    stepNumber: "02",
    tag: "Study Studio",
    title: "Master Chapters with Notes, Traps & 80/20",
    description:
      "Open any topic for curated video lectures, Master Notes PDFs, Formula Cheat Sheets, NCERT Line-Trap Drills, and our 24×7 AI Doubt Solver.",
    routeLabel: "Browse Chapter Workspace",
    routeHref: "/learn/syllabus",
    previewBadge: "80/20 Smart Study Active",
    previewTitle: "Everything Per Chapter in One Workspace",
    previewSummary:
      "Filter high-yield Tier-1 concepts during final sprints and ask AI derivation or numerical doubts on the spot.",
    previewPoints: [
      "5 Free AI doubts/day · 100/day on Student Pass",
      "Built-in Formula Cheat Sheets & NCERT Line Traps",
    ],
  },
  {
    stepNumber: "03",
    tag: "Exam Archive",
    title: "Solve Smart PYQs with Step-Marking",
    description:
      "Practice CBSE, JEE, and NEET past papers in interactive Practice Mode or clean Official PDF view with examiner tips and marking schemes.",
    routeLabel: "Open Smart PYQs",
    routeHref: "/learn/pyq",
    previewBadge: "Practice Mode + Clean PDF",
    previewTitle: "Know Where Every Half-Mark Is Scored",
    previewSummary:
      "Inspect exact Board evaluation steps, common student pitfalls, or switch seamlessly to distraction-free clean PDFs.",
    previewPoints: [
      "Official step-marking split & examiner notes",
      "Interactive CBT & board answer reveal modes",
    ],
  },
  {
    stepNumber: "04",
    tag: "Diagnostics",
    title: "Pinpoint Mark Leaks via Mocks & Locker",
    description:
      "Take full mocks or custom chapter drills for your Topic-Wise Weakness Heatmap. Wrong answers route straight into your Mistake Locker.",
    routeLabel: "Go to Mock Tests",
    routeHref: "/learn/tests",
    previewBadge: "Auto Weakness Heatmap",
    previewTitle: "Turn Wrong Answers Into Guaranteed Marks",
    previewSummary:
      "Every incorrect MCQ or bookmarked PYQ queues inside Personal Locker for daily redemption drills.",
    previewPoints: [
      "Custom multi-chapter & difficulty test builder",
      "Mistake Locker daily recovery queue",
    ],
  },
  {
    stepNumber: "05",
    tag: "Consistency",
    title: "Sync Your Self-Healing Plan & Streaks",
    description:
      "Automatically rebalance missed study days around your remaining exam days while daily XP streaks compete for monthly topper cash prizes.",
    routeLabel: "View Study Plan",
    routeHref: "/learn/plan",
    previewBadge: "Streak + Leaderboard",
    previewTitle: "Stay On Track Till Exam Day",
    previewSummary:
      "Adaptive daily checklists prevent backlog overwhelm while rewarding consistent learners every month.",
    previewPoints: [
      "1-click reschedule around your exam countdown",
      "Monthly Cash Awards: ₹2,100 / ₹1,100 / ₹500",
    ],
  },
];

const DEVELOPER_STEPS: WorkflowStep[] = [
  {
    stepNumber: "01",
    tag: "OAuth Setup",
    title: "Connect GitHub or Sign In & Upload Resume",
    description:
      "Sign in via GitHub OAuth or email inside the Developer Suite and select your target role—such as Backend, Full Stack, AI, or DevOps.",
    routeLabel: "Developer Sign In",
    routeHref: "/login",
    previewBadge: "GitHub OAuth Ready",
    previewTitle: "Unified Developer Profile Setup",
    previewSummary:
      "Import active public repositories alongside your resume so every skill claim has real code evidence.",
    previewPoints: [
      "Fast GitHub repository discovery & sync",
      "Separate developer session & dashboard workspace",
    ],
  },
  {
    stepNumber: "02",
    tag: "Code Intelligence",
    title: "Run In-Memory Repo Audits & ATS Scanning",
    description:
      "PrepLens inspects repository modularity, architecture, and security risks in-memory without retaining code, while scoring resumes against JDs.",
    routeLabel: "Analyze Repositories",
    routeHref: "/repositories",
    previewBadge: "Zero Source Retention",
    previewTitle: "Evidence-Backed ATS + Architecture Score",
    previewSummary:
      "Get concrete resume rewrites paired with code-level architecture, bug, and security observations.",
    previewPoints: [
      "In-memory LLM + static inspection pipeline",
      "Job Description tailoring & keyword diagnostics",
    ],
  },
  {
    stepNumber: "03",
    tag: "Role Readiness",
    title: "Uncover Skill Gaps & Dynamic Roadmaps",
    description:
      "Compare your verified code footprint against target engineering benchmarks to pinpoint missing skills and generate a build-first roadmap.",
    routeLabel: "Open Skill Gap Engine",
    routeHref: "/skill-gap",
    previewBadge: "Gap Diagnostics",
    previewTitle: "Eliminate Random Tutorial Hopping",
    previewSummary:
      "Focus strictly on high-ROI backend, distributed systems, or AI gaps required for your next engineering role.",
    previewPoints: [
      "Verified strengths vs missing competency breakdown",
      "Milestone-driven learning & project roadmap",
    ],
  },
  {
    stepNumber: "04",
    tag: "12 Career Tracks",
    title: "Join Career Tracks & Practice Mock Interviews",
    description:
      "Learn across 12 structured tracks (₹999/track) in Focus Mode while practicing adaptive AI technical and behavioral interview rounds.",
    routeLabel: "Browse 12 Dev Tracks",
    routeHref: "/courses",
    previewBadge: "Focus Mode + AI Interviews",
    previewTitle: "Real Stacks + Adaptive Interview Simulation",
    previewSummary:
      "Build production systems in Java 21, MERN, Next.js 15, AI/RAG, LangGraph, or DevOps alongside live mock rounds.",
    previewPoints: [
      "12 specialized tracks across 4 engineering pillars",
      "Follow-up interview questions tuned to your answers",
    ],
  },
  {
    stepNumber: "05",
    tag: "Certification",
    title: "Ship Your Capstone Repo & Earn Verified Proof",
    description:
      "Push your final capstone repository for human admin code review within 48 hours and unlock a verifiable certificate on /verify/:id.",
    routeLabel: "Explore Certificates",
    routeHref: "/courses",
    previewBadge: "48h Human Admin Review",
    previewTitle: "Shareable Virtual Internship Credential",
    previewSummary:
      "Approved projects earn a unique public verification ID; rejected submissions get detailed feedback with unlimited retries.",
    previewPoints: [
      "Human senior review within 48 hours",
      "Public verification URL ready for LinkedIn",
    ],
  },
];

export function HowItWorksPage() {
  const [wing, setWing] = useState<FlowWing>("learn");
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  const activeSteps = wing === "learn" ? LEARN_STEPS : DEVELOPER_STEPS;
  const activeStep = activeSteps[selectedIdx] ?? activeSteps[0];

  const handleWingChange = (nextWing: FlowWing) => {
    setWing(nextWing);
    setSelectedIdx(0);
  };

  return (
    <PublicLayout>
      <div className="bg-brand-cream text-foreground">
        <div className="w-full px-4 sm:px-6 pt-6 pb-14 md:pt-8 md:pb-16">
          {/* Compact 2-Column Top Hero */}
          <div className="grid lg:grid-cols-12 gap-5 items-stretch mb-6">
            <div className="lg:col-span-7 bg-white rounded-3xl border border-[#DCE5EC] p-6 sm:p-7 shadow-2xs flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-[#DCE5EC] bg-[#F4F7FA] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#16325C] mb-3">
                  <Sparkles className="w-3.5 h-3.5 text-brand-coral" />
                  Step-by-Step Platform Workflow
                </span>
                <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-serif text-brand-navy tracking-tight leading-[1.1] mb-2.5">
                  How <span className="text-brand-coral">PrepLens</span> Works
                </h1>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                  Switch between the <strong>Student Study Flow</strong> (Class 9–12, JEE &amp; NEET) and the <strong>Developer Career Flow</strong> to inspect every stage.
                </p>
              </div>

              {/* Integrated Wing Switcher */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleWingChange("learn")}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all cursor-pointer",
                    wing === "learn"
                      ? "bg-[#16325C] text-white shadow-2xs"
                      : "bg-[#F4F7FA] text-slate-600 hover:text-[#16325C] border border-[#DCE5EC]"
                  )}
                >
                  <GraduationCap className="w-4 h-4" />
                  Student Journey (PrepLens Learn)
                </button>
                <button
                  type="button"
                  onClick={() => handleWingChange("developer")}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all cursor-pointer",
                    wing === "developer"
                      ? "bg-brand-coral text-white shadow-2xs"
                      : "bg-brand-cream text-slate-600 hover:text-brand-navy border border-[#E2E0DB]"
                  )}
                >
                  <Code2 className="w-4 h-4" />
                  Developer &amp; Internship Journey
                </button>
              </div>
            </div>

            {/* Right Hero Snapshot Card */}
            <div
              className={cn(
                "lg:col-span-5 rounded-3xl p-6 border flex flex-col justify-between",
                wing === "learn"
                  ? "bg-[#16325C] text-white border-[#24477D]"
                  : "bg-[#0F172A] text-white border-slate-800"
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={cn(
                      "text-[10px] font-bold uppercase tracking-widest",
                      wing === "learn" ? "text-[#8DB4C9]" : "text-brand-coral"
                    )}
                  >
                    {wing === "learn" ? "Academic & Competitive Loop" : "Developer & Internship Loop"}
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    5 Clear Stages
                  </span>
                </div>
                <h2 className="font-serif text-xl sm:text-2xl text-white leading-snug mb-2">
                  {wing === "learn"
                    ? "Track → Notes & 80/20 → Smart PYQs → Mocks → Streak Rewards"
                    : "GitHub OAuth → Repo Audit → Skill Gap → 12 Tracks → Verified Certificate"}
                </h2>
                <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                  {wing === "learn"
                    ? "Click any step below to inspect how Syllabus, PYQ marking schemes, Weakness Heatmaps, and Self-Healing schedules connect."
                    : "Click any step below to see how repository analysis feeds into AI interviews, capstone builds, and human-verified certificates."}
                </p>
              </div>

              <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-white/70 font-medium">
                  {wing === "learn"
                    ? "Guest browsing enabled on Syllabus & PYQs"
                    : "48h Human Admin Review on Capstone repos"}
                </span>
                <Link
                  to={wing === "learn" ? "/learn/pyq" : "/courses"}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors",
                    wing === "learn"
                      ? "bg-white text-[#16325C] hover:bg-[#EAF1F6]"
                      : "bg-brand-coral text-white hover:bg-brand-coral/90"
                  )}
                >
                  <span>{wing === "learn" ? "Try Smart PYQs" : "Browse 12 Tracks"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Main Compact Interactive Grid */}
          <div className="grid lg:grid-cols-12 gap-5 items-start">
            {/* Left: Interactive 5-Step List */}
            <div className="lg:col-span-7 space-y-3">
              {activeSteps.map((step, idx) => {
                const isSelected = idx === selectedIdx;
                return (
                  <div
                    key={`${wing}-${step.stepNumber}`}
                    onClick={() => setSelectedIdx(idx)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedIdx(idx);
                      }
                    }}
                    className={cn(
                      "rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer flex gap-4 items-start",
                      isSelected
                        ? wing === "learn"
                          ? "bg-white border-[#16325C] ring-2 ring-[#16325C]/10 shadow-sm"
                          : "bg-white border-brand-coral ring-2 ring-brand-coral/10 shadow-sm"
                        : "bg-white/90 border-[#DCE5EC] hover:border-[#8DB4C9] hover:bg-white"
                    )}
                  >
                    <div
                      className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 transition-colors",
                        isSelected
                          ? wing === "learn"
                            ? "bg-[#16325C] text-white"
                            : "bg-brand-coral text-white"
                          : "bg-[#F4F7FA] text-[#16325C] border border-[#DCE5EC]"
                      )}
                    >
                      {step.stepNumber}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <h3 className="font-serif text-lg sm:text-xl text-brand-navy tracking-tight leading-snug">
                          {step.title}
                        </h3>
                        <span
                          className={cn(
                            "text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border",
                            wing === "learn"
                              ? "bg-[#F4F7FA] text-[#4A7B9D] border-[#DCE5EC]"
                              : "bg-brand-coral/10 text-brand-coral border-brand-coral/20"
                          )}
                        >
                          {step.tag}
                        </span>
                      </div>

                      <p className="text-slate-600 leading-relaxed text-[13px] sm:text-sm mb-2.5">
                        {step.description}
                      </p>

                      <Link
                        to={step.routeHref}
                        onClick={(e) => e.stopPropagation()}
                        className={cn(
                          "inline-flex items-center gap-1 text-xs font-bold transition-colors",
                          wing === "learn"
                            ? "text-[#16325C] hover:text-[#4A7B9D]"
                            : "text-brand-coral hover:text-brand-navy"
                        )}
                      >
                        <span>{step.routeLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Live Selected-Step Workspace Preview */}
            <div className="lg:col-span-5 lg:sticky lg:top-20">
              {wing === "learn" ? (
                <div className="bg-white rounded-3xl border border-[#DCE5EC] shadow-lg overflow-hidden">
                  <div className="bg-[#16325C] text-white px-5 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <BookOpen className="w-5 h-5 text-[#8DB4C9]" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#8DB4C9]">
                          Step {activeStep.stepNumber} · PrepLens Learn
                        </p>
                        <h4 className="font-serif text-lg text-white">Live Study Loop Preview</h4>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 border border-amber-300/30 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                      <Flame className="w-3 h-3" /> Streak Active
                    </span>
                  </div>

                  <div className="p-5 space-y-3.5">
                    {/* Active Step Spotlight */}
                    <div className="rounded-2xl bg-[#F4F7FA] border border-[#DCE5EC] p-4">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#16325C] mb-1.5">
                        <span>{activeStep.previewTitle}</span>
                        <span className="rounded-full bg-white border border-[#DCE5EC] px-2.5 py-0.5 text-[10px] text-[#4A7B9D] shrink-0">
                          {activeStep.previewBadge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed mb-2.5">
                        {activeStep.previewSummary}
                      </p>
                      <div className="space-y-1.5">
                        {activeStep.previewPoints.map((pt) => (
                          <div key={pt} className="flex items-center gap-2 text-xs font-medium text-[#16325C]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{pt}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Core Workspace Modules Strip */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {[
                        { icon: FileText, label: "Smart PYQs", sub: "CBT + Official PDF" },
                        { icon: Target, label: "Weakness Heatmap", sub: "Post-Mock Analytics" },
                        { icon: BookmarkCheck, label: "Mistake Locker", sub: "Redemption Drills" },
                        { icon: BrainCircuit, label: "AI Doubt Solver", sub: "100/day on Pro" },
                      ].map((mod) => (
                        <div
                          key={mod.label}
                          className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 flex items-start gap-2.5"
                        >
                          <mod.icon className="w-4 h-4 text-[#16325C] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#16325C] truncate">{mod.label}</p>
                            <p className="text-[11px] text-slate-500 truncate">{mod.sub}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
                      <Link to={activeStep.routeHref} className="flex-1">
                        <Button className="w-full h-10 rounded-xl bg-[#16325C] hover:bg-[#0F2445] text-white font-bold text-xs cursor-pointer">
                          {activeStep.routeLabel} <ArrowRight className="ml-1.5 w-3.5 h-3.5" />
                        </Button>
                      </Link>
                      <Link to="/learn/register" className="flex-1">
                        <Button
                          variant="outline"
                          className="w-full h-10 rounded-xl border-[#DCE5EC] text-[#16325C] hover:bg-[#F4F7FA] font-bold text-xs cursor-pointer"
                        >
                          Free Student Account
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-3xl border border-[#DCE5EC] shadow-lg overflow-hidden">
                  <div className="bg-[#0F172A] text-white px-5 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <GitBranch className="w-5 h-5 text-brand-coral" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-brand-coral">
                          Step {activeStep.stepNumber} · Developer Suite
                        </p>
                        <h4 className="font-serif text-lg text-white">Live Analysis &amp; Capstone Loop</h4>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-400">OAuth + LLM</span>
                  </div>

                  <div className="p-5 space-y-3.5">
                    <div className="rounded-2xl bg-brand-cream border border-[#E2E0DB] p-4">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-brand-navy mb-1.5">
                        <span>{activeStep.previewTitle}</span>
                        <span className="rounded-full bg-white border border-[#E2E0DB] px-2.5 py-0.5 text-[10px] text-brand-coral shrink-0">
                          {activeStep.previewBadge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed mb-2.5">
                        {activeStep.previewSummary}
                      </p>
                      <div className="space-y-1.5">
                        {activeStep.previewPoints.map((pt) => (
                          <div key={pt} className="flex items-center gap-2 text-xs font-medium text-brand-navy">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{pt}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-slate-950 text-slate-200 font-mono text-xs p-4 space-y-2">
                      <p className="text-slate-400">$ preplens analyze --github &amp; --resume</p>
                      <p className="text-brand-coral font-semibold">
                        Inspecting repositories transiently in-memory...
                      </p>
                      <div className="flex items-center gap-2 text-emerald-400">
                        <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                        <span>ATS Resume + Code Architecture verified</span>
                      </div>
                      <div className="flex items-center gap-2 text-amber-300">
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        <span>Capstone Review → Public /verify/:id Certificate</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 flex items-start gap-2">
                        <MessageSquareCode className="w-4 h-4 text-brand-coral shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-bold text-brand-navy">AI Mock Rounds</p>
                          <p className="text-[11px] text-slate-500">Adaptive follow-ups</p>
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 flex items-start gap-2">
                        <Map className="w-4 h-4 text-[#16325C] shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-bold text-brand-navy">12 Career Tracks</p>
                          <p className="text-[11px] text-slate-500">₹999 / per track</p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
                      <Link to={activeStep.routeHref} className="flex-1">
                        <Button className="w-full h-10 rounded-xl bg-brand-coral hover:bg-brand-coral/90 text-white font-bold text-xs cursor-pointer">
                          {activeStep.routeLabel} <ArrowRight className="ml-1.5 w-3.5 h-3.5" />
                        </Button>
                      </Link>
                      <Link to="/register" className="flex-1">
                        <Button
                          variant="outline"
                          className="w-full h-10 rounded-xl border-[#E2E0DB] text-brand-navy hover:bg-brand-cream font-bold text-xs cursor-pointer"
                        >
                          Developer Sign Up
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
