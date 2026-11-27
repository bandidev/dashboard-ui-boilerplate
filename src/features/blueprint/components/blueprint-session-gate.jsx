import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, LogIn, RotateCcw } from 'lucide-react';
import { env } from '@/config/env';
import { ScreenLoader } from '@/components/feedback';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/providers/auth';
import { useWorkspace } from '@/providers/workspace-context';
import { useFiscalYearsQuery, useOrgUnitsQuery } from '../hooks/use-documents';

/**
 * Ensures `/blueprint/*` is authenticated against the live Laravel 13 Sanctum API
 * and hydrates `WorkspaceProvider` with real PostgreSQL `org_units` & `fiscal_years`.
 *
 * In local development (`env.isDev`), automatically authenticates once using the seeded
 * `admin@instansi.go.id` account when no valid Sanctum token is present so developers
 * immediately interact with live PostgreSQL data.
 */
export function BlueprintSessionGate({ children }) {
  const { auth, isAuthenticated, login } = useAuth();
  const { setAvailableOrgUnits, setAvailableFiscalYears } = useWorkspace();
  const [bootError, setBootError] = useState(null);
  const [booting, setBooting] = useState(false);
  const attemptedAutoLogin = useRef(false);

  const hasValidLaravelToken =
    isAuthenticated &&
    auth?.access_token &&
    !String(auth.access_token).startsWith('demo-token-');

  // Hydrate live master OPD & Tahun Anggaran from PostgreSQL public context endpoints
  const orgUnitsQuery = useOrgUnitsQuery();
  const fiscalYearsQuery = useFiscalYearsQuery();

  useEffect(() => {
    if (Array.isArray(orgUnitsQuery.data) && orgUnitsQuery.data.length > 0) {
      setAvailableOrgUnits([
        {
          id: 'all',
          code: 'ALL',
          name: 'Semua Perangkat Daerah',
          shortName: 'Semua OPD',
        },
        ...orgUnitsQuery.data,
      ]);
    }
  }, [orgUnitsQuery.data, setAvailableOrgUnits]);

  useEffect(() => {
    if (
      Array.isArray(fiscalYearsQuery.data) &&
      fiscalYearsQuery.data.length > 0
    ) {
      setAvailableFiscalYears(fiscalYearsQuery.data);
    }
  }, [fiscalYearsQuery.data, setAvailableFiscalYears]);

  // Auto-authenticate against local Laravel API in DEV mode when token is missing/legacy
  useEffect(() => {
    if (hasValidLaravelToken) return;
    if (!env.isDev || env.authMode !== 'laravel') return;
    if (attemptedAutoLogin.current) return;

    attemptedAutoLogin.current = true;
    setBooting(true);
    setBootError(null);

    login('admin@instansi.go.id', 'password123')
      .catch((err) => {
        setBootError(
          err?.message ||
            'Tidak dapat terhubung ke Laravel API (http://127.0.0.1:8000). Pastikan server Laravel & PostgreSQL Docker aktif.',
        );
      })
      .finally(() => setBooting(false));
  }, [hasValidLaravelToken, login]);

  const handleRetry = () => {
    attemptedAutoLogin.current = false;
    setBootError(null);
    setBooting(true);
    login('admin@instansi.go.id', 'password123')
      .catch((err) => setBootError(err?.message || 'Gagal terhubung ke API.'))
      .finally(() => setBooting(false));
  };

  if (booting) {
    return <ScreenLoader />;
  }

  if (!hasValidLaravelToken) {
    return (
      <div className="container-fluid py-10">
        <Card className="max-w-lg mx-auto">
          <CardContent className="p-7.5 flex flex-col items-center text-center gap-4">
            <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertCircle className="size-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-foreground">
                {bootError ? 'Koneksi Laravel API Terputus' : 'Autentikasi Diperlukan'}
              </h2>
              <p className="text-sm text-muted-foreground">
                {bootError ||
                  'Masuk menggunakan akun instansi untuk mengakses data langsung dari Laravel Sanctum + PostgreSQL.'}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              {bootError && (
                <Button variant="outline" onClick={handleRetry}>
                  <RotateCcw className="size-4" />
                  Coba Lagi
                </Button>
              )}
              <Button variant="mono" asChild>
                <Link to="/auth/signin">
                  <LogIn className="size-4" />
                  Halaman Masuk
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return children;
}
