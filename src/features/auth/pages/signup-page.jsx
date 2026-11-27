import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  LoaderCircleIcon,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/providers/auth';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignUpPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { register } = useAuth();

  const isClassic = pathname.includes('/auth/classic');
  const authBase = isClassic ? '/auth/classic' : '/auth';

  const [values, setValues] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    terms: false,
  });
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const setField = (key, value) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const validate = () => {
    const next = {};
    if (!values.firstName.trim()) next.firstName = 'First name is required.';
    if (!values.lastName.trim()) next.lastName = 'Last name is required.';
    if (!values.email.trim()) {
      next.email = 'Email is required.';
    } else if (!EMAIL_RE.test(values.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (values.password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    } else if (!/[A-Z]/.test(values.password)) {
      next.password = 'Password must contain at least one uppercase letter.';
    } else if (!/[0-9]/.test(values.password)) {
      next.password = 'Password must contain at least one number.';
    }
    if (!values.confirmPassword) {
      next.confirmPassword = 'Please confirm your password.';
    } else if (values.password !== values.confirmPassword) {
      next.confirmPassword = "Passwords don't match";
    }
    if (!values.terms) {
      next.terms = 'You must agree to the terms and conditions.';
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
      await register(values);
      setSuccessMessage(
        'Registration successful! Please check your email to confirm your account.',
      );
      setTimeout(() => {
        navigate(`${authBase}/check-email`);
      }, 1500);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred during registration. Please try again.',
      );
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="block w-full space-y-5" noValidate>
      <div className="text-center space-y-1 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight">Sign Up</h1>
        <p className="text-sm text-muted-foreground">
          Create your account to get started
        </p>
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
        <Label htmlFor="signup-firstName">First Name</Label>
        <Input
          id="signup-firstName"
          placeholder="Enter your first name"
          value={values.firstName}
          onChange={(e) => setField('firstName', e.target.value)}
          aria-invalid={Boolean(fieldErrors.firstName)}
        />
        {fieldErrors.firstName && (
          <p className="text-xs text-destructive">{fieldErrors.firstName}</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="signup-lastName">Last Name</Label>
        <Input
          id="signup-lastName"
          placeholder="Enter your last name"
          value={values.lastName}
          onChange={(e) => setField('lastName', e.target.value)}
          aria-invalid={Boolean(fieldErrors.lastName)}
        />
        {fieldErrors.lastName && (
          <p className="text-xs text-destructive">{fieldErrors.lastName}</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="signup-email">Email</Label>
        <Input
          id="signup-email"
          type="email"
          placeholder="Your email address"
          value={values.email}
          onChange={(e) => setField('email', e.target.value)}
          aria-invalid={Boolean(fieldErrors.email)}
        />
        {fieldErrors.email && (
          <p className="text-xs text-destructive">{fieldErrors.email}</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="signup-password">Password</Label>
        <div className="relative">
          <Input
            id="signup-password"
            placeholder="Create a password"
            type={passwordVisible ? 'text' : 'password'}
            value={values.password}
            onChange={(e) => setField('password', e.target.value)}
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
        <Label htmlFor="signup-confirmPassword">Confirm Password</Label>
        <div className="relative">
          <Input
            id="signup-confirmPassword"
            placeholder="Confirm your password"
            type={confirmPasswordVisible ? 'text' : 'password'}
            value={values.confirmPassword}
            onChange={(e) => setField('confirmPassword', e.target.value)}
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
          />
          <Button
            type="button"
            variant="ghost"
            mode="icon"
            aria-label={
              confirmPasswordVisible ? 'Hide password' : 'Show password'
            }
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

      <div className="flex flex-col gap-1.5">
        <div className="flex items-start gap-2">
          <Checkbox
            id="signup-terms"
            checked={values.terms}
            onCheckedChange={(checked) => setField('terms', Boolean(checked))}
          />
          <Label
            htmlFor="signup-terms"
            className="text-sm font-normal text-muted-foreground leading-snug cursor-pointer"
          >
            I agree to the{' '}
            <Link
              to="#"
              className="text-sm font-semibold text-foreground hover:text-primary"
            >
              Terms &amp; Privacy Policy
            </Link>
          </Label>
        </div>
        {fieldErrors.terms && (
          <p className="text-xs text-destructive">{fieldErrors.terms}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={isProcessing}>
        {isProcessing ? (
          <span className="flex items-center gap-2">
            <LoaderCircleIcon className="h-4 w-4 animate-spin" /> Creating
            account...
          </span>
        ) : (
          'Create Account'
        )}
      </Button>

      <div className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link
          to={`${authBase}/signin`}
          className="text-sm font-semibold text-foreground hover:text-primary"
        >
          Sign In
        </Link>
      </div>
    </form>
  );
}
