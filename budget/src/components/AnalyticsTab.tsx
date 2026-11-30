import React from 'react';
import {
  LineChart,
  TrendingDown,
  Target,
  Sparkles,
  PieChart as PieIcon,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { BudgetAnalysisReport, BudgetPlan } from '../shared/schemas';
import { AnalyticsCharts } from './AnalyticsCharts';

interface AnalyticsTabProps {
  report: BudgetAnalysisReport;
  budgetPlan: BudgetPlan;
  onNavigateToPlanner: () => void;
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({
  report,
  budgetPlan,
  onNavigateToPlanner,
}) => {
  const {
    totalBudget,
    totalSpent,
    remainingBalance,
    dailyBurnRateActual,
    safeDailySpend,
    daysRemaining,
    projectedEndSpend,
    projectedExceedDay,
    categoryBreakdown,
  } = report;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1F2937]">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
            <LineChart className="w-6 h-6 text-cyan-400" />
            Financial Analytics & Forecasting
          </h1>
          <p className="text-xs sm:text-sm text-gray-400">
            Predictive burn-rate analysis, spending velocity metrics, and projected savings
          </p>
        </div>
        <button
          onClick={onNavigateToPlanner}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] border border-[#1F2937] hover:border-gray-600 text-xs text-cyan-400 transition-colors"
        >
          <span>Adjust Caps</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Burn-Rate & Forecasting Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-4 shadow-lg">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Daily Burn Velocity
          </span>
          <p className="text-2xl font-bold text-white mt-1">₹{dailyBurnRateActual}/day</p>
          <p className="text-[11px] text-amber-400 mt-2">
            Higher than safe pace (₹{safeDailySpend}/day)
          </p>
        </div>

        <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-4 shadow-lg">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Projected Month-End Spend
          </span>
          <p className="text-2xl font-bold text-red-400 mt-1">
            ₹{projectedEndSpend.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-gray-400 mt-2">
            ₹{(projectedEndSpend - totalBudget).toLocaleString('en-IN')} over total budget
          </p>
        </div>

        <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-4 shadow-lg">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Predicted Exceed Date
          </span>
          <p className="text-2xl font-bold text-amber-400 mt-1">
            Day {projectedExceedDay} of 30
          </p>
          <p className="text-[11px] text-gray-400 mt-2">10 days remaining in cycle</p>
        </div>

        <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-4 shadow-lg">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Max Potential Savings
          </span>
          <p className="text-2xl font-bold text-emerald-400 mt-1">
            ₹{report.projectedRemainingSavings.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-emerald-400/80 mt-2">If safe daily spend is followed</p>
        </div>
      </div>

      {/* Main Two-Column Charts Grid */}
      <AnalyticsCharts report={report} />

      {/* Category Efficiency Table */}
      <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-5 shadow-lg">
        <h3 className="text-base font-bold text-white mb-3 flex items-center gap-2">
          <PieIcon className="w-4 h-4 text-cyan-400" />
          Category Efficiency & Spend Pacing Breakdown
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1F2937] text-gray-400 uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Allotted Cap</th>
                <th className="py-2.5 px-3">Actual Spent</th>
                <th className="py-2.5 px-3">Remaining</th>
                <th className="py-2.5 px-3">Burn / Day</th>
                <th className="py-2.5 px-3">Month-End Projection</th>
                <th className="py-2.5 px-3">Health Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2937]/70">
              {categoryBreakdown.map((cat) => (
                <tr key={cat.categoryId} className="hover:bg-[#151F33]">
                  <td className="py-3 px-3 font-semibold text-white">{cat.name}</td>
                  <td className="py-3 px-3 text-gray-300">₹{cat.allotted.toLocaleString('en-IN')}</td>
                  <td className="py-3 px-3 font-bold text-white">₹{cat.spent.toLocaleString('en-IN')}</td>
                  <td className="py-3 px-3 text-gray-300">₹{cat.remaining.toLocaleString('en-IN')}</td>
                  <td className="py-3 px-3 text-gray-400">₹{cat.burnRateDaily}/day</td>
                  <td className="py-3 px-3 text-gray-300">₹{cat.projectedSpend.toLocaleString('en-IN')}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        cat.status === 'danger'
                          ? 'bg-red-500/20 text-red-400'
                          : cat.status === 'warning'
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-emerald-500/20 text-emerald-400'
                      }`}
                    >
                      {cat.percentage}% {cat.status === 'danger' ? '⚠️ OVER' : cat.status.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
