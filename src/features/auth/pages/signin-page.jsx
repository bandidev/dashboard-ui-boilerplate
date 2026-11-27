import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  LoaderCircleIcon,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { siteConfig } from '@/config';
import { Icons } from '@/components/common';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/providers/auth';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignInPage() {
  const [searchParams] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();

  const isClassic = pathname.includes('/auth/classic');
  const authBase = isClassic ? '/auth/classic' : '/auth';

  const [email, setEmail] = useState('demo@kt.com');
  const [password, setPassword] = useState('demo123');
  const [rememberMe, setRememberMe] = useState(true);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(() => {
    const errorParam = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');
    if (!errorParam) return null;
    return errorDescription || 'Authentication error. Please try again.';
  });
  const [successMessage, setSuccessMessage] = useState(() =>
    searchParams.get('pwd_reset') === 'success'
      ? 'Your password has been successfully reset. You can now sign in with your new password.'
      : null,
  );

  const validate = () => {
    const next = {};
    if (!email.trim()) {
      next.email = 'Email is required.';
    } else if (!EMAIL_RE.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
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
      await login(email.trim(), password);
      const nextPath = searchParams.get('next') || siteConfig.homePath;
      navigate(nextPath);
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

  async function handleGoogleSignIn() {
    try {
      setIsGoogleLoading(true);
      setError(null);
      await login('demo@kt.com', 'demo123');
      const nextPath = searchParams.get('next') || siteConfig.homePath;
      navigate(nextPath);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to sign in with Google. Please try again.',
      );
      setIsGoogleLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="block w-full space-y-5" noValidate>
      <div className="text-center space-y-1 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight">Sign In</h1>
        <p className="text-sm text-muted-foreground">
          Welcome back! Log in with your credentials.
        </p>
      </div>

      <Alert appearance="light" size="sm" close={false}>
        <AlertIcon>
          <AlertCircle className="text-primary" />
        </AlertIcon>
        <AlertTitle className="text-accent-foreground">
          Use <strong>demo@kt.com</strong> username and{' '}
          <strong>demo123</strong> password for demo access.
        </AlertTitle>
      </Alert>

      <div className="flex flex-col gap-3.5">
        <Button
          variant="outline"
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isGoogleLoading}
        >
          {isGoogleLoading ? (
            <span className="flex items-center gap-2">
              <LoaderCircleIcon className="size-4! animate-spin" /> Signing in
              with Google...
            </span>
          ) : (
            <>
              <Icons.googleColorful className="size-5!" /> Sign in with Google
            </>
          )}
        </Button>
      </div>

      <div className="relative py-1.5">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">or</span>
        </div>
      </div>

      {error && (
        <Alert
          variant="destructive"
          appearance="light"
          onClose={() => setError(null)}
        >
          <AlertIcon>
            <AlertCircle />
          </AlertIcon>
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}

      {successMessage && (
        <Alert appearance="light" onClose={() => setSuccessMessage(null)}>
          <AlertIcon>
            <Check />
          </AlertIcon>
          <AlertTitle>{successMessage}</AlertTitle>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="signin-email">Email</Label>
        <Input
          id="signin-email"
          type="email"
          placeholder="Your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(fieldErrors.email)}
        />
        {fieldErrors.email && (
          <p className="text-xs font-normal text-destructive">
            {fieldErrors.email}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center gap-2.5">
          <Label htmlFor="signin-password">Password</Label>
        </div>
        <div className="relative">
          <Input
            id="signin-password"
            placeholder="Your password"
            type={passwordVisible ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
          />
          <Button
            type="button"
            variant="ghost"
            mode="icon"
            aria-label={passwordVisible ? 'Hide password' : 'Show password'}
            onClick={() => setPasswordVisible((v) => !v)}
            className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
          >
            {passwordVisible ? (
              <EyeOff className="text-muted-foreground" />
            ) : (
              <Eye className="text-muted-foreground" />
            )}
          </Button>
        </div>
        {fieldErrors.password && (
          <p className="text-xs font-normal text-destructive">
            {fieldErrors.password}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Checkbox
            id="signin-remember"
            checked={rememberMe}
            onCheckedChange={(checked) => setRememberMe(Boolean(checked))}
          />
          <Label
            htmlFor="signin-remember"
            className="text-sm font-normal cursor-pointer"
          >
            Remember me
          </Label>
        </div>
        <Link
          to={`${authBase}/reset-password`}
          className="text-sm font-semibold text-foreground hover:text-primary"
        >
          Forgot Password?
        </Link>
      </div>

      <Button type="submit" className="w-full" disabled={isProcessing}>
        {isProcessing ? (
          <span className="flex items-center gap-2">
            <LoaderCircleIcon className="h-4 w-4 animate-spin" /> Loading...
          </span>
        ) : (
          'Sign In'
        )}
      </Button>

      <div className="text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{' '}
        <Link
          to={`${authBase}/signup`}
          className="text-sm font-semibold text-foreground hover:text-primary"
        >
          Sign Up
        </Link>
      </div>
    </form>
  );
}
