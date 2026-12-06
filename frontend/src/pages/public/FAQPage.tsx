import { useMemo, useState } from "react";
import { PublicLayout } from "@/layouts/PublicLayout";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  BookOpen,
  Code2,
  HelpCircle,
  Mail,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type FaqCategory = "all" | "learn" | "developer" | "billing";

interface FaqEntry {
  category: Exclude<FaqCategory, "all">;
  badge: string;
  question: string;
  answer: string;
}

const FAQS: FaqEntry[] = [
  // ─── PrepLens Learn (Students) ─────────────────────────────────────────────
  {
    category: "learn",
    badge: "PrepLens Learn",
    question: "Which classes and entrance exams does PrepLens Learn cover?",
    answer:
      "PrepLens Learn covers 7 complete academic and entrance tracks: CBSE Class 9 Foundation, CBSE Class 10 Board Special, Class 11 PCM/PCB, Class 12 Boards & Prep, NEET UG Medical (NMC 79-chapter Botany, Zoology, Chemistry & Physics), JEE Mains (NTA 75-Q CBT pattern), and JEE Advanced (Paper 1 & 2 SCQ/MSQ).",
  },
  {
    category: "learn",
    badge: "PrepLens Learn",
    question: "Can I browse the Syllabus and Smart PYQs without logging in first?",
    answer:
      "Yes. Guests can open the Student Hub (/learn/syllabus), switch tracks across Class 9–12, JEE, and NEET, inspect chapters, and try Smart PYQs freely. Creating a free Student account unlocks your Personal Mistake Locker, saved Daily Challenge Streaks, Study Plan persistence, and 5 free daily AI doubts.",
  },
  {
    category: "learn",
    badge: "Smart PYQs",
    question: "What makes PrepLens Smart PYQs different from plain question PDFs?",
    answer:
      "Every paper pairs interactive Practice Mode with clean Official PDFs, step-by-step CBSE/exam marking schemes showing where each half-mark is awarded, examiner tips, and common pitfalls—free from distracting third-party watermarks.",
  },
  {
    category: "learn",
    badge: "AI Roadmap",
    question: "How does the AI Self-Healing Study Plan work?",
    answer:
      "Once you set your target exam date, PrepLens maps out your daily chapters and topics. If you miss days or switch your track, one click automatically rebalances remaining chapters around the days left before your exam.",
  },
  {
    category: "learn",
    badge: "Rewards",
    question: "How do Monthly Leaderboard Cash Awards and +200 XP Referrals work?",
    answer:
      "Consistent practice across Daily PYQs, Mock Tests, and Streak challenges builds XP on the National Leaderboard. At the end of each month, the top 3 eligible Premium rankers win ₹2,100 + Trophy (1st), ₹1,100 (2nd), and ₹500 (3rd). Referring a friend adds +200 XP along with checkout discounts.",
  },

  // ─── Developer Suite & Academy ──────────────────────────────────────────────
  {
    category: "developer",
    badge: "GitHub Analyzer",
    question: "How does PrepLens analyze my GitHub repos, and do you store my code?",
    answer:
      "PrepLens connects via GitHub OAuth and uses static inspection paired with LLMs to evaluate architecture, code quality, tech stack depth, and complexity. Source code is processed transiently in-memory and never permanently stored or used to train external models.",
  },
  {
    category: "developer",
    badge: "ATS + Mock Interviews",
    question: "How is my ATS resume score calculated, and how do AI Mock Interviews work?",
    answer:
      "Your ATS score checks your uploaded resume against job requirements for your target role while cross-verifying skills against actual repositories you shipped on GitHub. In AI Mock Interviews, questions adapt live to your answers with technical accuracy and clarity feedback.",
  },
  {
    category: "developer",
    badge: "Career Tracks",
    question: "What is included in the 12 Developer Career Tracks & Virtual Internship?",
    answer:
      "Each track (such as Full Stack Java 21, MERN, Next.js 15 SaaS, AI/RAG, Agentic AI with LangGraph & MCP, DSA/System Design, DevOps, or Cybersecurity) includes structured modules in a distraction-free Focus Mode player plus a Capstone GitHub Project reviewed by human admins within 48 hours for a verifiable certificate at /verify/:id.",
  },
  {
    category: "developer",
    badge: "Capstone Review",
    question: "What happens if my Capstone Project submission is rejected?",
    answer:
      "If an admin flags issues in your repository, you receive clear written feedback explaining what needs improvement. You can update your GitHub repository and resubmit as many times as needed at no extra fee.",
  },

  // ─── Billing, Pricing & Accounts ────────────────────────────────────────────
  {
    category: "billing",
    badge: "Pricing",
    question: "What are the current annual and monthly prices on PrepLens?",
    answer:
      "Student Passes are billed once per academic cycle via Razorpay: Class 9 & 10 is ₹999 (valid till May 2027), Class 11 & 12 is ₹1,299 (valid till May 2027), and JEE / NEET / Competitive is ₹1,499 (valid till June 2027). Developer Career Tracks are ₹999 per track, and Dev Pro is ₹499/month or ₹3,999/year.",
  },
  {
    category: "billing",
    badge: "Accounts",
    question: "Are Student Learn accounts and Developer accounts separate?",
    answer:
      "Yes. Students sign in through PrepLens Learn (/learn/login) for Class 9–12, JEE, and NEET workspaces, while software engineers sign in through the Developer Portal (/login or GitHub OAuth). Logging out clears session storage cleanly so browser navigation never logs you back in unintentionally.",
  },
  {
    category: "billing",
    badge: "Checkout",
    question: "Which payment methods are supported, and can I use promo or referral codes?",
    answer:
      "Both Student Passes and Developer Career Tracks use secure INR Razorpay checkout supporting UPI, Credit/Debit Cards, and NetBanking. On /learn/pricing, you can validate and apply friend referral codes or promo codes before completing payment.",
  },
];

const QUICK_TOPICS = ["Smart PYQs", "Razorpay", "GitHub", "Certificate", "₹999", "Mock", "Streak"];

export function FAQPage() {
  const [category, setCategory] = useState<FaqCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const visibleFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQS.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q)
      );
    });
  }, [category, searchQuery]);

  return (
    <PublicLayout>
      <div className="bg-brand-cream text-foreground">
        <div className="container mx-auto px-4 max-w-screen-xl pt-6 pb-14 md:pt-8 md:pb-16">
          {/* Compact 2-Column Top Hero */}
          <div className="grid lg:grid-cols-12 gap-5 items-stretch mb-6">
            <div className="lg:col-span-7 bg-white rounded-3xl border border-[#DCE5EC] p-6 sm:p-7 shadow-2xs flex flex-col justify-between">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-[#DCE5EC] bg-[#F4F7FA] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#16325C] mb-3">
                  <HelpCircle className="w-3.5 h-3.5 text-brand-coral" />
                  Help &amp; Knowledge Base
                </span>
                <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-serif text-brand-navy tracking-tight leading-[1.1] mb-2.5">
                  Frequently Asked <span className="text-brand-coral">Questions</span>
                </h1>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                  Clear answers covering PrepLens Learn, Smart PYQs, GitHub Code Audits, Career Tracks, and INR Razorpay billing.
                </p>
              </div>

              {/* Integrated Category Filter Pills */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                {[
                  { id: "all" as const, label: "All Questions (12)" },
                  { id: "learn" as const, label: "Students & PYQs (5)" },
                  { id: "developer" as const, label: "Developers & Tracks (4)" },
                  { id: "billing" as const, label: "Billing & Accounts (3)" },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setCategory(pill.id)}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
                      category === pill.id
                        ? "bg-[#16325C] text-white shadow-2xs"
                        : "bg-[#F4F7FA] text-slate-600 hover:text-[#16325C] border border-[#DCE5EC]"
                    )}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Right Dark Navy Direct Support Card */}
            <div className="lg:col-span-5 bg-[#16325C] text-white rounded-3xl p-6 border border-[#24477D] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#8DB4C9]">
                    <MessageCircle className="w-3.5 h-3.5" /> Direct Human Support
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    Fast Response
                  </span>
                </div>
                <h2 className="font-serif text-xl sm:text-2xl text-white leading-snug mb-2">
                  Can&apos;t find what you need?
                </h2>
                <p className="text-xs text-white/75 leading-relaxed mb-4">
                  Reach our team directly for account help, promo codes, internship verification, or syllabus questions.
                </p>

                <div className="grid sm:grid-cols-2 gap-2.5">
                  <a
                    href="mailto:preplens.in@gmail.com"
                    className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-2.5 flex items-center gap-2.5 transition-colors"
                  >
                    <Mail className="w-4 h-4 text-brand-coral shrink-0" />
                    <div className="min-w-0">
                      <span className="block text-[10px] uppercase tracking-wider text-white/60 font-bold">
                        Email
                      </span>
                      <span className="block text-xs font-bold text-white truncate">
                        preplens.in@gmail.com
                      </span>
                    </div>
                  </a>
                  <a
                    href="tel:8090683207"
                    className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-2.5 flex items-center gap-2.5 transition-colors"
                  >
                    <Phone className="w-4 h-4 text-brand-coral shrink-0" />
                    <div className="min-w-0">
                      <span className="block text-[10px] uppercase tracking-wider text-white/60 font-bold">
                        Phone
                      </span>
                      <span className="block text-xs font-bold text-white truncate">
                        8090683207
                      </span>
                    </div>
                  </a>
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-white/10 flex items-center justify-between gap-2">
                <span className="text-[11px] text-white/70 font-medium">
                  Student &amp; Developer Desk
                </span>
                <Dialog>
                  <DialogTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#16325C] hover:bg-[#EAF1F6] px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer"
                    >
                      Contact our support team
                    </button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-serif text-brand-navy">
                        Contact Support
                      </DialogTitle>
                      <DialogDescription className="text-base text-brand-navy/70 mt-2">
                        Reach out to our team directly for any assistance.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-4 py-4 mt-2 border-t border-border/50">
                      <div className="flex items-center gap-4 p-4 rounded-xl bg-brand-cream border border-border/50">
                        <div className="flex items-center justify-center flex-shrink-0 mr-2">
                          <Mail className="h-6 w-6 text-brand-coral" strokeWidth={2} />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-brand-navy/60 uppercase tracking-wider">
                            Email Us
                          </span>
                          <a
                            href="mailto:preplens.in@gmail.com"
                            className="text-lg font-bold text-brand-navy hover:text-brand-coral transition-colors"
                          >
                            preplens.in@gmail.com
                          </a>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 p-4 rounded-xl bg-brand-cream border border-border/50">
                        <div className="flex items-center justify-center flex-shrink-0 mr-2">
                          <Phone className="h-6 w-6 text-brand-coral" strokeWidth={2} />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-brand-navy/60 uppercase tracking-wider">
                            Call Us
                          </span>
                          <a
                            href="tel:8090683207"
                            className="text-lg font-bold text-brand-navy hover:text-brand-coral transition-colors"
                          >
                            8090683207
                          </a>
                        </div>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>

          {/* Main 12-Col Asymmetric Workspace: Questions (8) + Sticky Quick Reference (4) */}
          <div className="grid lg:grid-cols-12 gap-5 items-start">
            {/* Left: Accordion Container */}
            <div className="lg:col-span-8 bg-white rounded-3xl p-5 sm:p-6 border border-[#DCE5EC] shadow-2xs">
              {/* Inline Search Bar inside FAQ Card */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-2 border-b border-slate-100">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search FAQs (e.g. PYQs, Razorpay, GitHub, Certificate)..."
                    aria-label="Search frequently asked questions"
                    className="w-full pl-9 pr-9 py-2 text-xs sm:text-sm bg-[#F4F7FA] border border-[#DCE5EC] rounded-xl text-[#16325C] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#4A7B9D]/30 focus:bg-white transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear FAQ search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#16325C] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <span className="text-xs font-semibold text-slate-500 shrink-0">
                  Showing {visibleFaqs.length} of {FAQS.length}
                </span>
              </div>

              {visibleFaqs.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm font-semibold text-[#16325C] mb-2">
                    No matching questions found for &ldquo;{searchQuery}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setCategory("all");
                    }}
                    className="text-xs font-bold text-brand-coral hover:underline cursor-pointer"
                  >
                    Reset filters &amp; show all 12 FAQs
                  </button>
                </div>
              ) : (
                <Accordion type="single" collapsible defaultValue="item-0" className="w-full">
                  {visibleFaqs.map((faq, i) => (
                    <AccordionItem
                      key={`${faq.category}-${faq.question}`}
                      value={`item-${i}`}
                      className="border-b border-slate-100 last:border-0 py-1.5"
                    >
                      <AccordionTrigger className="text-left font-serif text-base sm:text-[17px] text-brand-navy hover:text-brand-coral hover:no-underline gap-4 py-3 cursor-pointer">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-left">
                          <span
                            className={cn(
                              "inline-flex w-fit shrink-0 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border",
                              faq.category === "learn"
                                ? "bg-[#EAF1F6] text-[#16325C] border-[#C9DAE6]"
                                : faq.category === "developer"
                                ? "bg-brand-coral/10 text-brand-coral border-brand-coral/20"
                                : "bg-slate-100 text-slate-700 border-slate-200"
                            )}
                          >
                            {faq.badge}
                          </span>
                          <span>{faq.question}</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="text-slate-600 leading-relaxed text-sm pt-1 pb-3.5">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              )}
            </div>

            {/* Right: Sticky Quick Reference & Direct Portals */}
            <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
              {/* Quick Filter Topics */}
              <div className="bg-white rounded-3xl p-5 border border-[#DCE5EC] shadow-2xs">
                <h3 className="font-serif text-lg text-brand-navy mb-2">
                  Popular Search Topics
                </h3>
                <p className="text-xs text-slate-500 mb-3">
                  Click any topic below to filter matching questions instantly.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TOPICS.map((topic) => {
                    const active = searchQuery.toLowerCase() === topic.toLowerCase();
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => {
                          setCategory("all");
                          setSearchQuery(active ? "" : topic);
                        }}
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-bold border transition-colors cursor-pointer",
                          active
                            ? "bg-[#16325C] text-white border-[#16325C]"
                            : "bg-[#F4F7FA] text-[#16325C] border-[#DCE5EC] hover:border-[#8DB4C9]"
                        )}
                      >
                        {topic}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* At-a-Glance Summary Card */}
              <div className="bg-white rounded-3xl p-5 border border-[#DCE5EC] shadow-2xs space-y-3.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4A7B9D]">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Quick Facts &amp; Links
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="rounded-xl bg-[#F4F7FA] border border-[#DCE5EC] p-3">
                    <div className="flex items-center justify-between font-bold text-[#16325C] mb-1">
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-[#4A7B9D]" /> Student Passes
                      </span>
                      <span>₹999 – ₹1,499 / yr</span>
                    </div>
                    <p className="text-slate-600">
                      Class 9–12, JEE &amp; NEET guests can explore Syllabus &amp; Smart PYQs free.
                    </p>
                  </div>

                  <div className="rounded-xl bg-brand-cream border border-[#E2E0DB] p-3">
                    <div className="flex items-center justify-between font-bold text-brand-navy mb-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Code2 className="w-3.5 h-3.5 text-brand-coral" /> Dev Tracks &amp; Pro
                      </span>
                      <span>₹999/track · ₹499/mo</span>
                    </div>
                    <p className="text-slate-600">
                      12 specialized engineering tracks with 48-hr admin capstone review.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <Link to="/learn/syllabus">
                    <Button className="w-full h-10 rounded-xl font-bold bg-[#16325C] hover:bg-[#0F2445] text-white text-xs cursor-pointer">
                      Open Student Hub <ArrowRight className="ml-1.5 w-3.5 h-3.5" />
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button
                      variant="outline"
                      className="w-full h-10 rounded-xl font-bold border-[#E2E0DB] text-brand-navy hover:bg-brand-cream text-xs cursor-pointer"
                    >
                      Create Developer Account
                    </Button>
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
