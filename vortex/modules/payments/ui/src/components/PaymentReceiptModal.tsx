import React, { useState } from 'react';
import {
  Check,
  Copy,
  CheckCheck,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Layers,
  Sparkles,
  Edit2
} from 'lucide-react';
import { TransactionLog } from '../../../../shared/schemas/transaction';
import { BudgetPlan } from '../../../../shared/schemas/budget';

interface PaymentReceiptModalProps {
  transaction: TransactionLog | null;
  budgetPlan: BudgetPlan;
  onClose: () => void;
  onUpdateCategory: (txId: string, newCategoryId: string) => void;
  recentTransactions: TransactionLog[];
}

export const PaymentReceiptModal: React.FC<PaymentReceiptModalProps> = ({
  transaction,
  budgetPlan,
  onClose,
  onUpdateCategory,
  recentTransactions
}) => {
  const [copied, setCopied] = useState(false);
  const [editingCategory, setEditingCategory] = useState(false);
  const [selectedCatId, setSelectedCatId] = useState(transaction?.category_id || 'uncategorized');

  if (!transaction) return null;

  const handleCopyUTR = () => {
    if (transaction.reference_id) {
      navigator.clipboard.writeText(transaction.reference_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSaveCategoryEdit = () => {
    onUpdateCategory(transaction.tx_id, selectedCatId);
    setEditingCategory(false);
  };

  // Compute category progress for this transaction
  const category = budgetPlan.categories.find(c => c.category_id === transaction.category_id) || {
    category_id: transaction.category_id,
    name: 'General Student Expense',
    allocated_amount: 1000
  };

  const categoryTransactions = recentTransactions.filter(
    t => t.category_id === transaction.category_id
  );
  const totalCategorySpent = categoryTransactions.reduce((acc, t) => acc + t.amount, 0);
  const categoryRemaining = category.allocated_amount - totalCategorySpent;
  const categoryPercent = Math.min(
    100,
    Math.round((totalCategorySpent / (category.allocated_amount || 1)) * 100)
  );

  const totalMonthlySpent = recentTransactions.reduce((acc, t) => acc + t.amount, 0);
  const totalMonthlyRemaining = budgetPlan.total_budget - totalMonthlySpent;

  const formattedDate = new Date(transaction.timestamp).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Payment Confirmation Receipt"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto"
    >
      <div className="relative w-full max-w-xl bg-[#141C2A] border border-[#1F2E45] rounded-3xl p-6 sm:p-8 shadow-2xl my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Animated Emerald Checkmark */}
        <div className="flex flex-col items-center text-center">
          <div className="relative w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-400/40 flex items-center justify-center shadow-[0_0_40px_rgba(16,185,129,0.3)] mb-4">
            <div className="w-14 h-14 rounded-full bg-emerald-500 flex items-center justify-center text-slate-950 shadow-lg animate-bounce">
              <Check className="w-8 h-8 stroke-[3]" />
            </div>
          </div>

          <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 uppercase tracking-widest mb-1.5">
            Payment Successful
          </span>

          {/* Hero Amount */}
          <div className="text-4xl sm:text-5xl font-extrabold text-slate-100 font-mono tracking-tight tabular-nums my-2">
            ₹{transaction.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>

          <p className="text-sm text-slate-300 font-medium">
            Paid to <strong className="text-white">{transaction.payee_name || transaction.merchant_or_note}</strong>
          </p>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            {transaction.payee_handle || 'Campus UPI'}
          </p>
        </div>

        {/* Receipt Key-Value Details */}
        <div className="my-6 p-4 rounded-2xl bg-[#0B0F17] border border-[#1F2E45] space-y-2.5 text-xs">
          <div className="flex justify-between items-center text-slate-300">
            <span className="text-slate-400">Payment Reason:</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141C2A] text-emerald-300 border border-[#1F2E45] font-medium">
              <Sparkles className="w-3 h-3 text-emerald-400" />
              {transaction.payment_reason || 'Student Expense'}
            </span>
          </div>

          {transaction.is_student_friendly && (
            <div className="flex justify-between items-center text-slate-300">
              <span className="text-slate-400">Classification:</span>
              <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" /> Student-Friendly / Essential
              </span>
            </div>
          )}

          {transaction.custom_note && (
            <div className="flex justify-between items-center text-slate-300">
              <span className="text-slate-400">Note:</span>
              <span className="text-slate-200 italic">"{transaction.custom_note}"</span>
            </div>
          )}

          <div className="flex justify-between items-center text-slate-300">
            <span className="text-slate-400 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-500" /> Date & Time:
            </span>
            <span className="font-mono text-slate-200">{formattedDate}</span>
          </div>

          {/* Simulated UTR with Copy Button */}
          <div className="flex justify-between items-center pt-2 border-t border-[#1F2E45]/80">
            <span className="text-slate-400">UPI Ref (UTR):</span>
            <div className="flex items-center space-x-1.5">
              <span className="font-mono text-slate-200 tracking-wider">
                {transaction.reference_id || '410928192384'}
              </span>
              <button
                type="button"
                onClick={handleCopyUTR}
                aria-label="Copy UTR reference number"
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-emerald-400 transition"
              >
                {copied ? (
                  <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* TWO INTEGRATED SECTIONS DIRECTLY BELOW RECEIPT                 */}
        {/* ============================================================== */}
        <div className="space-y-4 pt-2">
          {/* Section 1: Budget Planner Compact View */}
          <div className="p-4 rounded-2xl bg-[#0B0F17] border border-emerald-500/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" /> Budget Planner Status
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-300">
                Monthly Left: <strong className="text-white">₹{totalMonthlyRemaining.toLocaleString('en-IN')}</strong>
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-300">
                <span>{category.name} Balance:</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-300">
                  ₹{categoryRemaining.toLocaleString('en-IN')} remaining
                </span>
              </div>
              <div className="w-full bg-[#141C2A] rounded-full h-2 overflow-hidden border border-[#1F2E45]">
                <div
                  className={`h-full rounded-full transition-all ${
                    categoryPercent >= 100
                      ? 'bg-red-500'
                      : categoryPercent > 80
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.min(100, categoryPercent)}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-400">
                ₹{totalCategorySpent.toLocaleString('en-IN')} of ₹
                {category.allocated_amount.toLocaleString('en-IN')} spent ({categoryPercent}%)
              </p>
            </div>
          </div>

          {/* Section 2: Expense Tracker Compact View */}
          <div className="p-4 rounded-2xl bg-[#0B0F17] border border-[#1F2E45]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Expense Tracker
              </span>
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20">
                Just Logged
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-[#141C2A] border border-emerald-500/30 flex items-center justify-between text-xs">
              <div>
                <p className="font-medium text-white">{transaction.merchant_or_note}</p>
                <p className="text-[11px] text-slate-400">
                  Tag: <span className="text-emerald-300">{category.name}</span>
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <span className="font-mono font-bold text-slate-100 tabular-nums">
                  -₹{transaction.amount.toLocaleString('en-IN')}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingCategory(!editingCategory)}
                  aria-label="Edit category"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition"
                  title="Edit Category"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Quick Category Editor Dropdown */}
            {editingCategory && (
              <div className="mt-2.5 p-3 rounded-xl bg-[#141C2A] border border-[#1F2E45] space-y-2">
                <label className="block text-[11px] font-semibold text-slate-300">
                  Change Category:
                </label>
                <div className="flex gap-2">
                  <select
                    value={selectedCatId}
                    onChange={e => setSelectedCatId(e.target.value)}
                    className="flex-1 bg-[#0B0F17] border border-[#1F2E45] rounded-xl px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
                  >
                    {budgetPlan.categories.map(c => (
                      <option key={c.category_id} value={c.category_id}>
                        {c.name}
                      </option>
                    ))}
                    <option value="uncategorized">Uncategorized</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleSaveCategoryEdit}
                    className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs rounded-xl"
                  >
                    Save
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom CTA to Close / Done */}
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-2xl shadow-lg transition active:scale-[0.99] flex items-center justify-center gap-2"
        >
          <span>Done & Back to Payments</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
