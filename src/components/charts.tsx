import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHART_COLORS } from '@/brand';
import { rm, rmShort } from '@/lib/money';

const axis = { fontSize: 12, fill: '#5B6B60' };
const tooltipStyle = { borderRadius: 12, border: '1px solid #E6E0D2', fontFamily: 'Plus Jakarta Sans', fontSize: 13 };

export function MoneyBarChart({ data, keys, height = 260, stacked, xKey = 'label' }: { data: Record<string, string | number>[]; keys: { key: string; label: string }[]; height?: number; stacked?: boolean; xKey?: string }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#EFE9DC" />
          <XAxis dataKey={xKey} tick={axis} axisLine={false} tickLine={false} />
          <YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={(v) => rmShort(Number(v))} width={64} />
          <Tooltip formatter={(v) => rm(Number(v))} contentStyle={tooltipStyle} cursor={{ fill: '#F1ECDF' }} />
          {keys.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />}
          {keys.map((k, i) => (
            <Bar key={k.key} dataKey={k.key} name={k.label} stackId={stacked ? 'a' : undefined} fill={CHART_COLORS[i % CHART_COLORS.length]} radius={stacked && i < keys.length - 1 ? 0 : [6, 6, 0, 0]} maxBarSize={44} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MoneyLineChart({ data, keys, height = 260 }: { data: Record<string, string | number>[]; keys: { key: string; label: string }[]; height?: number }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#EFE9DC" />
          <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
          <YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={(v) => rmShort(Number(v))} width={64} />
          <Tooltip formatter={(v) => rm(Number(v))} contentStyle={tooltipStyle} />
          {keys.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />}
          {keys.map((k, i) => (
            <Line key={k.key} type="monotone" dataKey={k.key} name={k.label} stroke={CHART_COLORS[i % CHART_COLORS.length]} strokeWidth={2.5} dot={{ r: 3 }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({ data, height = 220, money = true }: { data: { name: string; value: number }[]; height?: number; money?: boolean }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="85%" paddingAngle={2} stroke="none">
            {data.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(v) => (money ? rm(Number(v)) : String(v))} contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
