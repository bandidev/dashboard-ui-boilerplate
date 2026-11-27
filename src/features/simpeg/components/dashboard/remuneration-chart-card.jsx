import { useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardToolbar,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/format';

function ChartLabel({ label, color }) {
  return (
    <div className="flex items-center gap-1.5">
      <div
        className="w-1 h-3 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span className="text-muted-foreground">{label}</span>
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  return (
    <div className="rounded-lg border bg-background p-3 shadow-sm shadow-black/5 min-w-[200px]">
      <div className="text-xs font-medium text-muted-foreground tracking-wide mb-2">
        {label} ({row?.headcount ?? 0} pegawai)
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3 text-xs">
          <ChartLabel label="APBD (ASN):" color="#f59e0b" />
          <span className="font-semibold text-foreground tabular-nums">
            {formatCurrency(row?.apbd ?? 0)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 text-xs">
          <ChartLabel label="Pendapatan BLUD:" color="#8b5cf6" />
          <span className="font-semibold text-foreground tabular-nums">
            {formatCurrency(row?.blud ?? 0)}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Modeled verbatim after `store-inventory/pages/dashboard/components/product-stock.jsx`.
 */
export function RemunerationChartCard({
  totals,
  remunerationChart,
  isLoading,
}) {
  const [viewMode, setViewMode] = useState('by_opd');
  const currentData = remunerationChart?.[viewMode] || [];

  const totalApbd = totals?.apbd_remuneration ?? 0;
  const totalBlud = totals?.blud_remuneration ?? 0;
  const totalAll = Math.max(1, totalApbd + totalBlud);
  const apbdShare = Math.round((totalApbd / totalAll) * 100);
  const bludShare = Math.round((totalBlud / totalAll) * 100);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Perbandingan Belanja Pegawai (APBD vs BLUD)</CardTitle>
        <CardToolbar>
          <Select value={viewMode} onValueChange={setViewMode}>
            <SelectTrigger className="w-[185px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="by_opd">Per Perangkat Daerah</SelectItem>
              <SelectItem value="by_category">Per Kategori Pegawai</SelectItem>
            </SelectContent>
          </Select>
        </CardToolbar>
      </CardHeader>

      <CardContent className="px-2 py-5">
        <div className="flex items-center flex-wrap gap-4 md:gap-10 px-5 pt-2 mb-6 text-sm">
          <div className="flex items-center gap-3.5">
            <ChartLabel label="APBD (ASN)" color="#f59e0b" />
            <div className="flex items-center gap-2">
              {isLoading ? (
                <Skeleton className="h-7 w-28" />
              ) : (
                <>
                  <span className="text-2xl font-bold tabular-nums">
                    {formatCurrency(totalApbd, { compact: true })}
                  </span>
                  <Badge variant="warning" appearance="light">
                    {apbdShare}%
                  </Badge>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <ChartLabel label="Pendapatan BLUD" color="#8b5cf6" />
            <div className="flex items-center gap-2">
              {isLoading ? (
                <Skeleton className="h-7 w-28" />
              ) : (
                <>
                  <span className="text-2xl font-bold tabular-nums">
                    {formatCurrency(totalBlud, { compact: true })}
                  </span>
                  <Badge variant="info" appearance="light">
                    {bludShare}%
                  </Badge>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="h-[250px] w-full">
          {isLoading ? (
            <div className="px-5">
              <Skeleton className="h-[220px] w-full" />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={currentData}
                margin={{ top: 12, right: 16, left: 10, bottom: 8 }}
              >
                <CartesianGrid
                  strokeDasharray="4 12"
                  stroke="var(--border)"
                  horizontal={true}
                  vertical={false}
                />
                <XAxis
                  dataKey="period"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  tickMargin={10}
                />
                <YAxis
                  yAxisId="money"
                  orientation="left"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  tickFormatter={(v) =>
                    v >= 1_000_000 ? `${Math.round(v / 1_000_000)} jt` : `${v}`
                  }
                  tickMargin={8}
                />
                <YAxis
                  yAxisId="count"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                  tickFormatter={(v) => `${v} org`}
                  tickMargin={8}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  yAxisId="money"
                  dataKey="apbd"
                  name="APBD (ASN)"
                  fill="#f59e0b"
                  radius={[4, 4, 0, 0]}
                  barSize={22}
                />
                <Bar
                  yAxisId="money"
                  dataKey="blud"
                  name="Pendapatan BLUD"
                  fill="#8b5cf6"
                  radius={[4, 4, 0, 0]}
                  barSize={22}
                />
                <Line
                  yAxisId="count"
                  type="monotone"
                  dataKey="headcount"
                  name="Jumlah Pegawai"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  dot={{ r: 3, fill: 'var(--primary)' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
