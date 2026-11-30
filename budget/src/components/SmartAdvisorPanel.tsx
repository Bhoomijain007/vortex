import React from 'react';
import {
  AlertTriangle,
  Lightbulb,
  ArrowRightLeft,
  CheckCircle,
  TrendingDown,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { BudgetAnalysisReport } from '../shared/schemas';

interface SmartAdvisorPanelProps {
  report: BudgetAnalysisReport;
  onApplyReallocation: (fromCatId: string, toCatId: string, amount: number) => void;
}

export const SmartAdvisorPanel: React.FC<SmartAdvisorPanelProps> = ({
  report,
  onApplyReallocation,
}) => {
  const {
    categoryBreakdown,
    reallocationSuggestions,
    projectedExceedDay,
    safeDailySpend,
  } = report;

  const academicsOver = categoryBreakdown.find((c) => c.categoryId === 'academics');
  const foodNear = categoryBreakdown.find((c) => c.categoryId === 'food');
  const shoppingNear = categoryBreakdown.find((c) => c.categoryId === 'shopping');

  return (
    <div className="rounded-xl bg-gradient-to-br from-[#111827] via-[#131F37] to-[#111827] border border-cyan-500/30 p-5 shadow-xl relative overflow-hidden">
      {/* Decorative background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-[#1F2937]">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              Smart Budget Advisor & Actionable Plans
            </h2>
            <p className="text-xs text-gray-400">
              AI-driven insights for Team Vortex with real-time budget reallocation
            </p>
          </div>
        </div>

        {/* Predictive Warning Chip */}
        {projectedExceedDay && (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Pacing Alert: Cap predicted to exceed by Day {projectedExceedDay}</span>
          </div>
        )}
      </div>

      {/* Prominent Warnings & Actionable Solutions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        {/* Solution 1: Food & Dining */}
        <div className="p-3.5 rounded-xl bg-[#0B1120]/80 border border-amber-500/30 space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
              <TrendingDown className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-amber-300">
              Warning: Food & Dining near limit ({foodNear?.percentage || 84}%)
            </span>
          </div>
          <p className="text-xs text-gray-300 leading-relaxed">
            <strong className="text-white">Cap food delivery:</strong> Skip Swiggy and use campus
            mess / home meals.
          </p>
          <div className="pt-1 text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5" />
            Estimated savings: Save ₹150+ /day
          </div>
        </div>

        {/* Solution 2: Public Transit / Travel */}
        <div className="p-3.5 rounded-xl bg-[#0B1120]/80 border border-emerald-500/30 space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
              <ShieldAlert className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-emerald-300">
              Travel Optimization (Healthy 70%)
            </span>
          </div>
          <p className="text-xs text-gray-300 leading-relaxed">
            <strong className="text-white">Consider public transit:</strong> Prefer metro over
            private cabs/autos to stay comfortably within the travel budget.
          </p>
          <div className="pt-1 text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5" />
            Keeps daily transit burn ~₹35/day
          </div>
        </div>

        {/* Solution 3: Academics Overspend Mitigation */}
        <div className="p-3.5 rounded-xl bg-[#0B1120]/80 border border-red-500/30 space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-red-500/20 text-red-400">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-red-300">
              Over-budget: Academics at {academicsOver?.percentage || 120}%
            </span>
          </div>
          <p className="text-xs text-gray-300 leading-relaxed">
            <strong className="text-white">Essential study expenses:</strong> Textbook purchases
            exceeded original monthly cap by ₹240.
          </p>
          <div className="pt-1 text-[11px] font-semibold text-cyan-400 flex items-center gap-1">
            <Lightbulb className="w-3.5 h-3.5" />
            Compensate via surplus in Shopping / Leisure
          </div>
        </div>
      </div>

      {/* Role 3 Smart Reallocation Proposal Card */}
      {reallocationSuggestions.length > 0 && (
        <div className="p-4 rounded-xl bg-cyan-950/20 border border-cyan-500/40 mt-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 shrink-0 mt-0.5">
                <ArrowRightLeft className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs uppercase tracking-wider font-bold text-cyan-400">
                    Smart Reallocation Suggestion
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-medium border border-emerald-500/30">
                    Recommended by Role 3 Intelligence
                  </span>
                </div>
                <p className="text-sm font-semibold text-white mt-1">
                  {reallocationSuggestions[0].reason}
                </p>
                <p className="text-xs text-gray-300 mt-0.5">
                  {reallocationSuggestions[0].impactText} (Target Safe Daily Spend: ₹{safeDailySpend}/day)
                </p>
              </div>
            </div>

            <button
              onClick={() =>
                onApplyReallocation(
                  reallocationSuggestions[0].fromCategoryId,
                  reallocationSuggestions[0].toCategoryId,
                  reallocationSuggestions[0].suggestedShiftAmount
                )
              }
              className="sm:self-center shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold shadow-lg shadow-cyan-500/20 transition-all cursor-pointer"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              Apply ₹{reallocationSuggestions[0].suggestedShiftAmount} Shift
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
