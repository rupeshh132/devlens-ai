import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2 } from "lucide-react";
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
import { api } from "@/lib/api";
import { TurnstileWidget, isTurnstileConfigured } from "@/components/security/TurnstileWidget";

const registerSchema = z
  .object({
    fullName: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().min(1, "Email is required").email("Invalid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/[0-9]/, "Password must contain at least one number")
      .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    otp: z.string().length(6, "OTP must be exactly 6 digits"),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: "You must accept the terms and conditions",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function Register() {
  const { register: registerAuth } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      otp: "",
      acceptTerms: false,
    },
  });

  const passwordValue = watch("password");
  const emailValue = watch("email");

  useEffect(() => {
    if (!passwordValue) {
      setPasswordStrength(0);
      return;
    }
    let strength = 0;
    if (passwordValue.length >= 8) strength += 20;
    if (/[A-Z]/.test(passwordValue)) strength += 20;
    if (/[a-z]/.test(passwordValue)) strength += 20;
    if (/[0-9]/.test(passwordValue)) strength += 20;
    if (/[^A-Za-z0-9]/.test(passwordValue)) strength += 20;
    setPasswordStrength(strength);
  }, [passwordValue]);

  const handleSendOtp = async () => {
    const isEmailValid = await trigger("email");
    if (!isEmailValid) return;
    if (isTurnstileConfigured && !turnstileToken) {
      setError("Please complete the security verification check before requesting OTP.");
      return;
    }

    setError("");
    setIsSendingOtp(true);
    try {
      const cleanEmail = emailValue.trim();
      const res = await api.post(
        "/auth/request-otp",
        { email: cleanEmail },
        { headers: turnstileToken ? { "X-Turnstile-Token": turnstileToken } : undefined }
      );
      setOtpSent(true);
      const devOtp = res.data?.data?.otp || res.data?.otp;
      if (devOtp) {
        setValue("otp", devOtp);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to send OTP. Please try again.");
    } finally {
      setIsSendingOtp(false);
      setTurnstileReset((k) => k + 1);
    }
  };

  const onSubmit = async (data: RegisterFormValues) => {
    if (!otpSent && !data.otp) {
      setError("Please click 'Send OTP' next to your email first.");
      return;
    }
    if (isTurnstileConfigured && !turnstileToken) {
      setError("Please complete the security verification check.");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      await registerAuth({
        fullName: data.fullName.trim(),
        email: data.email.trim(),
        password: data.password,
        otp: data.otp.trim(),
        turnstileToken: turnstileToken || undefined,
      });
      navigate("/dashboard");
    } catch (err: unknown) {
      setTurnstileReset((k) => k + 1);
      const e = err as {
        isAxiosError?: boolean;
        response?: { data?: { message?: string }; status?: number };
      };
      if (e.isAxiosError && e.response?.data?.message) {
        setError(e.response.data.message);
      } else if (e.response?.status === 409) {
        setError("Email already exists.");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred during registration.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const getStrengthColor = () => {
    if (passwordStrength <= 20) return "bg-destructive";
    if (passwordStrength <= 60) return "bg-amber-500";
    if (passwordStrength <= 80) return "bg-blue-500";
    return "bg-emerald-500";
  };

  return (
    <AuthLayout>
      <div className="space-y-3.5">
        <div className="text-center">
          <h1 className="text-2xl sm:text-[26px] font-bold text-[#16325C] tracking-tight">
            Create an account
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Preparing for Class 9–12, JEE or NEET?{" "}
            <Link to="/learn/register" className="font-semibold text-[#16325C] hover:text-brand-coral underline underline-offset-2">
              Join as Student
            </Link>
          </p>
        </div>

        <SocialAuthButtons
          mode="register"
          layout="grid"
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

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-2.5">
          {error && (
            <Alert variant="error" className="rounded-md">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs font-medium leading-5">{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1">
            <Label
              htmlFor="email"
              className={`text-xs font-medium ${errors.email ? "text-destructive" : "text-slate-600"}`}
            >
              Email Address
            </Label>
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email address"
                  autoComplete="email"
                  disabled={isLoading || otpSent}
                  {...register("email")}
                  className={`h-9 rounded-xl bg-white border-slate-200 text-sm text-[#16325C] placeholder:text-slate-400 focus-visible:ring-[#16325C]/20 focus-visible:border-[#16325C] ${
                    errors.email ? "border-destructive focus-visible:ring-destructive" : ""
                  }`}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                className="h-9 px-3 rounded-xl border-slate-200 bg-[#F4F7FA] hover:bg-[#EAF1F6] text-[#16325C] font-bold text-xs whitespace-nowrap cursor-pointer"
                disabled={isSendingOtp || isLoading || !emailValue}
                onClick={handleSendOtp}
              >
                {isSendingOtp ? <Spinner className="h-3.5 w-3.5" /> : otpSent ? "Resend" : "Send OTP"}
              </Button>
            </div>
            {errors.email && (
              <p className="text-[11px] font-medium text-destructive">{errors.email.message}</p>
            )}
          </div>

          {otpSent && (
            <div className="space-y-1">
              <Label
                htmlFor="otp"
                className={`text-xs font-medium ${errors.otp ? "text-destructive" : "text-emerald-700"}`}
              >
                OTP Code
              </Label>
              <Input
                id="otp"
                placeholder="Enter 6-digit OTP"
                disabled={isLoading}
                {...register("otp")}
                className={`h-9 rounded-xl font-mono tracking-widest bg-white text-sm ${
                  errors.otp
                    ? "border-destructive focus-visible:ring-destructive"
                    : "border-emerald-300 focus-visible:ring-emerald-500"
                }`}
              />
              {errors.otp ? (
                <p className="text-[11px] font-medium text-destructive">{errors.otp.message}</p>
              ) : (
                <p className="text-[11px] text-emerald-700 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> OTP sent to your email!
                </p>
              )}
            </div>
          )}

          <div className="space-y-1">
            <Label
              htmlFor="fullName"
              className={`text-xs font-medium ${errors.fullName ? "text-destructive" : "text-slate-600"}`}
            >
              Full Name
            </Label>
            <Input
              id="fullName"
              placeholder="Enter your full name"
              autoComplete="name"
              disabled={isLoading}
              {...register("fullName")}
              className={`h-9 rounded-xl bg-white border-slate-200 text-sm text-[#16325C] placeholder:text-slate-400 focus-visible:ring-[#16325C]/20 focus-visible:border-[#16325C] ${
                errors.fullName ? "border-destructive focus-visible:ring-destructive" : ""
              }`}
            />
            {errors.fullName && (
              <p className="text-[11px] font-medium text-destructive">{errors.fullName.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <Label
                htmlFor="password"
                className={`text-xs font-medium ${errors.password ? "text-destructive" : "text-slate-600"}`}
              >
                Password
              </Label>
              <PasswordInput
                id="password"
                placeholder="Create password"
                autoComplete="new-password"
                disabled={isLoading}
                {...register("password")}
                className={`h-9 rounded-xl bg-white border-slate-200 text-sm text-[#16325C] placeholder:text-slate-400 focus-visible:ring-[#16325C]/20 focus-visible:border-[#16325C] ${
                  errors.password ? "border-destructive focus-visible:ring-destructive" : ""
                }`}
              />
            </div>

            <div className="space-y-1">
              <Label
                htmlFor="confirmPassword"
                className={`text-xs font-medium ${
                  errors.confirmPassword ? "text-destructive" : "text-slate-600"
                }`}
              >
                Confirm Password
              </Label>
              <PasswordInput
                id="confirmPassword"
                placeholder="Confirm password"
                autoComplete="new-password"
                disabled={isLoading}
                {...register("confirmPassword")}
                className={`h-9 rounded-xl bg-white border-slate-200 text-sm text-[#16325C] placeholder:text-slate-400 focus-visible:ring-[#16325C]/20 focus-visible:border-[#16325C] ${
                  errors.confirmPassword ? "border-destructive focus-visible:ring-destructive" : ""
                }`}
              />
            </div>
          </div>

          <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${getStrengthColor()}`}
              style={{ width: `${passwordStrength}%` }}
            />
          </div>
          {(errors.password || errors.confirmPassword) && (
            <p className="text-[11px] font-medium text-destructive">
              {errors.password?.message || errors.confirmPassword?.message}
            </p>
          )}

          <div className="flex items-start space-x-2 pt-0.5">
            <Checkbox
              id="acceptTerms"
              disabled={isLoading}
              onCheckedChange={(checked) =>
                setValue("acceptTerms", checked === true, { shouldValidate: true })
              }
              className="mt-0.5"
            />
            <div className="grid gap-0.5 leading-none">
              <Label
                htmlFor="acceptTerms"
                className={`text-xs font-medium cursor-pointer ${
                  errors.acceptTerms ? "text-destructive" : "text-slate-600"
                }`}
              >
                I accept the terms and conditions
              </Label>
              {errors.acceptTerms && (
                <p className="text-[11px] text-destructive">{errors.acceptTerms.message}</p>
              )}
            </div>
          </div>

          <TurnstileWidget onTokenChange={setTurnstileToken} resetTrigger={turnstileReset} />

          <Button
            type="submit"
            disabled={isLoading || !otpSent}
            className="w-full h-10 rounded-full font-bold text-sm bg-brand-coral hover:bg-[#e55d4b] text-white shadow-[0_8px_20px_rgba(240,110,93,0.28)] cursor-pointer transition-all"
          >
            {isLoading && <Spinner className="mr-2 h-4 w-4" />}
            {isLoading ? "Creating account..." : "Create an account"}
          </Button>
        </form>

        <p className="text-center text-xs text-slate-500 pt-0.5">
          Already have an account?{" "}
          <Link to="/login" className="font-bold text-[#16325C] hover:text-brand-coral hover:underline">
            Login
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
