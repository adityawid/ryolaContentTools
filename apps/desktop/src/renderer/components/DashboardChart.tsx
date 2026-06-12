import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { DailyMetric } from '@spectrum/youtube-engine';

interface DashboardChartProps {
  data: DailyMetric[];
  dataKey: keyof DailyMetric;
  label: string;
  color?: string;
}

export function DashboardChart({
  data,
  dataKey,
  label,
  color = '#6366f1',
}: DashboardChartProps) {
  const chartData = data.map((d) => ({
    ...d,
    date: d.date ? d.date.slice(5) : '',
  }));

  return (
    <div className="rounded-lg bg-zinc-800 p-4">
      <p className="mb-3 text-[11px] text-zinc-400">{label}</p>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: '#71717a' }}
            axisLine={{ stroke: '#27272a' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#71717a' }}
            axisLine={{ stroke: '#27272a' }}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: '#18181b',
              border: '1px solid #27272a',
              borderRadius: 6,
              fontSize: 12,
            }}
          />
          <Bar dataKey={dataKey} fill={color} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
