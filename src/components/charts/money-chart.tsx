'use client';

import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCompact, formatMoney } from '@/lib/money';

export interface ChartSeries {
  key: string;
  name: string;
  color: string;
  type?: 'bar' | 'line';
}

interface MoneyChartProps {
  /** Each row has a label and one paisa value per series key. */
  data: Record<string, string | number>[];
  series: ChartSeries[];
  /** Describes the chart to screen readers. */
  label: string;
  height?: number;
}

export function MoneyChart({ data, series, label, height = 288 }: MoneyChartProps) {
  return (
    <figure aria-label={label}>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barGap={2}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: 'var(--input)' }} minTickGap={16}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
            <YAxis width={48} tickLine={false} axisLine={false} tickFormatter={formatCompact}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: 'var(--muted)', opacity: 0.6 }}
              formatter={(value) => formatMoney(Number(value))}
              contentStyle={{ borderRadius: 8, border: '1px solid var(--border)', background: 'var(--card)', fontSize: 13 }}
              itemStyle={{ color: 'var(--foreground)', fontVariantNumeric: 'tabular-nums' }}
              labelStyle={{ fontWeight: 600, marginBottom: 4 }}
            />
            {series.length > 1 && (
              <Legend verticalAlign="top" align="left" height={32} iconSize={10} itemSorter={null}
                formatter={(value) => <span className="text-xs text-foreground">{value}</span>} />
            )}
            {series.map((s) => s.type === 'line' ? (
              <Line key={s.key} dataKey={s.key} name={s.name} type="linear" stroke={s.color} strokeWidth={2}
                dot={false} activeDot={{ r: 4, stroke: 'var(--card)', strokeWidth: 2 }} isAnimationActive={false} />
            ) : (
              <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} maxBarSize={24}
                radius={[4, 4, 0, 0]} isAnimationActive={false} />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3 text-sm print:hidden">
        <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">Show as table</summary>
        <div className="mt-2 max-h-64 overflow-auto rounded-lg border">
          <table className="w-full text-left tabular-nums">
            <thead className="sticky top-0 bg-muted text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Period</th>
                {series.map((s) => <th key={s.key} className="px-3 py-2 text-right font-medium">{s.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={String(row.label)} className="border-t">
                  <td className="px-3 py-1.5">{row.label}</td>
                  {series.map((s) => <td key={s.key} className="px-3 py-1.5 text-right">{formatMoney(Number(row[s.key]))}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
