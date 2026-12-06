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
      setError(`Authentication failed: ${errorParam}`);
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
      <div className="space-y-4 text-center">
        <div className="flex justify-center">
          <XCircle className="h-11 w-11 text-destructive" strokeWidth={1.5} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#16325C] tracking-tight mb-1">
            Authentication Failed
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            {error || "An unexpected error occurred during authentication."}
          </p>
        </div>

        <Button
          onClick={() => navigate(portal === "student" ? "/learn/login" : "/login")}
          className="w-full h-11 rounded-full font-bold text-sm bg-brand-coral hover:bg-[#e55d4b] text-white shadow-[0_8px_20px_rgba(240,110,93,0.28)] cursor-pointer transition-all"
        >
          {portal === "student" ? "Back to Student Login" : "Back to Developer Login"}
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
