import { useState } from 'react';
import {
  AlertCircle,
  Check,
  LoaderCircleIcon,
  MoveLeft,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/providers/auth';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ResetPasswordPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { requestPasswordReset } = useAuth();

  const isClassic = pathname.includes('/auth/classic');
  const authBase = isClassic ? '/auth/classic' : '/auth';

  const [email, setEmail] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [fieldError, setFieldError] = useState(null);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !EMAIL_RE.test(email.trim())) {
      setFieldError('Please enter a valid email address.');
      return;
    }
    setFieldError(null);

    try {
      setIsProcessing(true);
      setError(null);
      await requestPasswordReset(email.trim());
      setSuccessMessage(
        `Password reset link sent to ${email.trim()}! Please check your inbox and spam folder.`,
      );
      setTimeout(() => {
        navigate(
          `${authBase}/reset-password/check-email?email=${encodeURIComponent(email.trim())}`,
        );
      }, 1200);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Error: ${err.message}. Please ensure your email is correct and try again.`
          : 'An unexpected error occurred. Please try again or contact support.',
      );
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <div className="max-w-md mx-auto">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Reset Password</h1>
          <p className="text-sm text-muted-foreground">
            Enter your email to receive a password reset link
          </p>
        </div>

        {error && (
          <Alert variant="destructive" appearance="light">
            <AlertIcon>
              <AlertCircle className="h-4 w-4" />
            </AlertIcon>
            <AlertTitle>{error}</AlertTitle>
          </Alert>
        )}

        {successMessage && (
          <Alert appearance="light">
            <AlertIcon>
              <Check className="h-4 w-4 text-green-500" />
            </AlertIcon>
            <AlertTitle>{successMessage}</AlertTitle>
          </Alert>
        )}

        <div className="space-y-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="reset-email">Email</Label>
            <Input
              id="reset-email"
              placeholder="your.email@example.com"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldError)}
            />
            {fieldError && (
              <p className="text-xs text-destructive">{fieldError}</p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={isProcessing}>
            {isProcessing ? (
              <span className="flex items-center gap-2">
                <LoaderCircleIcon className="h-4 w-4 animate-spin" /> Sending
                Link...
              </span>
            ) : (
              'Send Reset Link'
            )}
          </Button>
        </div>

        <div className="text-center text-sm">
          <Link
            to={`${authBase}/signin`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-accent-foreground hover:underline hover:underline-offset-2"
          >
            <MoveLeft className="size-3.5 opacity-70" /> Back to Sign In
          </Link>
        </div>
      </form>
    </div>
  );
}
