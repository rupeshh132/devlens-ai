import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { PasswordInput } from '@/components/ui/password-input';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';

const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number')
      .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [error, setError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  // eslint-disable-next-line react-hooks/incompatible-library
  const passwordValue = watch('password');

  useEffect(() => {
    document.title = 'Reset Password | PrepLens';
  }, []);

  useEffect(() => {
    if (!token) {
      setError('Invalid or missing reset link. Please request a fresh password reset email.');
    }
  }, [token]);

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

  const onSubmit = async (data: ResetPasswordFormValues) => {
    if (!token) {
      setError('Invalid or missing reset link.');
      return;
    }

    setError('');
    setIsSuccess(false);
    setIsLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword: data.password });
      setIsSuccess(true);
      setTimeout(() => navigate('/login'), 1800);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          'Failed to reset password. The reset link may be invalid or expired.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const getStrengthColor = () => {
    if (passwordStrength <= 20) return 'bg-destructive';
    if (passwordStrength <= 60) return 'bg-amber-500';
    if (passwordStrength <= 80) return 'bg-blue-500';
    return 'bg-emerald-500';
  };

  return (
    <AuthLayout>
      <div className="space-y-4">
        <div className="text-center">
          <h1 className="text-2xl sm:text-[26px] font-bold text-[#16325C] tracking-tight">
            Reset password
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create a strong new password for your Developer account.
          </p>
        </div>

        {isSuccess ? (
          <Alert variant="success" className="rounded-md">
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>Password updated</AlertTitle>
            <AlertDescription className="text-xs leading-5">
              Your password has been reset successfully. Redirecting you to Developer Login...
            </AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            {error && (
              <Alert variant="error" className="rounded-md">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs font-medium leading-5">{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-1">
              <Label
                htmlFor="password"
                className={`text-xs font-medium ${errors.password ? 'text-destructive' : 'text-slate-600'}`}
              >
                New Password
              </Label>
              <PasswordInput
                id="password"
                placeholder="Min 8 chars, upper, lower, digit & symbol"
                autoComplete="new-password"
                disabled={isLoading || !token}
                {...register('password')}
                className={`h-10 rounded-xl bg-white border-slate-200 text-sm text-[#16325C] placeholder:text-slate-400 focus-visible:ring-[#16325C]/20 focus-visible:border-[#16325C] ${
                  errors.password ? 'border-destructive focus-visible:ring-destructive' : ''
                }`}
              />
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mt-1.5">
                <div
                  className={`h-full transition-all duration-300 ${getStrengthColor()}`}
                  style={{ width: `${passwordStrength}%` }}
                />
              </div>
              {errors.password && (
                <p className="text-[11px] font-medium text-destructive">{errors.password.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <Label
                htmlFor="confirmPassword"
                className={`text-xs font-medium ${errors.confirmPassword ? 'text-destructive' : 'text-slate-600'}`}
              >
                Confirm New Password
              </Label>
              <PasswordInput
                id="confirmPassword"
                placeholder="Re-enter your new password"
                autoComplete="new-password"
                disabled={isLoading || !token}
                {...register('confirmPassword')}
                className={`h-10 rounded-xl bg-white border-slate-200 text-sm text-[#16325C] placeholder:text-slate-400 focus-visible:ring-[#16325C]/20 focus-visible:border-[#16325C] ${
                  errors.confirmPassword ? 'border-destructive focus-visible:ring-destructive' : ''
                }`}
              />
              {errors.confirmPassword && (
                <p className="text-[11px] font-medium text-destructive">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isLoading || !token}
              className="w-full h-11 rounded-full font-bold text-sm bg-brand-coral hover:bg-[#e55d4b] text-white shadow-[0_8px_20px_rgba(240,110,93,0.28)] cursor-pointer transition-all"
            >
              {isLoading && <Spinner className="mr-2 h-4 w-4" />}
              {isLoading ? 'Updating password...' : 'Update Password'}
            </Button>
          </form>
        )}

        <div className="text-center space-y-1.5 pt-1 text-xs text-slate-500">
          {!token && (
            <p>
              <Link to="/forgot-password" className="font-bold text-brand-coral hover:underline">
                Request a new reset link →
              </Link>
            </p>
          )}
          <p>
            Remember your password?{' '}
            <Link to="/login" className="font-bold text-[#16325C] hover:text-brand-coral hover:underline">
              Back to Developer Login
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}
