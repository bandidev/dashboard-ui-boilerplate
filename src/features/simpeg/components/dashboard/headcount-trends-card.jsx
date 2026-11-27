import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatNumber } from '@/lib/format';

const PERIODS = ['6M', '1Y', '3Y', 'All'];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  return (
    <div className="flex flex-col gap-1.5 p-3.5 bg-background border border-border rounded-lg shadow-lg">
      <div className="font-medium text-sm text-secondary-foreground">
        Periode {label}
      </div>
      <div className="flex items-center gap-1.5">
        <div className="font-semibold text-base text-mono tabular-nums">
          {formatNumber(row?.value ?? 0)} Pegawai
        </div>
        <Badge size="sm" variant="primary" appearance="light">
          ASN {row?.asn ?? 0}
        </Badge>
        <Badge size="sm" variant="info" appearance="light">
          BLUD {row?.blud ?? 0}
        </Badge>
      </div>
    </div>
  );
}

/**
 * Modeled verbatim after `store-inventory/pages/dashboard/components/orders.jsx`.
 */
export function HeadcountTrendsCard({ totals, trends, isLoading }) {
  const [activePeriod, setActivePeriod] = useState('1Y');
  const data = trends?.[activePeriod] || [];
  const total = totals?.total ?? 0;
  const active = totals?.active ?? 0;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Pertumbuhan Pegawai</CardTitle>
        <Button mode="link" underline="solid" asChild>
          <Link to="/simpeg/employees">Lihat Semua</Link>
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col justify-between gap-2 p-0 lg:pt-7.5 pt-5">
        <div>
          <ToggleGroup
            type="single"
            variant="outline"
            value={activePeriod}
            onValueChange={(value) => {
              if (value) setActivePeriod(value);
            }}
            className="grid grid-cols-4 mb-6 mx-5 lg:mx-7.5 !data-[variant=outline]:shadow-none"
          >
            {PERIODS.map((period) => (
              <ToggleGroupItem className="h-[28px]" key={period} value={period}>
                {period}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <div className="flex items-center gap-2.5 px-5 lg:px-7.5 mb-1.5">
            {isLoading ? (
              <Skeleton className="h-9 w-36" />
            ) : (
              <>
                <span className="text-3xl font-semibold text-foreground tabular-nums">
                  {formatNumber(total)}
                </span>
                <Badge size="sm" variant="success" appearance="light">
                  {formatNumber(active)} Aktif
                </Badge>
              </>
            )}
          </div>
          <p className="text-xs text-muted-foreground px-5 lg:px-7.5 mb-2">
            Total gabungan ASN (PNS, PPPK, Paruh Waktu) &amp; Pegawai BLUD
          </p>
        </div>

        <div className="h-48 w-full px-0 mb-5">
          {isLoading ? (
            <div className="px-5 lg:px-7.5 pt-4">
              <Skeleton className="h-36 w-full" />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 10, right: 24, left: 24, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="simpegHeadcountGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="var(--primary)"
                      stopOpacity={0.25}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--primary)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="5 5"
                  stroke="var(--border)"
                  horizontal={true}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fontSize: 12,
                    fill: 'var(--muted-foreground)',
                    textAnchor: 'middle',
                  }}
                />
                <YAxis hide domain={['dataMin - 2', 'dataMax + 2']} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="var(--primary)"
                  fill="url(#simpegHeadcountGrad)"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{
                    r: 6,
                    fill: 'var(--primary)',
                    stroke: 'white',
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
