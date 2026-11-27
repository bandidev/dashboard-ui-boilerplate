import { Navigate, Route, Routes } from 'react-router-dom';
import { BrandedAuthLayout, ClassicAuthLayout } from '@/layouts';
import { ChangePasswordPage } from './pages/change-password-page';
import { CheckEmailPage } from './pages/extended/check-email-page';
import { ResetPasswordChangedPage } from './pages/extended/reset-password-changed-page';
import { ResetPasswordCheckEmailPage } from './pages/extended/reset-password-check-email-page';
import { TwoFactorAuthPage } from './pages/extended/tfa-page';
import { ResetPasswordPage } from './pages/reset-password-page';
import { SignInPage } from './pages/signin-page';
import { SignUpPage } from './pages/signup-page';

export default function AuthFeature() {
  return (
    <Routes>
      {/* Classic centered layout (default — Metronic 9.5.0 Demo1 classic/signin) */}
      <Route element={<ClassicAuthLayout />}>
        <Route index element={<Navigate to="signin" replace />} />
        <Route path="login" element={<Navigate to="../signin" replace />} />
        <Route path="signin" element={<SignInPage />} />
        <Route path="signup" element={<SignUpPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path="change-password" element={<ChangePasswordPage />} />
        <Route path="2fa" element={<TwoFactorAuthPage />} />
        <Route path="check-email" element={<CheckEmailPage />} />
        <Route
          path="reset-password/check-email"
          element={<ResetPasswordCheckEmailPage />}
        />
        <Route
          path="reset-password/changed"
          element={<ResetPasswordChangedPage />}
        />
      </Route>

      {/* Explicit /auth/classic/* alias (keeps Demo1 URL path working 1-to-1) */}
      <Route path="classic" element={<ClassicAuthLayout />}>
        <Route index element={<Navigate to="signin" replace />} />
        <Route path="login" element={<Navigate to="../signin" replace />} />
        <Route path="signin" element={<SignInPage />} />
        <Route path="signup" element={<SignUpPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path="change-password" element={<ChangePasswordPage />} />
        <Route path="2fa" element={<TwoFactorAuthPage />} />
        <Route path="check-email" element={<CheckEmailPage />} />
        <Route
          path="reset-password/check-email"
          element={<ResetPasswordCheckEmailPage />}
        />
        <Route
          path="reset-password/changed"
          element={<ResetPasswordChangedPage />}
        />
      </Route>

      {/* Branded split-screen layout (optional alternate route) */}
      <Route path="branded" element={<BrandedAuthLayout />}>
        <Route index element={<Navigate to="signin" replace />} />
        <Route path="login" element={<Navigate to="../signin" replace />} />
        <Route path="signin" element={<SignInPage />} />
        <Route path="signup" element={<SignUpPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path="change-password" element={<ChangePasswordPage />} />
        <Route path="2fa" element={<TwoFactorAuthPage />} />
        <Route path="check-email" element={<CheckEmailPage />} />
        <Route
          path="reset-password/check-email"
          element={<ResetPasswordCheckEmailPage />}
        />
        <Route
          path="reset-password/changed"
          element={<ResetPasswordChangedPage />}
        />
      </Route>

      <Route path="*" element={<Navigate to="signin" replace />} />
    </Routes>
  );
}
