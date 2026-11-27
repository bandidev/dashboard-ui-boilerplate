import { Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Modeled verbatim after `store-inventory/pages/dashboard/components/best-sellers.jsx`.
 */
export function TopOrgUnitsCard({ topOrgUnits = [], isLoading }) {
  const rows = topOrgUnits.slice(0, 4);

  return (
    <Card className="h-full">
      <CardHeader className="lg:px-7.5">
        <CardTitle>Distribusi Perangkat Daerah</CardTitle>
        <Button mode="link" underline="solid" asChild>
          <Link to="/simpeg/employees">Lihat Semua</Link>
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 lg:gap-5 p-5 lg:p-7.5">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3.5">
              <Skeleton className="h-[50px] w-[60px] rounded-md shrink-0" />
              <div className="space-y-2 grow">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
          ))
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada data distribusi perangkat daerah.
          </p>
        ) : (
          rows.map((unit) => (
            <div key={unit.id} className="flex items-center gap-3.5">
              <Card className="flex flex-col items-center justify-center rounded-md bg-accent/50 h-[50px] w-[60px] shadow-none shrink-0 gap-0.5">
                <Building2 className="size-4 text-primary" />
                <span className="text-[10px] font-semibold text-secondary-foreground leading-none">
                  {unit.code}
                </span>
              </Card>

              <div className="flex flex-col gap-1 min-w-0 grow">
                <Link
                  to={`/simpeg/employees?org_unit_id=${unit.id}`}
                  className="hover:text-primary text-sm font-medium text-mono leading-5 truncate"
                >
                  {unit.name}
                </Link>

                <span className="text-xs font-normal text-muted-foreground">
                  ASN:{' '}
                  <span className="text-xs font-medium text-foreground tabular-nums">
                    {unit.asn}
                  </span>
                  {' • '}BLUD:{' '}
                  <span className="text-xs font-medium text-foreground tabular-nums">
                    {unit.blud}
                  </span>
                </span>
              </div>

              <Badge
                variant="secondary"
                appearance="light"
                className="shrink-0 tabular-nums"
              >
                {unit.total} org
              </Badge>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
