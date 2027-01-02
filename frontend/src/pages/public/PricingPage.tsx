import { useState } from "react";
import { Link } from "react-router-dom";
import { PublicLayout } from "@/layouts/PublicLayout";
import {
  ArrowRight,
  Award,
  Check,
  Code2,
  Crown,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PricingWing = "learn" | "developer";

const LEARN_ANNUAL_PLANS = [
  {
    id: "class9-10",
    label: "Class 9 / 10",
    tag: "Boards Prep",
    annualPrice: "₹999",
    mrp: "₹1,788",
    validity: "Valid till May 2027",
    description: "Complete CBSE Class 9 / 10 mastery for top Board percentages.",
    features: [
      "100% CBSE Science, Maths, SST & English Syllabus",
      "Full Class 9 / 10 Smart PYQ Archive + Step Marking",
      "100 AI Doubt Solver Questions / Day (vs 5 Free)",
      "Formula Cheat Sheets, NCERT Traps & Master Notes PDFs",
      "Unlimited Mock Tests, Custom Drills & Weakness Heatmap",
      "Unlimited Mistake Locker + Monthly Topper Cash Awards",
    ],
  },
  {
    id: "class11-12",
    label: "Class 11 / 12",
    tag: "Senior Boards",
    annualPrice: "₹1,299",
    mrp: "₹2,388",
    validity: "Valid till May 2027",
    description: "Deep PCM / PCB conceptual mastery, derivations & Board drills.",
    features: [
      "100% Class 11 / 12 Physics, Chemistry, Maths & Biology",
      "Full Class 11 / 12 Smart PYQ Vault + 80/20 Crash Mode",
      "Derivations, Master Notes PDFs & Line-by-Line NCERT Traps",
      "100 AI Doubt Solver Questions / Day + AI Study Roadmap",
      "Unlimited Mocks, Custom Chapter Drills & Weakness Heatmap",
      "Monthly Cash Awards (₹2,100 / ₹1,100 / ₹500) + Trophies",
    ],
  },
  {
    id: "competitive",
    label: "JEE / NEET / Competitive",
    tag: "Rank Booster",
    annualPrice: "₹1,499",
    mrp: "₹2,988",
    validity: "Valid till June 2027",
    description: "High-accuracy rank booster suite for National & Govt entrance exams.",
    features: [
      "Full JEE Mains/Adv, 79-Ch NEET UG & Competitive Syllabus",
      "Complete JEE Mains CBT, JEE Adv & NEET UG PYQ Vault",
      "Custom Multi-Chapter Mini-Tests & Timed Exam Runner",
      "100 AI Doubt Solver Questions / Day + Tier-1 Weightage Mode",
      "Self-Healing AI Study Plan + Mistake Locker Drills",
      "Monthly Cash Awards (₹2,100 / ₹1,100 / ₹500) + +200 XP Referrals",
    ],
  },
];

export function PricingPage() {
  const [wing, setWing] = useState<PricingWing>("learn");
  const [devBilling, setDevBilling] = useState<"yearly" | "monthly">("yearly");

  return (
    <PublicLayout>
      <div className="bg-brand-cream text-foreground">
        <div className="w-full px-3 sm:px-6 pt-5 pb-10 md:pt-8 md:pb-16">
          {/* Compact 2-Column Top Hero */}
          <div className="grid lg:grid-cols-12 gap-4 sm:gap-5 items-stretch mb-5 sm:mb-6">
            <div className="lg:col-span-7 bg-white rounded-2xl sm:rounded-3xl border border-[#DCE5EC] p-4 sm:p-6 lg:p-7 shadow-2xs flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-[#DCE5EC] bg-[#F4F7FA] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#16325C] mb-3">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Transparent INR Pricing · Secure Razorpay Checkout
                </span>
                <h1 className="fluid-h1 lg:text-[2.65rem] font-serif text-brand-navy tracking-tight leading-[1.15] mb-2.5">
                  Plans Built for <span className="text-brand-coral">Your Track</span>
                </h1>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                  Start free on both wings—upgrade only when you want full syllabus vaults, unlimited mock heatmaps, AI code audits, or mentored internship certificates.
                </p>
              </div>

              {/* Integrated Audience Switcher */}
              <div className="mt-4 sm:mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWing("learn")}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 min-h-[44px] sm:min-h-0 py-2 text-xs font-bold transition-all cursor-pointer",
                    wing === "learn"
                      ? "bg-[#16325C] text-white shadow-2xs"
                      : "bg-[#F4F7FA] text-slate-600 hover:text-[#16325C] border border-[#DCE5EC]"
                  )}
                >
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  Student Passes (Class 9–12, JEE &amp; NEET)
                </button>
                <button
                  type="button"
                  onClick={() => setWing("developer")}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 min-h-[44px] sm:min-h-0 py-2 text-xs font-bold transition-all cursor-pointer",
                    wing === "developer"
                      ? "bg-brand-coral text-white shadow-2xs"
                      : "bg-brand-cream text-slate-600 hover:text-brand-navy border border-[#E2E0DB]"
                  )}
                >
                  <Code2 className="w-4 h-4" />
                  Developer Suite &amp; 12 Career Tracks
                </button>
              </div>
            </div>

            {/* Right Bento Card: Free Starter Account (Learn) OR Billing Switcher (Developer) */}
            {wing === "learn" ? (
              <div className="lg:col-span-5 bg-[#16325C] text-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-[#24477D] flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#8DB4C9]">
                      <Sparkles className="w-3.5 h-3.5" /> Free Starter Account
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      ₹0 Forever
                    </span>
                  </div>
                  <h2 className="font-serif text-xl sm:text-2xl text-white leading-snug mb-3">
                    Explore PrepLens Learn Before Paying
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-white/85">
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> First 2 Topics / ch
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Sample Free PYQs
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> 5 AI Doubts / Day
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> 2 Mocks + 1 Drill/Day
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-white/70 font-medium">
                    UPI, Cards &amp; Promo Codes supported
                  </span>
                  <Link
                    to="/learn/syllabus"
                    className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#16325C] hover:bg-[#EAF1F6] px-3.5 py-1.5 text-xs font-bold transition-colors shrink-0"
                  >
                    Start Free <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="lg:col-span-5 bg-[#0F172A] text-white rounded-3xl p-6 border border-slate-800 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-brand-coral">
                      <Crown className="w-3.5 h-3.5" /> Engineering Billing
                    </span>
                    <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                      Save 33% Yearly
                    </span>
                  </div>
                  <h2 className="font-serif text-xl sm:text-2xl text-white leading-snug mb-2">
                    Flexible Dev Pro &amp; Per-Track Internships
                  </h2>
                  <p className="text-xs text-white/70 leading-relaxed mb-4">
                    Toggle Dev Pro billing cycle below, or enroll individually in any of 12 Master Career Tracks at a one-time ₹999 fee.
                  </p>
                </div>

                <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center bg-white/10 p-1 rounded-full">
                    <button
                      type="button"
                      onClick={() => setDevBilling("monthly")}
                      className={cn(
                        "px-3.5 py-1.5 text-xs font-bold rounded-full transition-all cursor-pointer",
                        devBilling === "monthly"
                          ? "bg-white text-[#16325C]"
                          : "text-white/75 hover:text-white"
                      )}
                    >
                      Dev Pro Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setDevBilling("yearly")}
                      className={cn(
                        "px-3.5 py-1.5 text-xs font-bold rounded-full transition-all cursor-pointer",
                        devBilling === "yearly"
                          ? "bg-brand-coral text-white"
                          : "text-white/75 hover:text-white"
                      )}
                    >
                      Dev Pro Yearly
                    </button>
                  </div>
                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-1 text-xs font-bold text-white hover:text-brand-coral transition-colors"
                  >
                    12 Tracks →
                  </Link>
                </div>
              </div>
            )}
          </div>

          {wing === "learn" ? (
            <div className="space-y-6">
              {/* 3 Annual Student Cards — Clean Vertical Stack on Mobile, 3-Col on Desktop */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-stretch">
                {LEARN_ANNUAL_PLANS.map((plan) => (
                  <div
                    key={plan.id}
                    className="rounded-2xl sm:rounded-3xl p-5 sm:p-6 flex flex-col justify-between transition-all bg-white text-brand-navy border border-[#DCE5EC] shadow-2xs hover:border-[#8DB4C9] hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-0.5 rounded-full bg-[#EAF1F6] text-[#16325C]">
                          {plan.tag}
                        </span>
                        <span className="text-xs font-semibold text-[#4A7B9D]">
                          {plan.validity}
                        </span>
                      </div>

                      <h3 className="text-xl sm:text-2xl font-serif mb-1.5 text-brand-navy">
                        {plan.label}
                      </h3>
                      <p className="text-xs sm:text-sm leading-relaxed sm:min-h-[38px] text-slate-600">
                        {plan.description}
                      </p>

                      <div className="mt-4 mb-5 pb-4 border-b border-slate-100 flex flex-wrap items-baseline gap-2.5">
                        <span className="text-3xl sm:text-4xl font-black tracking-tight text-brand-navy">
                          {plan.annualPrice}
                        </span>
                        <span className="text-sm line-through text-slate-400">
                          {plan.mrp}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          / academic year
                        </span>
                      </div>

                      <ul className="space-y-2.5 mb-6">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5 text-xs sm:text-[13px] leading-snug">
                            <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                            <span className="text-slate-700">
                              {feat}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link to="/learn/pricing">
                      <Button className="w-full h-11 rounded-xl font-bold text-xs cursor-pointer bg-[#16325C] hover:bg-[#0F2445] text-white">
                        Unlock {plan.label} <ArrowRight className="ml-1.5 w-3.5 h-3.5" />
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>

              {/* Compact Monthly Cash Awards & Referral Strip */}
              <div className="rounded-2xl bg-white border border-[#DCE5EC] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#16325C] text-amber-300 flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-[#16325C]">
                      Monthly Topper Cash Awards + Referral Discounts
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Top 3 monthly Leaderboard rankers win <strong>₹2,100 + Trophy (1st)</strong>, <strong>₹1,100 (2nd)</strong>, and <strong>₹500 (3rd)</strong>. Apply a friend referral or promo code at checkout for instant savings &amp; +200 XP.
                    </p>
                  </div>
                </div>
                <Link to="/learn/pricing" className="shrink-0">
                  <Button
                    variant="outline"
                    className="rounded-xl border-[#C9DAE6] text-[#16325C] bg-[#F4F7FA] hover:bg-[#EAF1F6] text-xs font-bold cursor-pointer"
                  >
                    Compare Full Plan Matrix
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-5 items-stretch">
              {/* 1. Developer Free */}
              <div className="bg-white rounded-3xl p-6 border border-[#DCE5EC] shadow-2xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      Free Tier
                    </span>
                    <span className="text-xs font-semibold text-slate-400">No Card Needed</span>
                  </div>
                  <h3 className="text-2xl font-serif text-brand-navy mb-1.5">
                    Developer Free
                  </h3>
                  <p className="text-slate-600 text-xs sm:text-sm min-h-[38px]">
                    Try repo analysis, ATS scanning, and mock interviews risk-free.
                  </p>
                  <div className="mt-4 mb-5 pb-4 border-b border-slate-100 flex items-baseline text-brand-navy">
                    <span className="text-4xl font-black tracking-tight">₹0</span>
                    <span className="text-slate-500 ml-1.5 text-xs font-medium">/ forever</span>
                  </div>

                  <ul className="space-y-2.5 mb-6 text-xs sm:text-[13px]">
                    <li className="flex items-start gap-2.5 text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>1 Repository Scan (Max 3 files)</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>1 Basic ATS Resume Review</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>1 Skill Gap &amp; Roadmap Report</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>1 AI Mock Interview Session</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-slate-400">
                      <X className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>AI JD Resume Tailoring &amp; Deep Audits</span>
                    </li>
                  </ul>
                </div>
                <Link to="/register">
                  <Button
                    variant="outline"
                    className="w-full h-11 rounded-xl font-bold text-xs border-[#DCE5EC] hover:bg-[#F4F7FA] text-[#16325C] cursor-pointer"
                  >
                    Get Started Free
                  </Button>
                </Link>
              </div>

              {/* 2. Dev Pro */}
              <div className="bg-[#16325C] text-white rounded-3xl p-6 border-2 border-[#16325C] ring-2 ring-[#16325C]/15 shadow-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider py-0.5 px-3 rounded-full bg-brand-coral text-white">
                      <Crown className="w-3 h-3" /> Dev AI Suite
                    </span>
                    <span className="text-xs font-semibold text-[#8DB4C9]">
                      {devBilling === "yearly" ? "Annual Pass" : "Monthly"}
                    </span>
                  </div>
                  <h3 className="text-2xl font-serif mb-1.5 text-white">Dev Pro</h3>
                  <p className="text-white/75 text-xs sm:text-sm min-h-[38px]">
                    Unlimited AI codebase security audits, resume tailoring &amp; interview prep.
                  </p>
                  <div className="mt-4 mb-5 pb-4 border-b border-white/10">
                    <div className="flex items-baseline">
                      <span className="text-4xl font-black tracking-tight">
                        ₹{devBilling === "yearly" ? "3,999" : "499"}
                      </span>
                      <span className="text-white/65 ml-1.5 text-xs font-medium">
                        {devBilling === "yearly" ? "/ year" : "/ month"}
                      </span>
                    </div>
                    {devBilling === "yearly" && (
                      <p className="text-[11px] text-emerald-300 font-bold mt-1">
                        ≈ ₹333/month · Billed annually
                      </p>
                    )}
                  </div>

                  <ul className="space-y-2.5 mb-6 text-xs sm:text-[13px]">
                    <li className="flex items-start gap-2.5 text-white/90">
                      <Check className="w-4 h-4 text-brand-coral shrink-0 mt-0.5" />
                      <span><strong>Unlimited</strong> Repository Code Scans</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-white/90">
                      <Check className="w-4 h-4 text-brand-coral shrink-0 mt-0.5" />
                      <span>Deep AI Code Security &amp; Bug Audits</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-white/90">
                      <Check className="w-4 h-4 text-brand-coral shrink-0 mt-0.5" />
                      <span>AI Resume Tailoring for Any Job Description</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-white/90">
                      <Check className="w-4 h-4 text-brand-coral shrink-0 mt-0.5" />
                      <span><strong>Unlimited</strong> AI Technical Mock Interviews</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-white/90">
                      <Check className="w-4 h-4 text-brand-coral shrink-0 mt-0.5" />
                      <span>Priority AI Generation Queue</span>
                    </li>
                  </ul>
                </div>
                <Link to="/dev-pricing">
                  <Button className="w-full h-11 rounded-xl font-bold text-xs bg-brand-coral hover:bg-brand-coral/90 text-white cursor-pointer">
                    View Dev Pro Plan <ArrowRight className="ml-1.5 w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>

              {/* 3. Master Career Track & Virtual Internship */}
              <div className="bg-white rounded-3xl p-6 border border-[#DCE5EC] shadow-2xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-3 py-0.5 rounded-full bg-brand-coral/10 text-brand-coral">
                      <Award className="w-3 h-3" /> 12 Tracks Available
                    </span>
                    <span className="text-xs font-semibold text-slate-500">One-Time</span>
                  </div>
                  <h3 className="text-2xl font-serif text-brand-navy mb-1.5">
                    Career Track + Internship
                  </h3>
                  <p className="text-slate-600 text-xs sm:text-sm min-h-[38px]">
                    Enroll per track (Java, MERN, AI/RAG, LangGraph, DevOps &amp; more) with certification.
                  </p>
                  <div className="mt-4 mb-5 pb-4 border-b border-slate-100 flex items-baseline text-brand-navy">
                    <span className="text-4xl font-black tracking-tight">₹999</span>
                    <span className="text-slate-500 ml-1.5 text-xs font-medium">/ per track</span>
                  </div>

                  <ul className="space-y-2.5 mb-6 text-xs sm:text-[13px]">
                    <li className="flex items-start gap-2.5 text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Full Focus-Mode Video &amp; Module Curriculum</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Real Architecture Capstone Project Brief</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Human Admin Code Review within 48 Hours</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Public Verifiable Virtual Internship Certificate</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-slate-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>Instant Razorpay Checkout</span>
                    </li>
                  </ul>
                </div>
                <Link to="/courses">
                  <Button
                    variant="outline"
                    className="w-full h-11 rounded-xl font-bold text-xs border-brand-coral/35 text-brand-navy hover:bg-brand-coral hover:text-white cursor-pointer"
                  >
                    Browse All 12 Career Tracks
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
