import React, { useState } from 'react';
import {
  UtensilsCrossed,
  ShoppingBag,
  Compass,
  GraduationCap,
  Gamepad2,
  Ticket,
  Zap,
  Coffee,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { CategoryAnalysis, Transaction } from '../shared/schemas';

interface CategoryHealthGridProps {
  categories: CategoryAnalysis[];
  transactions: Transaction[];
  onOpenGatewayWithCategory?: (catId: string) => void;
}

export const CategoryHealthGrid: React.FC<CategoryHealthGridProps> = ({
  categories,
  transactions,
}) => {
  // Toggle inline drill-down per category
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>('travel');

  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'UtensilsCrossed':
      case 'Coffee':
        return <UtensilsCrossed className="w-4 h-4" />;
      case 'ShoppingBag':
        return <ShoppingBag className="w-4 h-4" />;
      case 'Compass':
        return <Compass className="w-4 h-4" />;
      case 'GraduationCap':
        return <GraduationCap className="w-4 h-4" />;
      case 'Gamepad2':
        return <Gamepad2 className="w-4 h-4" />;
      case 'Ticket':
        return <Ticket className="w-4 h-4" />;
      case 'Zap':
        return <Zap className="w-4 h-4" />;
      default:
        return <ShoppingBag className="w-4 h-4" />;
    }
  };

  const toggleCategory = (catId: string) => {
    setExpandedCategoryId((prev) => (prev === catId ? null : catId));
  };

  return (
    <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-5 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            Category Health Breakdown
          </h2>
          <p className="text-xs text-gray-400">
            Real-time spend vs. allotted caps. Click any category to inspect inline transaction drill-down.
          </p>
        </div>
      </div>

      {/* 2-Column Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map((cat) => {
          const isExpanded = expandedCategoryId === cat.categoryId;
          const isDanger = cat.status === 'danger';
          const isWarning = cat.status === 'warning';

          // Progress bar color styling
          let barBg = 'bg-emerald-500';
          let textColor = 'text-emerald-400';
          let borderHighlight = 'border-[#1F2937]';
          let badgeBg = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';

          if (isDanger) {
            barBg = 'bg-red-500';
            textColor = 'text-red-400';
            borderHighlight = 'border-red-500/40 bg-red-950/10';
            badgeBg = 'bg-red-500/20 text-red-400 border-red-500/30';
          } else if (isWarning) {
            barBg = 'bg-amber-500';
            textColor = 'text-amber-400';
            borderHighlight = 'border-amber-500/40 bg-amber-950/10';
            badgeBg = 'bg-amber-500/20 text-amber-400 border-amber-500/30';
          }

          // Transactions for this category
          const catTransactions = transactions.filter(
            (t) => t.categoryId === cat.categoryId && t.status !== 'Pending'
          );

          return (
            <div
              key={cat.categoryId}
              className={`rounded-xl border ${borderHighlight} bg-[#141E33] p-4 transition-all duration-200 hover:border-gray-600`}
            >
              {/* Card Header & Ratio */}
              <div
                onClick={() => toggleCategory(cat.categoryId)}
                className="cursor-pointer select-none"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`p-2 rounded-lg ${
                        isDanger
                          ? 'bg-red-500/20 text-red-400'
                          : isWarning
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-emerald-500/20 text-emerald-400'
                      }`}
                    >
                      {getCategoryIcon(cat.iconName)}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                        {cat.name}
                        {isDanger && (
                          <span title="Over Budget!">
                            <AlertTriangle className="w-3.5 h-3.5 text-red-400 inline" />
                          </span>
                        )}
                      </h3>
                      <p className="text-[11px] text-gray-400">
                        Daily burn: ~₹{cat.burnRateDaily}/day
                      </p>
                    </div>
                  </div>

                  {/* Percentage Badge */}
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${badgeBg}`}
                    >
                      {cat.percentage}%
                    </span>
                    <button
                      className="text-gray-400 hover:text-white p-1 rounded"
                      aria-label="Toggle details"
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-cyan-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Explicit Spent Out of Allotted Display */}
                <div className="flex items-baseline justify-between mb-1.5 text-xs">
                  <span className="text-gray-300 font-medium">
                    <strong className={`font-bold ${textColor}`}>
                      ₹{cat.spent.toLocaleString('en-IN')}
                    </strong>{' '}
                    <span className="text-gray-400">of</span>{' '}
                    <span className="text-gray-200">₹{cat.allotted.toLocaleString('en-IN')}</span>
                  </span>
                  <span className="text-[11px] text-gray-400">
                    {cat.remaining > 0
                      ? `₹${cat.remaining.toLocaleString('en-IN')} remaining`
                      : `₹${(cat.spent - cat.allotted).toLocaleString('en-IN')} over cap`}
                  </span>
                </div>

                {/* Color-Coded Progress Bar */}
                <div className="w-full h-2 rounded-full bg-[#1F2937] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barBg}`}
                    style={{ width: `${Math.min(100, cat.percentage)}%` }}
                  />
                </div>
              </div>

              {/* Clickable Inline Drill-Down List */}
              {isExpanded && (
                <div className="mt-3.5 pt-3 border-t border-[#1F2937] space-y-2 animate-fadeIn">
                  <div className="flex items-center justify-between text-xs text-gray-400 font-medium mb-1">
                    <span className="flex items-center gap-1.5 text-cyan-400">
                      <Clock className="w-3.5 h-3.5" />
                      {cat.name} Transactions (This Month)
                    </span>
                    <span className="text-[11px] text-gray-400">
                      Total: ₹{cat.spent.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                    {catTransactions.length === 0 ? (
                      <p className="text-xs text-gray-500 italic py-2 text-center">
                        No transactions recorded in this category yet.
                      </p>
                    ) : (
                      catTransactions.map((tx) => (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between p-2 rounded-lg bg-[#0B1120]/80 border border-[#1F2937]/70 text-xs hover:border-gray-600 transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                            <div>
                              <p className="font-semibold text-gray-200 leading-tight">
                                {tx.merchant}
                              </p>
                              <p className="text-[10px] text-gray-400 leading-tight">
                                {tx.date.split(',')[0]} • {tx.paymentMode}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="font-bold text-gray-100">
                              -₹{tx.amount.toLocaleString('en-IN')}
                            </span>
                            {tx.status === 'Warning Alert' && (
                              <span className="block text-[9px] text-amber-400 font-medium">
                                Alert
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
