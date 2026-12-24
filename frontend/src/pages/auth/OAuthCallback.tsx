import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LoadingOverlay } from "@/components/layout/LoadingOverlay";
import { Button } from "@/components/ui/button";
import { XCircle } from "lucide-react";
import { AuthLayout } from "@/layouts/AuthLayout";
import {
  clearAllAuthSessionStorage,
  learnApi,
  resolveLearnSubscriptionStatus,
  syncLearnSubscriptionStorage,
} from "@/lib/learn-api";
import { getStreakData } from "@/lib/lockerStorage";

export function OAuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const portal = searchParams.get("portal") === "learn" ? "student" : "developer";
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const token = searchParams.get("token");
    const errorParam = searchParams.get("error");
    const isLearnPortal = searchParams.get("portal") === "learn";

    if (errorParam) {
      setIsLoading(false);
      if (errorParam === "access_denied") {
        setError("You cancelled the sign-in request. You can try again whenever you're ready.");
      } else if (
        errorParam === "oauth_failed" ||
        errorParam.includes("org.springframework") ||
        errorParam.includes("[")
      ) {
        setError("We couldn't complete your sign-in with this provider right now. Please try again or sign in with Google / email.");
      } else {
        setError(errorParam);
      }
      return;
    }

    if (!token) {
      setIsLoading(false);
      setError("No authorization token found in the request.");
      return;
    }

    const completeLogin = async () => {
      try {
        clearAllAuthSessionStorage();

        if (isLearnPortal) {
          localStorage.setItem("learn_token", token);
          try {
            const response = await learnApi.get("/auth/me", {
              headers: { Authorization: `Bearer ${token}` },
            });
            const { examGoal, fullName, email } = response.data || {};
            if (examGoal) localStorage.setItem("learn_exam_goal", examGoal);
            syncLearnSubscriptionStorage(resolveLearnSubscriptionStatus(response.data));
            if (fullName) localStorage.setItem("learn_user_name", fullName);
            if (email) localStorage.setItem("learn_user_email", email);
          } catch {
            // Even if profile hydration lags, learn_token is valid for protected routes
          }

          const freshStreak = getStreakData();
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("preplens_streak_updated", { detail: freshStreak }));
          }

          if (!cancelled) {
            window.location.href = "/learn/plan";
          }
          return;
        }

        localStorage.setItem("preplens_access_token", token);
        if (!cancelled) {
          window.location.href = "/dashboard";
        }
      } catch {
        if (!cancelled) {
          setIsLoading(false);
          setError("Failed to authenticate with provider. Please try again.");
        }
      }
    };

    completeLogin();

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  if (isLoading) {
    return <LoadingOverlay message="Completing sign-in..." fullscreen />;
  }

  return (
    <AuthLayout portal={portal}>
      <div className="space-y-5 text-center py-2">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 border border-rose-200/80 shadow-sm">
          <XCircle className="h-7 w-7 text-brand-coral" strokeWidth={1.75} />
        </div>
        <div className="space-y-2">
          <span className="inline-flex items-center rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-rose-700 border border-rose-200/70">
            Sign-In Interrupted
          </span>
          <h1 className="text-2xl font-bold text-[#16325C] tracking-tight">
            Couldn&apos;t Complete Sign-In
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
            {error || "Something went wrong while connecting your account. Please try again."}
          </p>
        </div>

        <Button
          onClick={() => navigate(portal === "student" ? "/learn/login" : "/login")}
          className="w-full h-11 rounded-full font-bold text-sm bg-brand-coral hover:bg-[#e55d4b] text-white shadow-[0_8px_20px_rgba(240,110,93,0.28)] cursor-pointer transition-all"
        >
          {portal === "student" ? "Try Again — Student Login" : "Try Again — Developer Login"}
        </Button>

        <p className="text-center text-xs text-slate-500 pt-1">
          Having trouble?{" "}
          <Link to="/faq" className="font-bold text-[#16325C] hover:text-brand-coral hover:underline">
            Visit Support &amp; FAQ
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
