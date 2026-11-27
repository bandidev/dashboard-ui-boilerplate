import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  LoaderCircleIcon,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/providers/auth';

export function ChangePasswordPage() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const { resetPassword } = useAuth();

  const isClassic = pathname.includes('/auth/classic');
  const authBase = isClassic ? '/auth/classic' : '/auth';

  const token =
    searchParams.get('token') ||
    searchParams.get('code') ||
    searchParams.get('token_hash');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const validate = () => {
    const next = {};
    if (password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    } else if (!/[A-Z]/.test(password)) {
      next.password = 'Password must contain at least one uppercase letter.';
    } else if (!/[0-9]/.test(password)) {
      next.password = 'Password must contain at least one number.';
    }
    if (!confirmPassword) {
      next.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      next.confirmPassword = "Passwords don't match";
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    try {
      setIsProcessing(true);
      setError(null);
      await resetPassword(password, token);
      setSuccessMessage('Password changed successfully!');
      setTimeout(() => {
        navigate(`${authBase}/reset-password/changed`);
      }, 1200);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred. Please try again.',
      );
    } finally {
      setIsProcessing(false);
    }
  }

  if (!token) {
    return (
      <div className="max-w-md mx-auto space-y-5">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Reset Password</h1>
          <p className="text-sm text-muted-foreground">
            You need a valid reset link to change your password
          </p>
        </div>

        <div className="bg-muted/50 p-4 rounded-lg border border-border">
          <h3 className="font-medium mb-2">How to reset your password:</h3>
          <ol className="list-decimal ms-4 text-sm space-y-1 text-muted-foreground">
            <li>Request a password reset link via email</li>
            <li>Check your email inbox and spam folder</li>
            <li>Click the reset link in the email you receive</li>
            <li>Create a new password on the page that opens</li>
          </ol>
        </div>

        <Button asChild className="w-full">
          <Link to={`${authBase}/reset-password`}>Request a Reset Link</Link>
        </Button>

        <div className="text-center text-sm">
          <span className="text-muted-foreground">Remember your password?</span>{' '}
          <Link to={`${authBase}/signin`} className="text-primary hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto">
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Set New Password</h1>
          <p className="text-sm text-muted-foreground">
            Create a strong password for your account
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

        <div className="space-y-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="change-password">New Password</Label>
            <div className="relative">
              <Input
                id="change-password"
                placeholder="Create a strong password"
                type={passwordVisible ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
              />
              <Button
                type="button"
                variant="ghost"
                mode="icon"
                onClick={() => setPasswordVisible((v) => !v)}
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
              >
                {passwordVisible ? (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Eye className="h-4 w-4 text-muted-foreground" />
                )}
              </Button>
            </div>
            {fieldErrors.password && (
              <p className="text-xs text-destructive">{fieldErrors.password}</p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="change-confirmPassword">Confirm Password</Label>
            <div className="relative">
              <Input
                id="change-confirmPassword"
                placeholder="Verify your password"
                type={confirmPasswordVisible ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
              />
              <Button
                type="button"
                variant="ghost"
                mode="icon"
                onClick={() => setConfirmPasswordVisible((v) => !v)}
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
              >
                {confirmPasswordVisible ? (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Eye className="h-4 w-4 text-muted-foreground" />
                )}
              </Button>
            </div>
            {fieldErrors.confirmPassword && (
              <p className="text-xs text-destructive">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>
        </div>

        <Button type="submit" className="w-full" disabled={isProcessing}>
          {isProcessing ? (
            <span className="flex items-center gap-2">
              <LoaderCircleIcon className="h-4 w-4 animate-spin" /> Updating
              Password...
            </span>
          ) : (
            'Reset Password'
          )}
        </Button>

        <div className="text-center text-sm">
          <Link to={`${authBase}/signin`} className="text-primary hover:underline">
            Back to Sign In
          </Link>
        </div>
      </form>
    </div>
  );
}
