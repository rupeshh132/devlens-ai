import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { Link } from "react-router-dom";
import { AuthLayout } from "@/layouts/AuthLayout";
import { AlertCircle, CheckCircle2 } from "lucide-react";

const forgotPasswordSchema = z.object({
  email: z.string().min(1, "Email is required").email("Invalid email address"),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPassword() {
  const [error, setError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    document.title = "Forgot Password | PrepLens";
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (data: ForgotPasswordFormValues) => {
    setError("");
    setIsSuccess(false);
    setIsLoading(true);
    try {
      await api.post("/auth/forgot-password", { email: data.email.trim() });
      setIsSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to send reset link. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="space-y-4">
        <div className="text-center">
          <h1 className="text-2xl sm:text-[26px] font-bold text-[#16325C] tracking-tight">
            Forgot password
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Enter your email address and we&apos;ll send you a reset link.
          </p>
        </div>

        {isSuccess ? (
          <Alert variant="success" className="rounded-md">
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>Reset link sent</AlertTitle>
            <AlertDescription className="text-xs leading-5">
              If an account exists with that email, a password reset link has been sent.
            </AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
              />
              {errors.email && (
                <p className="text-[11px] font-medium text-destructive">{errors.email.message}</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 rounded-full font-bold text-sm bg-brand-coral hover:bg-[#e55d4b] text-white shadow-[0_8px_20px_rgba(240,110,93,0.28)] cursor-pointer transition-all"
            >
              {isLoading && <Spinner className="mr-2 h-4 w-4" />}
              {isLoading ? "Sending link..." : "Send Reset Link"}
            </Button>
          </form>
        )}

        <p className="text-center text-xs text-slate-500 pt-1">
          Remember your password?{" "}
          <Link to="/login" className="font-bold text-[#16325C] hover:text-brand-coral hover:underline">
            Back to login
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
