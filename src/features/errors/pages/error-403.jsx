import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { siteConfig } from '@/config';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function Error403({ homePath = siteConfig.homePath }) {
  return (
    <>
      <div className="mb-8 flex size-24 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <ShieldAlert className="size-12" />
      </div>

      <Badge variant="destructive" appearance="outline" className="mb-3">
        403 Forbidden
      </Badge>

      <h3 className="text-2xl font-semibold text-mono text-center mb-2">
        Akses Ditolak
      </h3>

      <div className="text-base text-center text-secondary-foreground max-w-md mb-10">
        Anda tidak memiliki hak akses (role/permission) yang dibutuhkan untuk
        membuka halaman atau menjalankan aksi ini. Hubungi administrator unit
        kerja Anda jika membutuhkan akses tambahan.
      </div>

      <div className="flex items-center gap-2.5">
        <Button variant="outline" asChild>
          <Link to={homePath}>Kembali ke Beranda</Link>
        </Button>
      </div>
    </>
  );
}
