import React from 'react';
import { AlertTriangle, TrendingDown, CheckCircle2, ShieldAlert } from 'lucide-react';
import { BudgetImpactPreview as BudgetImpactType } from '../../services/paymentProcessor';

interface BudgetImpactPreviewProps {
  impact: BudgetImpactType | null;
  paymentAmount: number;
}

export const BudgetImpactPreview: React.FC<BudgetImpactPreviewProps> = ({
  impact,
  paymentAmount
}) => {
  if (!impact || paymentAmount <= 0) {
    return (
      <div className="bg-[#141C2A]/60 border border-[#1F2E45] rounded-3xl p-4 text-center">
        <p className="text-xs text-slate-500">
          Enter an amount and select a reason to see the live budget impact preview.
        </p>
      </div>
    );
  }

  const isWarning = impact.warning_level === 'warning_amber';
  const isExceeded = impact.warning_level === 'exceeded_coral';

  // Card themes depending on status
  const cardBorderClass = isExceeded
    ? 'border-red-500/60 bg-red-950/20'
    : isWarning
    ? 'border-amber-500/60 bg-amber-950/20'
    : 'border-emerald-500/30 bg-[#141C2A]';

  const categoryProgressPercent = Math.min(
    100,
    Math.round(
      ((impact.current_category_spent + paymentAmount) / (impact.category_allocated || 1)) * 100
    )
  );

  return (
    <div
      role="region"
      aria-label="Live Budget Impact Preview"
      className={`border rounded-3xl p-5 shadow-lg transition-all duration-200 ${cardBorderClass}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          {isExceeded ? (
            <ShieldAlert className="w-4 h-4 text-red-400" />
          ) : isWarning ? (
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          )}
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Live Budget Impact Preview
          </span>
        </div>

        {/* Warning Badge */}
        {isExceeded ? (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 animate-pulse">
            Budget Exceeded
          </span>
        ) : isWarning ? (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
            Budget Warning
          </span>
        ) : (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            Within Budget
          </span>
        )}
      </div>

      {/* Main Impact Metrics */}
      <div className="space-y-3">
        {/* Category Impact Row */}
        <div>
          <div className="flex justify-between items-baseline text-xs mb-1">
            <span className="text-slate-300 font-medium">{impact.category_name} Remaining:</span>
            <span className="font-mono text-slate-100 tabular-nums">
              ₹{impact.current_category_remaining.toLocaleString('en-IN')} →{' '}
              <strong
                className={`font-semibold ${
                  impact.projected_category_remaining < 0
                    ? 'text-red-400'
                    : isWarning
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }`}
              >
                ₹{impact.projected_category_remaining.toLocaleString('en-IN')}
              </strong>
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-[#0B0F17] rounded-full h-2 overflow-hidden border border-[#1F2E45]">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                categoryProgressPercent >= 100
                  ? 'bg-red-500'
                  : categoryProgressPercent > 80
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min(100, categoryProgressPercent)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-400 mt-1">
            <span>Allocated: ₹{impact.category_allocated.toLocaleString('en-IN')}</span>
            <span>{categoryProgressPercent}% utilized</span>
          </div>
        </div>

        {/* Total Monthly Student Budget Impact */}
        <div className="pt-2 border-t border-[#1F2E45]/40 flex justify-between items-center text-xs">
          <span className="text-slate-400">Total Monthly Remaining:</span>
          <span className="font-mono tabular-nums text-slate-300">
            ₹{impact.current_total_remaining.toLocaleString('en-IN')} →{' '}
            <span
              className={
                impact.projected_total_remaining < 0
                  ? 'text-red-400 font-semibold'
                  : 'text-slate-100 font-medium'
              }
            >
              ₹{impact.projected_total_remaining.toLocaleString('en-IN')}
            </span>
          </span>
        </div>

        {/* Non-blocking Warning Message Banner */}
        {impact.warning_message && (
          <div
            className={`p-2.5 rounded-xl text-xs flex items-start space-x-2 ${
              isExceeded
                ? 'bg-red-500/10 text-red-300 border border-red-500/20'
                : 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
            }`}
          >
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span className="leading-snug">{impact.warning_message}</span>
          </div>
        )}
      </div>
    </div>
  );
};
