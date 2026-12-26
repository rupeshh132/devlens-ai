import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { SocialAuthButtons } from "@/features/auth/components/SocialAuthButtons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { PasswordInput } from "@/components/ui/password-input";
import { AuthLayout } from "@/layouts/AuthLayout";
import { TurnstileWidget, isTurnstileConfigured } from "@/components/security/TurnstileWidget";

const REMEMBERED_EMAIL_KEY = "preplens_remembered_dev_email";

const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function readRememberedEmail(): string {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) || "";
  } catch {
    return "";
  }
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const initialEmail = readRememberedEmail();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: initialEmail,
      password: "",
      rememberMe: Boolean(initialEmail),
    },
  });

  const rememberMe = watch("rememberMe");

  const onSubmit = async (data: LoginFormValues) => {
    if (isTurnstileConfigured && !turnstileToken) {
      setError("Please complete the security verification check.");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      const cleanEmail = data.email.trim();
      await login({
        email: cleanEmail,
        password: data.password,
        turnstileToken: turnstileToken || undefined,
      });

      try {
        if (data.rememberMe) {
          localStorage.setItem(REMEMBERED_EMAIL_KEY, cleanEmail);
        } else {
          localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }
      } catch {
        // ignore storage restrictions
      }

      const fromState = location.state?.from;
      const from = fromState?.pathname
        ? `${fromState.pathname}${fromState.search || ""}`
        : "/dashboard";
      navigate(from, { replace: true });
    } catch (err: unknown) {
      setTurnstileReset((k) => k + 1);
      const e = err as {
        isAxiosError?: boolean;
        response?: { data?: { message?: string }; status?: number };
      };
      if (e.isAxiosError && e.response?.data?.message) {
        setError(e.response.data.message);
      } else if (e.response?.status === 401) {
        setError("Invalid email or password.");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred during login.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="space-y-4">
        <div className="text-center">
          <h1 className="text-2xl sm:text-[26px] font-bold text-[#16325C] tracking-tight">
            Developer Login
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Preparing for CBSE, JEE or NEET?{" "}
            <Link to="/learn/login" className="font-semibold text-[#16325C] hover:text-brand-coral underline underline-offset-2">
              Student Login
            </Link>
          </p>
        </div>

        <SocialAuthButtons
          mode="login"
          layout="stacked"
          disabled={isLoading}
          onError={setError}
        />

        <div className="relative py-0.5">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-3 text-slate-400 font-medium">Or</span>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          {error && (
            <Alert variant="error" className="rounded-md">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs font-medium leading-5">{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1">
            <Label
              htmlFor="email"
              className={`text-xs font-medium ${
                errors.email ? "text-destructive" : "text-slate-600"
              }`}
            >
              Email Address
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter your email address"
              autoComplete="email"
              disabled={isLoading}
              {...register("email")}
              className={`h-10 rounded-xl bg-white border-slate-200 text-sm text-[#16325C] placeholder:text-slate-400 focus-visible:ring-[#16325C]/20 focus-visible:border-[#16325C] ${
                errors.email ? "border-destructive focus-visible:ring-destructive" : ""
              }`}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "email-error" : undefined}
            />
            {errors.email && (
              <p id="email-error" className="text-[11px] font-medium text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="password"
                className={`text-xs font-medium ${
                  errors.password ? "text-destructive" : "text-slate-600"
                }`}
              >
                Password
              </Label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-brand-coral hover:text-[#16325C] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-coral/40 rounded px-1"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              disabled={isLoading}
              {...register("password")}
              className={`h-10 rounded-xl bg-white border-slate-200 text-sm text-[#16325C] placeholder:text-slate-400 focus-visible:ring-[#16325C]/20 focus-visible:border-[#16325C] ${
                errors.password ? "border-destructive focus-visible:ring-destructive" : ""
              }`}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : undefined}
            />
            {errors.password && (
              <p id="password-error" className="text-[11px] font-medium text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="rememberMe"
              checked={rememberMe}
              disabled={isLoading}
              onCheckedChange={(checked) => setValue("rememberMe", checked === true)}
            />
            <Label
              htmlFor="rememberMe"
              className="text-xs font-medium text-slate-600 cursor-pointer select-none"
            >
              Remember my email on this device
            </Label>
          </div>

          <TurnstileWidget onTokenChange={setTurnstileToken} resetTrigger={turnstileReset} />

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 rounded-full font-bold text-sm bg-brand-coral hover:bg-[#e55d4b] text-white shadow-[0_8px_20px_rgba(240,110,93,0.28)] cursor-pointer transition-all"
          >
            {isLoading && <Spinner className="mr-2 h-4 w-4" />}
            {isLoading ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <p className="text-center text-xs text-slate-500 pt-1">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="font-bold text-[#16325C] hover:text-brand-coral hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
