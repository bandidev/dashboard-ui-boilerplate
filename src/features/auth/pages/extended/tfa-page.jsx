import { useRef, useState } from 'react';
import { MoveLeft } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { siteConfig } from '@/config';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function TwoFactorAuthPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isClassic = pathname.includes('/auth/classic');
  const authBase = isClassic ? '/auth/classic' : '/auth';

  const [codeInputs, setCodeInputs] = useState(Array(6).fill(''));
  const inputsRef = useRef([]);

  const handleInputChange = (index, value) => {
    if (value.length > 1) return;
    const updated = [...codeInputs];
    updated[index] = value;
    setCodeInputs(updated);
    if (value && index < codeInputs.length - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  return (
    <div className="flex flex-col gap-5 p-4">
      <div className="flex justify-center">
        <img
          src={toAbsoluteUrl('/media/illustrations/34.svg')}
          className="dark:hidden h-20 mb-2"
          alt="Verify phone"
        />
        <img
          src={toAbsoluteUrl('/media/illustrations/34-dark.svg')}
          className="hidden dark:block h-20 mb-2"
          alt="Verify phone"
        />
      </div>

      <div className="text-center mb-2">
        <h3 className="text-lg font-medium text-mono mb-5">
          Verify your phone
        </h3>
        <div className="flex flex-col">
          <span className="text-sm text-secondary-foreground mb-1.5">
            Enter the verification code we sent to
          </span>
          <span className="text-sm font-medium text-mono">****** 7859</span>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5">
        {codeInputs.map((value, index) => (
          <Input
            key={index}
            ref={(el) => {
              inputsRef.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            className="size-10 shrink-0 px-0 text-center"
            value={value}
            onChange={(e) => handleInputChange(index, e.target.value)}
          />
        ))}
      </div>

      <div className="flex items-center justify-center mb-2 text-sm">
        <span className="text-secondary-foreground me-1.5">
          Didn&apos;t receive a code? (37s)
        </span>
        <Link
          to={`${authBase}/2fa`}
          className="font-semibold text-foreground hover:text-primary"
        >
          Resend
        </Link>
      </div>

      <Button className="w-full" onClick={() => navigate(siteConfig.homePath)}>
        Continue
      </Button>

      <Link
        to={`${authBase}/signin`}
        className="gap-2.5 flex items-center justify-center text-sm font-semibold text-foreground hover:text-primary"
      >
        <MoveLeft className="size-3.5 opacity-70" />
        Back to Login
      </Link>
    </div>
  );
}
