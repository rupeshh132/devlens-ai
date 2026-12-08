import { Button } from "@/components/ui/button";

interface SocialAuthButtonsProps {
  mode: "login" | "register";
  portal?: "dev" | "student";
  examGoal?: string;
  referralCode?: string;
  showGitHub?: boolean;
  layout?: "stacked" | "grid";
  disabled?: boolean;
  onError?: (message: string) => void;
}

function getBackendOrigin(): string {
  const rawApiUrl = (import.meta.env.VITE_API_URL || "").trim();
  const apiBase = rawApiUrl || "http://localhost:8081/api/v1";
  return apiBase.replace(/\/api\/v1\/?$/, "");
}

/** Outlined Google + GitHub OAuth2 trigger bar styled to match PrepLens Navy/Coral split cards. */
export function SocialAuthButtons({
  mode,
  portal = "dev",
  examGoal,
  referralCode,
  showGitHub,
  layout = "stacked",
  disabled,
  onError,
}: SocialAuthButtonsProps) {
  const shouldShowGitHub = showGitHub ?? portal !== "student";

  const launchProvider = (provider: "google" | "github") => {
    const backendBase = getBackendOrigin();
    if (!backendBase) {
      onError?.("Authentication backend endpoint is not configured.");
      return;
    }

    const params = new URLSearchParams();
    params.set("portal", portal === "student" ? "learn" : "dev");
    if (portal === "student" && examGoal && examGoal.trim()) {
      params.set("goal", examGoal.trim());
    }
    if (portal === "student" && referralCode && referralCode.trim()) {
      params.set("ref", referralCode.trim());
    }

    window.location.href = `${backendBase}/oauth2/authorization/${provider}?${params.toString()}`;
  };

  const googleLabel =
    layout === "grid"
      ? "Google"
      : mode === "register"
        ? "Create account with Google"
        : "Sign in with Google";
  const githubLabel =
    layout === "grid"
      ? "GitHub"
      : mode === "register"
        ? "Continue with GitHub"
        : "Sign in with GitHub";

  return (
    <div className={shouldShowGitHub && layout === "grid" ? "grid grid-cols-2 gap-2.5" : "space-y-2"}>
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() => launchProvider("google")}
        aria-label={mode === "register" ? "Create account with Google" : "Sign in with Google"}
        className="w-full min-h-[44px] h-11 sm:h-10 rounded-xl bg-white hover:bg-[#F4F7FA] border-slate-200 hover:border-[#16325C]/30 text-[#16325C] font-semibold text-xs sm:text-[13px] shadow-none cursor-pointer transition-colors"
      >
        <svg viewBox="0 0 24 24" className="mr-2 h-4 w-4 shrink-0" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.04 21.15 7.2 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.03 14.02c-.25-.73-.39-1.51-.39-2.32s.14-1.59.39-2.32V6.24H1.03C.37 7.56 0 9.04 0 10.7s.37 3.14 1.03 4.46l4-1.14z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.2 0 3.04 2.85 1.03 6.24l4 3.14c.98-2.94 3.73-4.63 6.97-4.63z"
          />
        </svg>
        <span>{googleLabel}</span>
      </Button>

      {shouldShowGitHub && (
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => launchProvider("github")}
          aria-label={mode === "register" ? "Create account with GitHub" : "Sign in with GitHub"}
          className="w-full min-h-[44px] h-11 sm:h-10 rounded-xl bg-white hover:bg-[#F4F7FA] border-slate-200 hover:border-[#16325C]/30 text-[#16325C] font-semibold text-xs sm:text-[13px] shadow-none cursor-pointer transition-colors"
        >
          <svg
            role="img"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
            className="mr-2 h-4 w-4 shrink-0"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
          </svg>
          <span>{githubLabel}</span>
        </Button>
      )}
    </div>
  );
}
