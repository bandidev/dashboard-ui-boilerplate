import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  LoaderCircleIcon,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { env, siteConfig } from '@/config';
import { Icons } from '@/components/common';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { useAppInfo } from '@/providers/app-info-provider';
import { useAuth } from '@/providers/auth';
import { getSigninSchema } from '../forms/signin-schema';

const IS_LARAVEL = env.authMode === 'laravel';
const DEMO_EMAIL = IS_LARAVEL ? 'admin@instansi.go.id' : 'demo@kt.com';
const DEMO_PASSWORD = IS_LARAVEL ? 'password123' : 'demo123';

function getInitialError(searchParams) {
  const errorParam = searchParams.get('error');
  const errorDescription = searchParams.get('error_description');
  if (!errorParam) return null;

  switch (errorParam) {
    case 'auth_callback_failed':
      return errorDescription || 'Authentication failed. Please try again.';
    case 'auth_callback_error':
      return (
        errorDescription ||
        'An error occurred during authentication. Please try again.'
      );
    case 'auth_token_error':
      return (
        errorDescription ||
        'Failed to set authentication session. Please try again.'
      );
    default:
      return errorDescription || 'Authentication error. Please try again.';
  }
}

/**
 * Ported verbatim from `metronic-950/vite/src/auth/pages/signin-page.tsx`
 * and wired to our live Laravel 13 Sanctum `AuthProvider` + `useAppInfo()`.
 */
export function SignInPage() {
  useDocumentTitle('Sign In');

  const [searchParams] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const { appInfo } = useAppInfo();

  const authBase = pathname.includes('/auth/classic')
    ? '/auth/classic'
    : pathname.includes('/auth/branded')
      ? '/auth/branded'
      : '/auth';

  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(() => getInitialError(searchParams));
  const [successMessage, setSuccessMessage] = useState(() =>
    searchParams.get('pwd_reset') === 'success'
      ? 'Your password has been successfully reset. You can now sign in with your new password.'
      : null,
  );
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const form = useForm({
    resolver: zodResolver(getSigninSchema()),
    defaultValues: {
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
      rememberMe: true,
    },
  });

  const defaultAfterLogin = IS_LARAVEL
    ? '/simpeg/dashboard'
    : siteConfig.homePath;

  async function onSubmit(values) {
    try {
      setIsProcessing(true);
      setError(null);

      if (!values.email.trim() || !values.password) {
        setError('Email and password are required');
        return;
      }

      await login(values.email.trim(), values.password);

      const nextPath = searchParams.get('next') || defaultAfterLogin;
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

  const handleGoogleSignIn = async () => {
    try {
      setIsGoogleLoading(true);
      setError(null);
      await login(DEMO_EMAIL, DEMO_PASSWORD);
      const nextPath = searchParams.get('next') || defaultAfterLogin;
      navigate(nextPath);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to sign in with Google. Please try again.',
      );
      setIsGoogleLoading(false);
    }
  };

  const allowSelfRegistration = appInfo?.allow_self_registration !== false;

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="block w-full space-y-5"
        noValidate
      >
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
            Use <strong>{DEMO_EMAIL}</strong> username and{' '}
            <strong>{DEMO_PASSWORD}</strong> password for demo access.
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
            <span className="bg-background px-2 text-muted-foreground">or</span>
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

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder="Your email" type="email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <div className="flex justify-between items-center gap-2.5">
                <FormLabel>Password</FormLabel>
              </div>
              <div className="relative">
                <FormControl>
                  <Input
                    placeholder="Your password"
                    type={passwordVisible ? 'text' : 'password'}
                    {...field}
                  />
                </FormControl>
                <Button
                  type="button"
                  variant="ghost"
                  mode="icon"
                  aria-label={
                    passwordVisible ? 'Hide password' : 'Show password'
                  }
                  onClick={() => setPasswordVisible(!passwordVisible)}
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                >
                  {passwordVisible ? (
                    <EyeOff className="text-muted-foreground" />
                  ) : (
                    <Eye className="text-muted-foreground" />
                  )}
                </Button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="rememberMe"
          render={({ field }) => (
            <FormItem className="flex flex-col space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel className="text-sm font-normal cursor-pointer">
                    Remember me
                  </FormLabel>
                </div>
                <Link
                  to={`${authBase}/reset-password`}
                  className="text-sm font-semibold text-foreground hover:text-primary"
                >
                  Forgot Password?
                </Link>
              </div>
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={isProcessing}>
          {isProcessing ? (
            <span className="flex items-center gap-2">
              <LoaderCircleIcon className="h-4 w-4 animate-spin" /> Loading...
            </span>
          ) : (
            'Sign In'
          )}
        </Button>

        {allowSelfRegistration && (
          <div className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{' '}
            <Link
              to={`${authBase}/signup`}
              className="text-sm font-semibold text-foreground hover:text-primary"
            >
              Sign Up
            </Link>
          </div>
        )}
      </form>
    </Form>
  );
}
