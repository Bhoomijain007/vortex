import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  ReferenceLine,
  Line,
} from 'recharts';
import { BudgetAnalysisReport } from '../shared/schemas';

interface AnalyticsChartsProps {
  report: BudgetAnalysisReport;
}

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({ report }) => {
  const { categoryBreakdown, dailyPacingData, totalBudget, currentDay } = report;

  // 1. Data for Left Bar Chart (Budget vs. Actual Spend)
  const barData = categoryBreakdown.map((cat) => {
    // Shorten category label for clean X-axis
    let shortName = cat.name;
    if (cat.categoryId === 'food') shortName = 'Food';
    else if (cat.categoryId === 'travel') shortName = 'Travel';
    else if (cat.categoryId === 'shopping') shortName = 'Shopping';
    else if (cat.categoryId === 'academics') shortName = 'Academics';
    else if (cat.categoryId === 'entertainment') shortName = 'Entertainment';

    let statusText = `${cat.percentage}%`;
    let barColor = '#10B981'; // Green
    if (cat.status === 'danger') {
      statusText = `${cat.percentage}% (⚠️ OVER!)`;
      barColor = '#EF4444'; // Red
    } else if (cat.status === 'warning') {
      statusText = `${cat.percentage}%`;
      barColor = '#F59E0B'; // Amber
    }

    return {
      category: shortName,
      fullName: cat.name,
      allotted: cat.allotted,
      spent: cat.spent,
      percentage: cat.percentage,
      statusText,
      status: cat.status,
      barColor,
    };
  });

  // Custom Tooltip for Bar Chart
  const CustomBarTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="rounded-lg bg-[#0B1120] border border-[#1F2937] p-3 shadow-2xl text-xs space-y-1">
          <p className="font-bold text-white mb-1">{data.fullName}</p>
          <div className="flex items-center justify-between gap-4 text-gray-300">
            <span className="flex items-center gap-1.5 text-blue-400">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" />
              Allotted Budget:
            </span>
            <span className="font-semibold text-white">₹{data.allotted.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex items-center justify-between gap-4 text-gray-300">
            <span className="flex items-center gap-1.5" style={{ color: data.barColor }}>
              <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: data.barColor }} />
              Actual Spend:
            </span>
            <span className="font-bold" style={{ color: data.barColor }}>
              ₹{data.spent.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="pt-1 border-t border-[#1F2937] flex items-center justify-between text-gray-400">
            <span>Utilization:</span>
            <span className="font-semibold" style={{ color: data.barColor }}>
              {data.statusText}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom Tooltip for Area/Trend Chart
  const CustomTrendTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="rounded-lg bg-[#0B1120] border border-[#1F2937] p-3 shadow-2xl text-xs space-y-1.5">
          <p className="font-bold text-white mb-1">{label}</p>
          {data.actualSpend !== null && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-cyan-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                Actual Spent:
              </span>
              <span className="font-bold text-white">
                ₹{data.actualSpend.toLocaleString('en-IN')}
              </span>
            </div>
          )}
          {data.projectedSpend && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-amber-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Projected Trajectory:
              </span>
              <span className="font-bold text-amber-300">
                ₹{data.projectedSpend.toLocaleString('en-IN')}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-4 text-gray-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-gray-500" />
              Ideal Safe Path:
            </span>
            <span className="font-medium text-gray-300">
              ₹{data.idealPacing.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="pt-1 border-t border-[#1F2937] text-[10px] text-gray-500">
            Warning Trigger Level: ₹{data.warningLimit.toLocaleString('en-IN')}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 3A. Left: Category-Wise Budget vs. Actual Spend */}
      <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-5 shadow-lg flex flex-col justify-between">
        <div>
          {/* Clear Title & Subtitle */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                Budget vs. Actual Spend
              </h3>
              <p className="text-xs text-gray-400">
                Compare allotted caps vs. actual UPI spending by category
              </p>
            </div>
          </div>

          {/* Top Interactive Legend */}
          <div className="flex items-center gap-4 text-xs mt-2 mb-4 pb-3 border-b border-[#1F2937]/80">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#2563EB]" />
              <span className="text-gray-300 font-medium">Allotted Budget</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="flex gap-0.5">
                <span className="w-2 h-3 rounded-sm bg-emerald-500" />
                <span className="w-2 h-3 rounded-sm bg-amber-500" />
                <span className="w-2 h-3 rounded-sm bg-red-500" />
              </div>
              <span className="text-gray-300 font-medium">
                Actual Spend (Green safe, Orange near-limit, Red over-limit)
              </span>
            </div>
          </div>
        </div>

        {/* Clustered Bar Chart */}
        <div className="w-full h-80 pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={barData}
              margin={{ top: 20, right: 10, left: 0, bottom: 25 }}
              barGap={4}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#1F2937"
                vertical={false}
              />
              <XAxis
                dataKey="category"
                stroke="#6B7280"
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
                tickLine={false}
              />
              <YAxis
                stroke="#6B7280"
                tick={{ fill: '#9CA3AF', fontSize: 11 }}
                tickFormatter={(v) => `₹${v}`}
                ticks={[0, 1000, 2000, 3000]}
                domain={[0, 3500]}
                tickLine={false}
              />
              <Tooltip content={<CustomBarTooltip />} />

              {/* Allotted Bar (Solid Blue/Grey) */}
              <Bar
                dataKey="allotted"
                name="Allotted Budget"
                fill="#2563EB"
                radius={[4, 4, 0, 0]}
                label={{
                  position: 'top',
                  fill: '#93C5FD',
                  fontSize: 10,
                  formatter: (val: any) => `₹${val}`,
                }}
              />

              {/* Actual Spend Bar */}
              <Bar
                dataKey="spent"
                name="Actual Spend"
                radius={[4, 4, 0, 0]}
                label={{
                  position: 'top',
                  fill: '#F3F4F6',
                  fontSize: 10,
                  fontWeight: 'bold',
                  formatter: (val: any) => `₹${val}`,
                }}
                shape={(props: any) => {
                  const { fill, x, y, width, height, payload } = props;
                  return (
                    <rect
                      x={x}
                      y={y}
                      width={width}
                      height={height}
                      fill={payload.barColor}
                      rx={4}
                      ry={4}
                    />
                  );
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Status Indicators below chart */}
        <div className="grid grid-cols-5 gap-1 pt-3 border-t border-[#1F2937] text-center">
          {barData.map((b) => (
            <div key={b.category} className="text-[11px]">
              <span
                className={`font-semibold px-1 py-0.5 rounded text-[10px] ${
                  b.status === 'danger'
                    ? 'text-red-400 bg-red-500/10'
                    : b.status === 'warning'
                    ? 'text-amber-400 bg-amber-500/10'
                    : 'text-emerald-400 bg-emerald-500/10'
                }`}
              >
                {b.statusText}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 3B. Right: Cumulative Spending Trend (Recharts Area/Line Chart) */}
      <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-5 shadow-lg flex flex-col justify-between">
        <div>
          {/* Clear Title & Subtitle */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                Daily Spending Trend
              </h3>
              <p className="text-xs text-gray-400">
                Track total spend pacing against the safe pacing line
              </p>
            </div>
          </div>

          {/* Informative Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs mt-2 mb-4 pb-3 border-b border-[#1F2937]/80">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-cyan-500" />
              <span className="text-gray-300 font-medium">
                Your Spending (Solid Gradient Line)
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-gray-400 border-t border-dashed border-gray-400" />
              <span className="text-gray-400 font-medium">
                Ideal Pacing Path (Grey Dotted Line to ₹10,000 max)
              </span>
            </div>
          </div>
        </div>

        {/* Area / Line Chart with Visual Annotations */}
        <div className="w-full h-80 relative pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={dailyPacingData}
              margin={{ top: 25, right: 20, left: 0, bottom: 20 }}
            >
              <defs>
                <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="projectedGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.0} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#1F2937"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                stroke="#6B7280"
                tick={{ fill: '#9CA3AF', fontSize: 11 }}
                ticks={['Day 1', 'Day 5', 'Day 10', 'Day 15', `Day ${currentDay} (Today)`, 'Day 25', 'Day 30 (End)']}
                tickLine={false}
              />
              <YAxis
                stroke="#6B7280"
                tick={{ fill: '#9CA3AF', fontSize: 11 }}
                tickFormatter={(v) => `₹${v}`}
                domain={[0, 11000]}
                ticks={[0, 2500, 5000, 7500, 10000]}
                tickLine={false}
              />
              <Tooltip content={<CustomTrendTooltip />} />

              {/* Horizontal Warning Threshold Line at 80% (₹8,000) */}
              <ReferenceLine
                y={totalBudget * 0.8}
                stroke="#F59E0B"
                strokeDasharray="4 4"
                strokeOpacity={0.6}
                label={{
                  value: '80% Warning Limit (₹8,000)',
                  position: 'insideTopLeft',
                  fill: '#F59E0B',
                  fontSize: 10,
                  offset: 5,
                }}
              />

              {/* Total Monthly Budget Cap Line at ₹10,000 */}
              <ReferenceLine
                y={totalBudget}
                stroke="#EF4444"
                strokeDasharray="3 3"
                strokeOpacity={0.4}
                label={{
                  value: 'Monthly Cap (₹10,000)',
                  position: 'insideBottomRight',
                  fill: '#EF4444',
                  fontSize: 10,
                }}
              />

              {/* Vertical Dashed Marker on Day 20 (Today) */}
              <ReferenceLine
                x={`Day ${currentDay} (Today)`}
                stroke="#38BDF8"
                strokeDasharray="3 3"
                label={{
                  value: `Today (Day ${currentDay}) • Spent ₹${report.totalSpent.toLocaleString('en-IN')}`,
                  position: 'top',
                  fill: '#38BDF8',
                  fontSize: 10,
                  fontWeight: 'bold',
                }}
              />

              {/* Ideal Pacing Path (Grey Dotted Line to ₹10,000 max) */}
              <Line
                type="linear"
                dataKey="idealPacing"
                stroke="#6B7280"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
                name="Ideal Pacing Path"
              />

              {/* Actual Spending (Solid Gradient Line with Under-Fill) */}
              <Area
                type="monotone"
                dataKey="actualSpend"
                stroke="#06B6D4"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#spendGradient)"
                name="Your Spending"
                dot={{ r: 3, fill: '#06B6D4', strokeWidth: 1, stroke: '#FFFFFF' }}
              />

              {/* Projected Trajectory Line */}
              <Area
                type="monotone"
                dataKey="projectedSpend"
                stroke="#F59E0B"
                strokeWidth={2}
                strokeDasharray="4 3"
                fillOpacity={1}
                fill="url(#projectedGradient)"
                name="Projected Trajectory"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Predictive Over-Budget Warning Annotation Banner */}
        <div className="mt-2 pt-2.5 border-t border-[#1F2937] flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-lg border border-amber-500/20 w-full">
            <span className="font-bold">⚠️ Warning:</span>
            <span>
              Projected to exceed ₹10,000 cap by <strong>Day 26</strong> based on current ₹
              {report.dailyBurnRateActual}/day burn trajectory.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
