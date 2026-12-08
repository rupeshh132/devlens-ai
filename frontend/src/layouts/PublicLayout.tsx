import { Link, useLocation } from "react-router-dom"
import { useEffect } from "react"
import { Code2, GraduationCap, Mail } from "lucide-react"
import { Logo } from "@/components/ui/logo"
import { MarketingNavbar } from "@/components/layout/MarketingNavbar"
import Particles from "@/components/ui/Particles"

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background text-foreground overflow-x-clip selection:bg-primary/30">
      <MarketingNavbar />
      <main className="flex-1 pt-16">{children}</main>
      <MarketingFooter />
    </div>
  )
}

function MarketingFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-[#234579] py-6 sm:py-10 md:py-12 bg-[#0F2344] text-white">
      {/* Interactive WebGL Particles Background (Option A: Deep Navy Glow) */}
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <Particles
          particleColors={["#FFFFFF", "#8DB4C9", "#FF4B38"]}
          particleCount={135}
          particleSpread={10}
          speed={0.09}
          particleBaseSize={85}
          sizeRandomness={0.85}
          glow={0.55}
          twinkle={0.35}
          connections
          connectionDistance={105}
          moveParticlesOnHover
          hoverEffect="parallax"
          particleHoverFactor={0.8}
          clickBurst
          opacity={0.78}
          pixelRatio={1.5}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(22,50,92,0.35),_rgba(15,35,68,0.68)_75%)]" />
      </div>

      <div className="relative z-10 w-full pl-2.5 sm:pl-4 pr-4 sm:pr-6">
        {/* Top Brand Identity Strip */}
        <div className="pb-7 mb-8 border-b border-white/15 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <Logo size="md" variant="light" />
            <p className="text-xs sm:text-sm text-[#C7DBE8] leading-relaxed max-w-xl sm:border-l sm:border-white/20 sm:pl-4">
              Anti-distraction Exam Prep OS for Class 9–12, NEET &amp; JEE, and GitHub AI &amp; 12 Career Tracks for Software Engineers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="mailto:preplens.in@gmail.com"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 hover:bg-white/15 px-3.5 min-h-[44px] sm:min-h-0 sm:py-1.5 text-xs font-semibold text-white transition-colors backdrop-blur-xs"
            >
              <Mail className="h-3.5 w-3.5 text-brand-coral shrink-0" />
              <span>preplens.in@gmail.com</span>
            </a>
            <Link
              to="/learn/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-[#EAF1F6] text-[#16325C] px-3.5 min-h-[44px] sm:min-h-0 sm:py-1.5 text-xs font-bold transition-colors shadow-xs"
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0" />
              <span>Student Login</span>
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-coral hover:bg-[#e55d4b] text-white px-3.5 min-h-[44px] sm:min-h-0 sm:py-1.5 text-xs font-bold transition-colors shadow-xs"
            >
              <Code2 className="h-3.5 w-3.5 shrink-0" />
              <span>Developer Login</span>
            </Link>
          </div>
        </div>

        {/* Clean 4-Column Educational & Developer Directory */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {/* Column 1: About PrepLens (Brand & Trust) */}
          <div>
            <h3 className="text-xs uppercase tracking-wider text-[#8DB4C9] font-bold mb-3.5">
              About PrepLens
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-200/90">
              <li><Link to="/about" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">About Us</Link></li>
              <li><Link to="/results" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">Results &amp; Testimonials</Link></li>
              <li><Link to="/features" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">Features</Link></li>
              <li><Link to="/how-it-works" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">How It Works</Link></li>
              <li><Link to="/learn/leaderboard" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">National Leaderboard</Link></li>
            </ul>
          </div>

          {/* Column 2: Academics & Tracks (Study Material + Dev Courses) */}
          <div>
            <h3 className="text-xs uppercase tracking-wider text-[#8DB4C9] font-bold mb-3.5">
              Academics &amp; Tracks
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-200/90">
              <li><Link to="/learn/syllabus" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">CBSE &amp; Entrance Syllabus</Link></li>
              <li><Link to="/learn/pyq" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">Free Smart PYQs &amp; Notes</Link></li>
              <li><Link to="/learn/tests" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">Mock Tests</Link></li>
              <li><Link to="/courses" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">12 Developer Tracks</Link></li>
            </ul>
          </div>

          {/* Column 3: Support & Access (Admissions, Fees & Login) */}
          <div>
            <h3 className="text-xs uppercase tracking-wider text-[#8DB4C9] font-bold mb-3.5">
              Support &amp; Access
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-200/90">
              <li><Link to="/pricing" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">Fee Structure &amp; Plans</Link></li>
              <li><Link to="/learn/pricing" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">Student Passes</Link></li>
              <li className="flex flex-wrap items-center gap-1.5">
                <Link to="/learn/login" className="hover:text-white hover:underline underline-offset-4 transition-colors">Student Login</Link>
                <span className="text-white/30">/</span>
                <Link to="/login" className="hover:text-white hover:underline underline-offset-4 transition-colors">Dev Login</Link>
              </li>
              <li><Link to="/faq" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">FAQ</Link></li>
              <li><Link to="/help" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">Contact &amp; Helpline</Link></li>
            </ul>
          </div>

          {/* Column 4: Legal & Policies (Payment & Compliance) */}
          <div>
            <h3 className="text-xs uppercase tracking-wider text-[#8DB4C9] font-bold mb-3.5">
              Legal &amp; Policies
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-200/90">
              <li><Link to="/privacy" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link to="/refund" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">Refund &amp; Cancellation Policy</Link></li>
              <li><Link to="/disclaimer" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">Disclaimer</Link></li>
              <li><Link to="/cookies" className="inline-block hover:text-white hover:underline underline-offset-4 transition-colors">Cookie Policy</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-9 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#A5C5DA]">
          <span>© {new Date().getFullYear()} PrepLens. All rights reserved.</span>
          <a
            href="mailto:preplens.in@gmail.com"
            className="hover:text-white transition-colors font-medium"
          >
            Official Desk: preplens.in@gmail.com
          </a>
        </div>
      </div>
    </footer>
  )
}
