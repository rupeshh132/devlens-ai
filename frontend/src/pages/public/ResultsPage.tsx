import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Mail,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import { PublicLayout } from "@/layouts/PublicLayout";
import { Button } from "@/components/ui/button";

const OUTCOME_PILLARS = [
  {
    badge: "PrepLens Learn · Monthly Scholars",
    title: "National Leaderboard & Cash Awards",
    summary:
      "Every Smart PYQ attempt, Mock Test, and Mistake Locker drill updates student XP transparently on the live leaderboard.",
    highlights: [
      "1st Place Monthly Scholar: ₹2,100 + Trophy",
      "2nd Place Monthly Scholar: ₹1,100 Monthly",
      "3rd Place Monthly Scholar: ₹500 Monthly",
      "+200 XP Referral Streak Rewards",
    ],
    ctaLabel: "Open Live Leaderboard",
    ctaTo: "/learn/leaderboard",
    dark: false,
  },
  {
    badge: "Developer Suite · Proof of Work",
    title: "48h Human-Reviewed Capstone Certificates",
    summary:
      "Instead of completion quizzes, developers push real GitHub repositories and receive actionable engineering feedback plus a public verification link.",
    highlights: [
      "Dedicated Career Track Capstones (₹999 / track)",
      "Transient In-Memory GitHub Architecture Scoring",
      "Public Employer Verification at /verify/:id",
      "Unlimited Free Resubmissions After Feedback",
    ],
    ctaLabel: "Explore 12 Dev Tracks",
    ctaTo: "/courses",
    dark: true,
  },
];

export function ResultsPage() {
  useEffect(() => {
    document.title = "Results & Testimonials | PrepLens";
  }, []);

  return (
    <PublicLayout>
      {/* Hero Banner */}
      <section className="bg-[radial-gradient(ellipse_at_top_right,_#E1EEF7_0%,_#FBF9F5_55%,_#FFFFFF_100%)] border-b border-[#E6E3DC] py-6 sm:py-12 md:py-16">
        <div className="w-full px-3 sm:px-6">
          <div className="max-w-3xl space-y-4 sm:space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-white border border-[#D4DFE9] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#16325C]">
              <Trophy className="w-3.5 h-3.5 text-brand-coral" />
              Results &amp; Testimonials
            </span>
            <h1 className="fluid-h1 sm:text-5xl font-serif text-brand-navy leading-[1.24] tracking-[-0.01em]">
              Verifiable Outcomes Over{" "}
              <span className="text-brand-coral">Vanity Claims.</span>
            </h1>
            <p className="text-sm sm:text-[17px] text-slate-600 leading-[1.6] sm:leading-[1.72]">
              PrepLens never publishes unverified marketing numbers. Student consistency is tracked transparently on the National Leaderboard, and Developer Capstones carry public verification URLs.
            </p>
          </div>
        </div>
      </section>

      {/* Two Verified Outcome Engines */}
      <section className="py-6 sm:py-12 md:py-14 bg-white border-b border-[#E6E3DC]">
        <div className="w-full px-3 sm:px-6 grid md:grid-cols-2 gap-4 sm:gap-6">
          {OUTCOME_PILLARS.map((card) => (
            <div
              key={card.title}
              className={
                card.dark
                  ? "rounded-2xl sm:rounded-3xl bg-[#0F172A] text-white border border-slate-800 p-4 sm:p-7 lg:p-8 flex flex-col justify-between space-y-5 sm:space-y-6"
                  : "rounded-2xl sm:rounded-3xl bg-[#FDF8EE] border border-[#EADBC0] p-4 sm:p-7 lg:p-8 flex flex-col justify-between space-y-5 sm:space-y-6"
              }
            >
              <div className="space-y-4">
                <span
                  className={
                    card.dark
                      ? "inline-flex items-center gap-1.5 rounded-full bg-brand-coral/20 border border-brand-coral/35 px-3 py-1 text-[11px] font-bold text-brand-coral"
                      : "inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300/60 px-3 py-1 text-[11px] font-bold text-amber-900"
                  }
                >
                  {card.dark ? (
                    <Award className="w-3.5 h-3.5" />
                  ) : (
                    <Trophy className="w-3.5 h-3.5" />
                  )}
                  {card.badge}
                </span>

                <h2
                  className={
                    card.dark
                      ? "font-serif text-2xl sm:text-3xl text-white leading-[1.28]"
                      : "font-serif text-2xl sm:text-3xl text-brand-navy leading-[1.28]"
                  }
                >
                  {card.title}
                </h2>

                <p
                  className={
                    card.dark
                      ? "text-sm text-slate-300 leading-[1.7]"
                      : "text-sm text-slate-600 leading-[1.7]"
                  }
                >
                  {card.summary}
                </p>

                <ul className="space-y-2.5 pt-1">
                  {card.highlights.map((item) => (
                    <li
                      key={item}
                      className={
                        card.dark
                          ? "flex items-start gap-2.5 text-sm text-slate-200"
                          : "flex items-start gap-2.5 text-sm text-[#16325C] font-medium"
                      }
                    >
                      <CheckCircle2
                        className={
                          card.dark
                            ? "w-4 h-4 text-emerald-400 shrink-0 mt-0.5"
                            : "w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                        }
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <Link to={card.ctaTo}>
                  <Button
                    className={
                      card.dark
                        ? "h-11 px-6 rounded-full bg-brand-coral hover:bg-[#e55d4b] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                        : "h-11 px-6 rounded-full bg-[#16325C] hover:bg-[#0F2445] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                    }
                  >
                    {card.ctaLabel} <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Student & Developer Testimonials Showcase Slot */}
      <section className="py-12 md:py-14 bg-[#FBF9F5]">
        <div className="w-full px-4 sm:px-6">
          <div className="rounded-3xl bg-white border border-[#DCE5EC] p-7 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#EAF1F6] px-3 py-1 text-[11px] font-bold text-[#16325C]">
                <Sparkles className="w-3.5 h-3.5 text-brand-coral" />
                Verified Cohort Stories
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl text-brand-navy leading-[1.28]">
                Submit Your Board, NEET, JEE, or Capstone Result
              </h2>
              <p className="text-sm text-slate-600 leading-[1.7]">
                Did PrepLens Smart PYQs, Mistake Locker, or Developer Career Tracks help you crack an exam or land an engineering interview? Send your verified scorecard or capstone ID to get featured here.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#16325C]">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Reviewed before publishing
                </span>
                <span>Official Desk: preplens.in@gmail.com</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 shrink-0 w-full lg:w-auto">
              <a href="mailto:preplens.in@gmail.com?subject=My%20PrepLens%20Result%20%2F%20Testimonial">
                <Button className="w-full sm:w-auto h-11 px-6 rounded-full bg-[#16325C] hover:bg-[#0F2445] text-white text-xs font-bold uppercase tracking-wider cursor-pointer">
                  <Mail className="w-4 h-4 mr-2" /> Share Your Result
                </Button>
              </a>
              <Link to="/learn/pyq">
                <Button
                  variant="outline"
                  className="w-full sm:w-auto h-11 px-6 rounded-full border-[#C9DAE6] text-[#16325C] hover:bg-[#EAF1F6] text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Try Smart PYQs Free
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
