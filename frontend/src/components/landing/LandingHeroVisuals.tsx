import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Code2,
  FileCheck2,
  FileText,
  Flame,
  GitBranch,
  MessageSquareCode,
  ShieldCheck,
  Target,
  Trophy,
} from "lucide-react";
import { cn } from "@/lib/utils";

const STUDENT_SAMPLE_PREVIEW = [
  {
    id: "Class 10",
    badge: "Boards · 80 Marks",
    subject: "Science & Maths PYQs",
    highlight: "CBSE Step-Marking Split (+½ Mark Keys)",
    traps: "NCERT Activity & Assertion-Reason Drills",
  },
  {
    id: "Class 12",
    badge: "PCM / PCB · Boards",
    subject: "Physics & Chemistry Studio",
    highlight: "Derivations + 80/20 High-Weightage Sprint",
    traps: "Clean Official PDFs + Examiner Pitfall Notes",
  },
  {
    id: "NEET UG",
    badge: "79 NMC Chapters",
    subject: "Botany, Zoology & PCB",
    highlight: "Line-by-Line NCERT Trap Elimination Drills",
    traps: "Daily Mistake Locker Redemption Queue",
  },
  {
    id: "JEE Mains",
    badge: "NTA 75-Q CBT",
    subject: "Shift PYQs + Weakness Heatmap",
    highlight: "Formula Cheat Sheets + Timed CBT Runner",
    traps: "Self-Healing Schedule on Missed Days",
  },
];

export function StudentStudyOsPreview() {
  const [selectedIdx, setSelectedIdx] = useState(1);
  const current = STUDENT_SAMPLE_PREVIEW[selectedIdx] ?? STUDENT_SAMPLE_PREVIEW[0];

  return (
    <div className="w-full max-w-full min-w-0 bg-[#16325C] text-white rounded-3xl border border-[#2A4E85] shadow-[0_28px_60px_rgba(22,50,92,0.22)] overflow-hidden">
      {/* Workspace Top Bar */}
      <div className="px-3.5 sm:px-5 py-3 sm:py-4 bg-[#0F2344] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0" />
          <span className="text-xs font-semibold tracking-wide text-white truncate">
            PrepLens Study OS · Distraction-Free
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 border border-amber-300/30 px-3 py-1 text-[11px] font-bold text-amber-300 shrink-0">
          <Flame className="w-3.5 h-3.5" /> Streak Synced
        </span>
      </div>

      <div className="p-3.5 sm:p-6 space-y-3.5 sm:space-y-4">
        {/* Track Selector Inside Card */}
        <div className="flex flex-wrap items-center gap-2">
          {STUDENT_SAMPLE_PREVIEW.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={cn(
                "rounded-full px-3 sm:px-3.5 min-h-[40px] sm:min-h-0 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                idx === selectedIdx
                  ? "bg-brand-coral text-white shadow-xs"
                  : "bg-white/10 text-white/80 hover:bg-white/15 hover:text-white"
              )}
            >
              {item.id}
            </button>
          ))}
        </div>

        {/* Active Subject & Step-Marking Spotlight */}
        <div className="rounded-2xl bg-white text-[#16325C] p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#4A7B9D]">
              {current.badge}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-700 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" /> Ad-Free &amp; Sanitized
            </span>
          </div>

          <h3 className="font-serif text-xl sm:text-[1.4rem] text-[#16325C] leading-[1.35]">
            {current.subject}
          </h3>

          <div className="space-y-2.5 text-[13px] text-slate-700 leading-relaxed pt-0.5">
            <div className="flex items-start gap-2.5 font-semibold text-[#16325C]">
              <FileText className="w-4 h-4 text-brand-coral shrink-0 mt-0.5" />
              <span className="min-w-0">{current.highlight}</span>
            </div>
            <div className="flex items-start gap-2.5 text-slate-600">
              <Target className="w-4 h-4 text-[#4A7B9D] shrink-0 mt-0.5" />
              <span className="min-w-0">{current.traps}</span>
            </div>
          </div>
        </div>

        {/* Built-In Anti-Distraction Feature Chips */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="min-w-0 rounded-xl bg-white/[0.08] border border-white/10 p-3 space-y-1">
            <Clock className="w-4 h-4 text-[#8DB4C9]" />
            <p className="text-xs font-bold text-white leading-snug">Focus Timer</p>
            <p className="text-[11px] text-white/70 leading-snug">25m Deep Lock</p>
          </div>
          <div className="min-w-0 rounded-xl bg-white/[0.08] border border-white/10 p-3 space-y-1">
            <BookmarkCheck className="w-4 h-4 text-brand-coral" />
            <p className="text-xs font-bold text-white leading-snug">Mistake Locker</p>
            <p className="text-[11px] text-white/70 leading-snug">Daily Recovery</p>
          </div>
          <div className="min-w-0 rounded-xl bg-white/[0.08] border border-white/10 p-3 space-y-1">
            <Trophy className="w-4 h-4 text-amber-300" />
            <p className="text-xs font-bold text-white leading-snug">Cash Awards</p>
            <p className="text-[11px] text-white/70 leading-snug">₹2,100 Top Rank</p>
          </div>
        </div>

        {/* Footer CTA inside Card */}
        <div className="pt-1 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10">
          <span className="text-xs text-[#8DB4C9] font-medium pt-2">
            No YouTube distractions · Guest friendly
          </span>
          <Link
            to={`/learn/syllabus?goal=${encodeURIComponent(current.id)}`}
            className="pt-2 inline-flex items-center gap-1.5 text-xs font-bold text-white hover:text-brand-coral transition-colors shrink-0"
          >
            <span>Open {current.id} Hub</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function DeveloperSuitePreview() {
  return (
    <div className="w-full max-w-full min-w-0 bg-[#0F172A] text-white rounded-3xl border border-slate-800 shadow-[0_28px_60px_rgba(15,23,42,0.26)] overflow-hidden">
      {/* Engine Top Bar */}
      <div className="px-5 py-4 bg-[#090F1D] border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-brand-coral shrink-0" />
          <span className="text-xs font-mono text-slate-200 truncate">
            preplens-engine · in-memory audit
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-[11px] font-bold text-emerald-300 shrink-0">
          <ShieldCheck className="w-3.5 h-3.5" /> Zero Code Stored
        </span>
      </div>

      <div className="p-5 sm:p-6 space-y-4">
        {/* Live Audit Terminal Snippet */}
        <div className="rounded-2xl bg-[#16223B] border border-white/10 p-4 sm:p-5 font-mono text-xs space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400 pb-2 border-b border-white/10">
            <span className="truncate min-w-0">$ preplens scan --github-oauth</span>
            <span className="text-emerald-400 font-bold shrink-0">Score: 96 / 100</span>
          </div>
          <div className="flex items-start gap-2.5 text-emerald-300 leading-relaxed">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="min-w-0">Clean Architecture &amp; Dependency Modularity Verified</span>
          </div>
          <div className="flex items-start gap-2.5 text-[#8DB4C9] leading-relaxed">
            <FileCheck2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="min-w-0">Resume ATS Claims Cross-Checked Against Commits</span>
          </div>
        </div>

        {/* Three Production Engineering Pillars */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="min-w-0 rounded-xl bg-white/[0.06] border border-white/10 p-3 space-y-1">
            <GitBranch className="w-4 h-4 text-brand-coral" />
            <p className="text-xs font-bold text-white leading-snug">Repo Audits</p>
            <p className="text-[11px] text-slate-400 leading-snug">Security + Quality</p>
          </div>
          <div className="min-w-0 rounded-xl bg-white/[0.06] border border-white/10 p-3 space-y-1">
            <MessageSquareCode className="w-4 h-4 text-[#8DB4C9]" />
            <p className="text-xs font-bold text-white leading-snug">Mock Rounds</p>
            <p className="text-[11px] text-slate-400 leading-snug">Adaptive Tech AI</p>
          </div>
          <div className="min-w-0 rounded-xl bg-white/[0.06] border border-white/10 p-3 space-y-1">
            <Code2 className="w-4 h-4 text-emerald-400" />
            <p className="text-xs font-bold text-white leading-snug">12 Tracks</p>
            <p className="text-[11px] text-slate-400 leading-snug">Java · MERN · AI</p>
          </div>
        </div>

        {/* Capstone Verification Highlight */}
        <div className="rounded-2xl bg-white text-[#16325C] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-coral/15 text-brand-coral flex items-center justify-center shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-bold text-[#16325C] truncate">
                Virtual Internship Certificate (₹999 / Track)
              </p>
              <p className="text-[11px] text-slate-600 truncate">
                48h human admin repo review → public /verify/:id badge
              </p>
            </div>
          </div>
          <Link
            to="/courses"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#16325C] hover:bg-[#0F2445] text-white px-4 py-2 text-xs font-bold shrink-0 self-start sm:self-auto transition-colors"
          >
            Explore <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
