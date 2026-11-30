import React from 'react';
import {
  Wallet,
  ArrowUpRight,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import { BudgetAnalysisReport } from '../shared/schemas';

interface KPICardsProps {
  report: BudgetAnalysisReport;
}

export const KPICards: React.FC<KPICardsProps> = ({ report }) => {
  const {
    totalBudget,
    totalSpent,
    remainingBalance,
    safeDailySpend,
    daysRemaining,
    currentDay,
    totalDays,
    overallPercentage,
    overallStatus,
  } = report;

  // Format currency
  const formatINR = (val: number) => `₹${val.toLocaleString('en-IN')}`;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Total Monthly Budget */}
      <div className="relative overflow-hidden rounded-xl bg-[#111827] border border-[#1F2937] p-5 shadow-lg transition-all hover:border-gray-700">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Total Monthly Budget
          </span>
          <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {formatINR(totalBudget)}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs text-gray-400 mt-3 pt-2.5 border-t border-[#1F2937]/70">
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-gray-500" />
            Day {currentDay} of {totalDays}
          </span>
          <span className="text-cyan-400 font-medium">{daysRemaining} days left</span>
        </div>
      </div>

      {/* 2. Total UPI Spent */}
      <div className="relative overflow-hidden rounded-xl bg-[#111827] border border-[#1F2937] p-5 shadow-lg transition-all hover:border-gray-700">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Total UPI Spent
          </span>
          <div
            className={`p-2 rounded-lg ${
              overallStatus === 'danger'
                ? 'bg-red-500/10 text-red-400'
                : overallStatus === 'warning'
                ? 'bg-amber-500/10 text-amber-400'
                : 'bg-emerald-500/10 text-emerald-400'
            }`}
          >
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>
        <div className="flex items-baseline gap-2 mb-1">
          <span
            className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
              overallStatus === 'danger'
                ? 'text-red-400'
                : overallStatus === 'warning'
                ? 'text-amber-400'
                : 'text-emerald-400'
            }`}
          >
            {formatINR(totalSpent)}
          </span>
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full ${
              overallStatus === 'danger'
                ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                : overallStatus === 'warning'
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
            }`}
          >
            {overallPercentage}%
          </span>
        </div>
        <div className="flex items-center justify-between text-xs text-gray-400 mt-3 pt-2.5 border-t border-[#1F2937]/70">
          <span className="flex items-center gap-1 text-amber-400/90 font-medium">
            <AlertTriangle className="w-3.5 h-3.5" />
            Nearing 80% threshold
          </span>
          <span>Burn: ₹{report.dailyBurnRateActual}/day</span>
        </div>
      </div>

      {/* 3. Remaining Balance */}
      <div className="relative overflow-hidden rounded-xl bg-[#111827] border border-[#1F2937] p-5 shadow-lg transition-all hover:border-gray-700">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Remaining Balance
          </span>
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {formatINR(remainingBalance)}
          </span>
          <span className="text-xs text-gray-400 font-medium">unspent</span>
        </div>
        <div className="flex items-center justify-between text-xs text-gray-400 mt-3 pt-2.5 border-t border-[#1F2937]/70">
          <span>Savings cushion</span>
          <span className="text-emerald-400 font-semibold">{100 - overallPercentage}% intact</span>
        </div>
      </div>

      {/* 4. Safe Daily Spend */}
      <div className="relative overflow-hidden rounded-xl bg-[#111827] border border-[#1F2937] p-5 shadow-lg transition-all hover:border-gray-700">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Safe Daily Spend
          </span>
          <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            ₹{safeDailySpend}
          </span>
          <span className="text-sm font-semibold text-gray-400">/day</span>
        </div>
        <div className="flex items-center justify-between text-xs text-gray-400 mt-3 pt-2.5 border-t border-[#1F2937]/70">
          <span className="text-gray-400">Remaining Balance / Days</span>
          <span className="text-purple-400 font-semibold">{daysRemaining} days left</span>
        </div>
      </div>
    </div>
  );
};
