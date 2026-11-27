import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';

function resolveErrorMessage(error) {
  if (!error) return 'Terjadi kesalahan. Silakan coba lagi.';
  if (error.status === 403) {
    return error.message || 'Anda tidak memiliki hak akses untuk tindakan ini.';
  }
  if (error.isTimeout) {
    return 'Permintaan melebihi batas waktu. Periksa koneksi jaringan Anda.';
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Terjadi kesalahan. Silakan coba lagi.';
}

function shouldSuppressToast(error, meta) {
  if (meta?.silent) return true;
  // 401 is handled centrally by Auth/apiClient refresh & redirect flow
  if (error?.status === 401 || error?.isUnauthorized) return true;
  // 422 Laravel validation errors are normally rendered inline on form fields
  if (
    (error?.status === 422 || error?.isValidationError) &&
    meta?.toastOnValidationError !== true
  ) {
    return true;
  }
  return false;
}

function notifyError(error) {
  const message = resolveErrorMessage(error);

  toast.custom(
    () => (
      <Alert variant="mono" icon="destructive" close={false}>
        <AlertIcon>
          <AlertCircle className="size-4 text-destructive" />
        </AlertIcon>
        <AlertTitle>{message}</AlertTitle>
      </Alert>
    ),
    {
      position: 'top-center',
    },
  );
}

/**
 * Factory for TanStack QueryClient with production-ready defaults for enterprise apps.
 * Set `meta: { silent: true }` to suppress global error toasts on a specific query/mutation.
 */
export function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (shouldSuppressToast(error, query.meta)) return;
        notifyError(error);
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (shouldSuppressToast(error, mutation.meta)) return;
        notifyError(error);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60,
        gcTime: 1000 * 60 * 5,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          const status = error?.status;
          if (status && status >= 400 && status < 500) {
            return false;
          }
          return failureCount < 1;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}
