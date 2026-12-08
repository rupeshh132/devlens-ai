import { Link, Outlet } from "react-router-dom";
import type { ReactNode } from "react";
import { ArrowLeft, BookOpen, Code2, GraduationCap, HelpCircle, Home, Layers } from "lucide-react";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary";
import { AuthBrandIllustration } from "@/features/auth/components/AuthBrandIllustration";
import { LearnAuthIllustration } from "@/features/auth/components/LearnAuthIllustration";

interface AuthLayoutProps {
  children?: ReactNode;
  portal?: "developer" | "student";
}

export function AuthLayout({ children, portal = "developer" }: AuthLayoutProps) {
  const isStudent = portal === "student";
  const switchHref = isStudent ? "/login" : "/learn/login";
  const switchLabel = isStudent ? "Developer Login" : "Student Login";

  return (
    <ErrorBoundary>
      <div className="min-h-[100dvh] w-full bg-gradient-to-br from-[#EEF2F7] via-[#F4F7FA] to-[#E4ECF5] flex items-center justify-center p-2.5 sm:p-4 lg:p-5">
        {/* Floating Rounded Tablet Split Container (Viewport-Safe Fit) */}
        <div className="relative w-full max-w-[980px] rounded-2xl sm:rounded-[26px] border-2 sm:border-[3px] border-[#16325C] bg-white shadow-[0_24px_64px_rgba(22,50,92,0.16)] overflow-hidden grid lg:grid-cols-2 lg:min-h-[580px]">
          {/* Subtle Top Tablet Notch Accent (Desktop) */}
          <div
            className="hidden lg:block absolute top-0 left-1/2 -translate-x-1/2 w-24 h-2.5 bg-[#16325C] rounded-b-xl z-20 pointer-events-none"
            aria-hidden="true"
          />

          {/* Left Half: Hand-Crafted Figma Vector Showcase */}
          <aside
            className={`hidden lg:flex flex-col justify-between relative px-6 py-5 overflow-hidden ${
              isStudent
                ? "bg-gradient-to-br from-[#132E5B] via-[#1C427B] to-[#29599B]"
                : "bg-gradient-to-br from-[#0F2344] via-[#16325C] to-[#1F3A70]"
            }`}
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage: "radial-gradient(#8DB4C9 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }}
              aria-hidden="true"
            />

            <div className="relative z-10 flex items-center justify-between gap-2">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 px-3 py-1 text-xs font-semibold text-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Home
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8DB4C9]">
                {isStudent ? "PrepLens Learn" : "PrepLens Studio"}
              </span>
            </div>

            <div className="relative z-10 my-auto pt-2">
              {isStudent ? <LearnAuthIllustration /> : <AuthBrandIllustration />}
            </div>
          </aside>

          {/* Right Half: Minimalist Pure-White Form Surface */}
          <div className="flex flex-col justify-between bg-white px-4 py-4 sm:px-8 sm:py-6">
            {/* Mobile-only Quick Top Navigation */}
            <div className="flex lg:hidden items-center justify-between gap-2 mb-2.5 pb-2 border-b border-slate-100">
              <Link to="/" className="inline-flex items-center gap-1.5 min-h-[44px] px-1 text-xs font-bold text-[#16325C]">
                <ArrowLeft className="w-3.5 h-3.5" />
                Home
              </Link>
              <Link
                to={switchHref}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-1 text-xs font-bold text-[#4A7B9D] hover:text-[#16325C]"
              >
                {isStudent ? <Code2 className="w-3.5 h-3.5" /> : <GraduationCap className="w-3.5 h-3.5" />}
                {switchLabel}
              </Link>
            </div>

            {/* Centered Brand Mark + Dynamic Form Slot */}
            <div className="my-auto w-full max-w-[380px] mx-auto">
              <div className="flex justify-center mb-2">
                <Link
                  to="/"
                  title="Go to PrepLens Home"
                  aria-label="PrepLens Home"
                  className="w-10 h-10 rounded-full overflow-hidden border-2 border-[#16325C]/15 ring-4 ring-[#F4F7FA] shadow-xs bg-white transition-transform duration-200 hover:scale-105"
                >
                  <img
                    src="/preplens-logo.jpg"
                    alt="PrepLens Logo"
                    className="w-full h-full object-cover rounded-full"
                  />
                </Link>
              </div>

              {children || <Outlet />}
            </div>

            {/* Subtle Bottom Quick-Link Icon Row */}
            <div className="mt-4 pt-2 border-t border-slate-100 flex items-center justify-center gap-2 sm:gap-5 text-slate-400">
              <Link
                to="/"
                title="PrepLens Home"
                aria-label="PrepLens Home"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 hover:text-[#16325C] transition-colors"
              >
                <Home className="w-4 h-4" />
              </Link>
              <Link
                to={isStudent ? "/login" : "/learn/login"}
                title={isStudent ? "Developer Login" : "Student Login (PrepLens Learn)"}
                aria-label={isStudent ? "Developer Login" : "Student Login"}
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 hover:text-[#16325C] transition-colors"
              >
                {isStudent ? <Code2 className="w-4 h-4" /> : <GraduationCap className="w-4 h-4" />}
              </Link>
              <Link
                to="/courses"
                title="12 Developer Career Tracks"
                aria-label="Developer Career Tracks"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 hover:text-[#16325C] transition-colors"
              >
                <Layers className="w-4 h-4" />
              </Link>
              <Link
                to="/learn/pyq"
                title="Smart PYQs Vault"
                aria-label="Smart PYQs Vault"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 hover:text-[#16325C] transition-colors"
              >
                <BookOpen className="w-4 h-4" />
              </Link>
              <Link
                to="/faq"
                title="Help & FAQ"
                aria-label="Help and FAQ"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 hover:text-brand-coral transition-colors"
              >
                <HelpCircle className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
