import React, { useState, useMemo } from 'react';
import { 
  LineChart,
  Line,
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { getDbLedger, DbWallet } from '../services/authMockService';

interface WalletTrendChartProps {
  activeWallet: DbWallet;
}

export interface ThirtyDayPoint {
  date: string;
  fullDate: string;
  balance: number;
  netChange: number;
  txCount: number;
}

export const WalletTrendChart: React.FC<WalletTrendChartProps> = ({ activeWallet }) => {
  const [chartMode, setChartMode] = useState<'line' | 'area' | 'bar'>('line');

  // Compute 30-day daily token balance history time series
  const thirtyDayPoints = useMemo(() => {
    try {
      const ledger = getDbLedger().filter(tx => tx.walletId === activeWallet.id);
      const currentBalance = Number(activeWallet.balance) || 0;
      const now = new Date();
      
      const days: { dateStr: string; endOfDayTimestamp: number; startOfDayTimestamp: number; formattedDate: string }[] = [];
      
      // Generate 30 days window [Day -29, ..., Today]
      for (let i = 29; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 23, 59, 59, 999);
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 0, 0, 0, 0);
        const dateLabel = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
        days.push({
          dateStr: dateLabel,
          endOfDayTimestamp: d.getTime(),
          startOfDayTimestamp: start.getTime(),
          formattedDate: d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }),
        });
      }

      const sortedTx = [...ledger].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

      return days.map(day => {
        let balanceAtEndOfDay = currentBalance;
        let dayNetChange = 0;
        let dayTxCount = 0;

        sortedTx.forEach(tx => {
          const txTime = new Date(tx.createdAt).getTime();
          const amt = Number(tx.amount) || 0;
          const isCredit = tx.type === 'MINT' || tx.type === 'CREDIT';

          if (txTime > day.endOfDayTimestamp) {
            // Happened after this day ended -> reverse effect to find past balance
            if (isCredit) {
              balanceAtEndOfDay -= amt;
            } else {
              balanceAtEndOfDay += amt;
            }
          } else if (txTime >= day.startOfDayTimestamp && txTime <= day.endOfDayTimestamp) {
            // Happened on this day
            dayTxCount++;
            if (isCredit) {
              dayNetChange += amt;
            } else {
              dayNetChange -= amt;
            }
          }
        });

        return {
          date: day.dateStr,
          fullDate: day.formattedDate,
          balance: Math.max(0, Number(balanceAtEndOfDay.toFixed(2))),
          netChange: Number(dayNetChange.toFixed(2)),
          txCount: dayTxCount,
        };
      });
    } catch (e) {
      console.error("Error generating 30-day token balance history:", e);
      return [];
    }
  }, [activeWallet.balance, activeWallet.id]);

  // Compute 30-Day High, Low, Starting Balance & Overall Change
  const stats = useMemo(() => {
    if (!thirtyDayPoints.length) {
      return { high: 0, low: 0, start: 0, net30d: 0, percentChange: 0 };
    }
    const balances = thirtyDayPoints.map(p => p.balance);
    const high = Math.max(...balances);
    const low = Math.min(...balances);
    const start = thirtyDayPoints[0].balance;
    const end = thirtyDayPoints[thirtyDayPoints.length - 1].balance;
    const net30d = end - start;
    const percentChange = start > 0 ? (net30d / start) * 100 : net30d > 0 ? 100 : 0;

    return { high, low, start, net30d, percentChange };
  }, [thirtyDayPoints]);

  // Custom high-contrast responsive tooltip for Recharts Line Chart
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data: ThirtyDayPoint = payload[0].payload;
      const isPositive = data.netChange >= 0;
      return (
        <div className="bg-slate-950/95 border border-amber-500/30 rounded-xl p-3 shadow-2xl backdrop-blur-md text-xs space-y-1.5 max-w-xs font-mono">
          <div className="text-amber-400 font-bold border-b border-slate-800 pb-1 flex justify-between items-center">
            <span>{data.fullDate}</span>
            <span className="text-[10px] text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded">30D Snapshot</span>
          </div>
          <div className="flex justify-between gap-4 pt-0.5">
            <span className="text-slate-400">Token Balance:</span>
            <span className="text-white font-bold">{data.balance.toFixed(2)} O-Coins</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-400">Day Net Change:</span>
            <span className={data.netChange === 0 ? "text-slate-400" : isPositive ? "text-emerald-400 font-semibold" : "text-rose-400 font-semibold"}>
              {data.netChange > 0 ? '+' : ''}{data.netChange.toFixed(2)} O-Coins
            </span>
          </div>
          <div className="flex justify-between gap-4 text-[11px]">
            <span className="text-slate-400">Activity Count:</span>
            <span className="text-amber-300 font-bold">{data.txCount} {data.txCount === 1 ? 'transaction' : 'transactions'}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-slate-900 border border-amber-500/30 rounded-3xl p-6 shadow-2xl space-y-5 text-left relative overflow-hidden font-mono">
      {/* Ambient Glow */}
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs">
              📈
            </span>
            <h3 className="text-base font-bold text-white font-display">
              30-Day Token Balance History
            </h3>
            <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
              30D Trend
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Recharts line plot of sovereign O-Coin wallet balance over the last 30 days.
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setChartMode('line')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer ${
              chartMode === 'line'
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 shadow-md'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            Line Chart
          </button>
          <button
            type="button"
            onClick={() => setChartMode('area')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer ${
              chartMode === 'area'
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 shadow-md'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            Area Flow
          </button>
          <button
            type="button"
            onClick={() => setChartMode('bar')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer ${
              chartMode === 'bar'
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 shadow-md'
                : 'text-slate-400 hover:text-white border border-transparent'
            }`}
          >
            Daily Net Bar
          </button>
        </div>
      </div>

      {/* RECHARTS LINE CHART STAGE */}
      <div className="h-52 w-full select-none relative" id="wallet-recharts-30d-container">
        <ResponsiveContainer width="100%" height="100%">
          {chartMode === 'line' ? (
            <LineChart
              data={thirtyDayPoints}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.5} vertical={false} />
              <XAxis 
                dataKey="date" 
                stroke="#64748b" 
                fontSize={9}
                fontFamily='var(--font-mono, monospace)'
                tickLine={false}
                axisLine={false}
                interval={4}
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={9}
                fontFamily='var(--font-mono, monospace)'
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#f59e0b', strokeWidth: 1, strokeDasharray: '3 3' }} />
              <Line 
                type="monotone" 
                dataKey="balance" 
                stroke="#f59e0b" 
                strokeWidth={2.5}
                dot={{ fill: '#f59e0b', r: 2.5, stroke: '#0f172a', strokeWidth: 1 }}
                activeDot={{ r: 6, fill: '#fbbf24', stroke: '#ffffff', strokeWidth: 2 }}
              />
            </LineChart>
          ) : chartMode === 'area' ? (
            <AreaChart
              data={thirtyDayPoints}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="color30dBalance" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35}/>
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.5} vertical={false} />
              <XAxis 
                dataKey="date" 
                stroke="#64748b" 
                fontSize={9}
                fontFamily='var(--font-mono, monospace)'
                tickLine={false}
                axisLine={false}
                interval={4}
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={9}
                fontFamily='var(--font-mono, monospace)'
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#f59e0b', strokeWidth: 1, strokeDasharray: '3 3' }} />
              <Area 
                type="monotone" 
                dataKey="balance" 
                stroke="#f59e0b" 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#color30dBalance)" 
              />
            </AreaChart>
          ) : (
            <BarChart
              data={thirtyDayPoints}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.5} vertical={false} />
              <XAxis 
                dataKey="date" 
                stroke="#64748b" 
                fontSize={9}
                fontFamily='var(--font-mono, monospace)'
                tickLine={false}
                axisLine={false}
                interval={4}
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={9}
                fontFamily='var(--font-mono, monospace)'
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(245, 158, 11, 0.05)' }} />
              <Bar 
                dataKey="netChange" 
                radius={[4, 4, 0, 0]}
                fill="#f59e0b"
              >
                {thirtyDayPoints.map((entry, index) => (
                  <rect 
                    key={`bar-${index}`} 
                    fill={entry.netChange >= 0 ? '#10b981' : '#f43f5e'} 
                    opacity={0.85}
                  />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* 30-Day Metrics Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-800/80 pt-4 text-xs">
        <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/60">
          <span className="text-[9px] text-slate-500 uppercase block font-bold">30D High</span>
          <span className="text-sm font-bold text-amber-300 font-mono block mt-0.5">
            {stats.high.toFixed(2)} <span className="text-[10px] text-slate-400">O-C</span>
          </span>
        </div>

        <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/60">
          <span className="text-[9px] text-slate-500 uppercase block font-bold">30D Low</span>
          <span className="text-sm font-bold text-slate-300 font-mono block mt-0.5">
            {stats.low.toFixed(2)} <span className="text-[10px] text-slate-400">O-C</span>
          </span>
        </div>

        <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/60">
          <span className="text-[9px] text-slate-500 uppercase block font-bold">30D Start Bal</span>
          <span className="text-sm font-bold text-slate-300 font-mono block mt-0.5">
            {stats.start.toFixed(2)} <span className="text-[10px] text-slate-400">O-C</span>
          </span>
        </div>

        <div className="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/60">
          <span className="text-[9px] text-slate-500 uppercase block font-bold">30D Net Delta</span>
          <span className={`text-sm font-bold font-mono block mt-0.5 ${stats.net30d >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {stats.net30d >= 0 ? '+' : ''}{stats.net30d.toFixed(2)} ({stats.percentChange >= 0 ? '+' : ''}{stats.percentChange.toFixed(1)}%)
          </span>
        </div>
      </div>
    </div>
  );
};

export default WalletTrendChart;

