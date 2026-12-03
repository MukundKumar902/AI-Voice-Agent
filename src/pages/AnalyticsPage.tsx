import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KPICard } from '../components/KPICard';
import { ANALYTICS_SERIES, LANGUAGE_USAGE } from '../data/mockData';
import { apiFetch, getAuthToken } from '../lib/api';

export const AnalyticsPage: React.FC = () => {
  const [range, setRange] = useState<'7D' | '30D' | '90D'>('7D');
  const [chartData, setChartData] = useState(ANALYTICS_SERIES['7D']);
  const [langData, setLangData] = useState(LANGUAGE_USAGE);
  const [totalCallsLabel, setTotalCallsLabel] = useState('1,248');

  useEffect(() => {
    setChartData(ANALYTICS_SERIES[range]);
    setTotalCallsLabel(range === '7D' ? '1,248' : range === '30D' ? '5,310' : '14,890');
    if (!getAuthToken()) return;
    void apiFetch<{
      kpis: { totalCalls: number };
      series: { day: string; calls: number }[];
      languageUsage: { name: string; value: number; color: string }[];
    }>(`/analytics?range=${range}`)
      .then((res) => {
        if (res.series?.length) setChartData(res.series);
        if (res.languageUsage?.length) setLangData(res.languageUsage);
        if (res.kpis?.totalCalls) setTotalCallsLabel(res.kpis.totalCalls.toLocaleString());
      })
      .catch(() => {});
  }, [range]);

  const peak = Math.max(...chartData.map((d) => d.calls));

  return (
    <div className="flex flex-col gap-6 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold text-white">Analytics Overview</h1>
          <p className="text-sm text-[#B4B2DC]">Track your usage and performance</p>
        </div>

        <div className="p-1 rounded-xl bg-[#15123A] border border-[#2D2A6E] flex items-center gap-1">
          {(['7D', '30D', '90D'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
                range === r
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#4F46E5] text-white'
                  : 'text-[#B4B2DC] hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          title="Total Calls"
          value={totalCallsLabel}
          delta="↑ +12%"
          accentColor="purple"
        />
        <KPICard title="Avg Duration" value="2.5 min" delta="↑ +8%" accentColor="cyan" />
        <KPICard title="Satisfaction" value="95%" delta="↑ +3%" accentColor="green" />
        <KPICard title="Tasks Completed" value="92%" delta="↑ +6%" accentColor="blue" />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
        {/* Conversation Trends Area Chart */}
        <div className="lg:col-span-8 rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Conversation Trends</h2>
            <span className="px-3 py-1 rounded-full bg-violet-500/25 border border-violet-500/50 text-xs font-semibold text-violet-200">
              Peak: {peak >= 1000 ? `${(peak / 1000).toFixed(1)}k` : peak}
            </span>
          </div>

          <div className="w-full h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="voiceTrendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="#2D2A6E" vertical={false} />
                <XAxis dataKey="day" stroke="#7C7AAE" tick={{ fill: '#7C7AAE', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis stroke="#7C7AAE" tick={{ fill: '#7C7AAE', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F0C2E',
                    borderColor: '#8B5CF6',
                    borderRadius: '12px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="calls"
                  stroke="#8B5CF6"
                  strokeWidth={3}
                  fill="url(#voiceTrendGrad)"
                  dot={{ r: 4, fill: '#22D3EE', strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: '#FFFFFF', stroke: '#8B5CF6', strokeWidth: 3 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Language Usage Donut Chart */}
        <div className="lg:col-span-4 rounded-[20px] bg-[#15123A] border border-[#2D2A6E] p-6 flex flex-col justify-between gap-4">
          <h2 className="text-lg font-semibold text-white">Language Usage</h2>

          <div className="w-full h-[190px] flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={langData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={4}
                  stroke="none"
                >
                  {langData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F0C2E',
                    borderColor: '#2D2A6E',
                    borderRadius: '10px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-3">
            {langData.map((lang) => (
              <div key={lang.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: lang.color }} />
                  <span className="font-medium text-white">{lang.name}</span>
                </div>
                <span className="font-semibold text-[#B4B2DC]">{lang.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
