import { Link } from "react-router-dom";
import { Code2, GraduationCap } from "lucide-react";

interface AuthPortalSwitcherProps {
  mode: "login" | "register";
}

/** Compact role pill header letting visitors switch cleanly between Developer & Student auth. */
export function AuthPortalSwitcher({ mode }: AuthPortalSwitcherProps) {
  const studentHref = mode === "login" ? "/learn/login" : "/learn/register";
  const studentLabel = mode === "login" ? "Student Login" : "Join as Student";

  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#F4F7FA] border border-[#DCE5EC] p-1.5 mb-5">
      <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#16325C] text-white px-3 py-1.5 text-xs font-bold shadow-2xs">
        <Code2 className="w-3.5 h-3.5 text-brand-coral shrink-0" />
        <span>Developer Portal</span>
      </div>
      <Link
        to={studentHref}
        className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-[#16325C] hover:bg-white transition-colors"
      >
        <GraduationCap className="w-3.5 h-3.5 text-[#4A7B9D] shrink-0" />
        <span>{studentLabel} →</span>
      </Link>
    </div>
  );
}
