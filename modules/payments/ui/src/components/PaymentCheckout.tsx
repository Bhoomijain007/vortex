import React, { useState, useEffect } from 'react';
import { QrCode, ArrowRight, AlertCircle } from 'lucide-react';
import { UPIPayee, PaymentReasonOption } from '../../../../shared/schemas/payment';
import { BudgetPlan } from '../../../../shared/schemas/budget';
import { TransactionLog } from '../../../../shared/schemas/transaction';
import { PayeeCard } from './PayeeCard';
import { BudgetImpactPreview } from './BudgetImpactPreview';
import { BudgetImpactPreview as BudgetImpactType, PAYMENT_REASONS } from '../../services/paymentProcessor';

interface PaymentCheckoutProps {
  currentPayee: UPIPayee;
  sampleMerchants: UPIPayee[];
  budgetPlan: BudgetPlan;
  onOpenScanner: () => void;
  onSelectMerchant: (merchant: UPIPayee) => void;
  onPaymentSuccess: (tx: TransactionLog) => void;
}

const AMOUNT_PRESETS = [50, 150, 250, 500];

export const PaymentCheckout: React.FC<PaymentCheckoutProps> = ({
  currentPayee,
  sampleMerchants,
  budgetPlan,
  onOpenScanner,
  onSelectMerchant,
  onPaymentSuccess
}) => {
  const [amountStr, setAmountStr] = useState<string>('150');
  const [selectedReason, setSelectedReason] = useState<PaymentReasonOption>(PAYMENT_REASONS[1] || PAYMENT_REASONS[0]);
  const [customNote, setCustomNote] = useState<string>('');
  const [impact, setImpact] = useState<BudgetImpactType | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const numericAmount = parseFloat(amountStr) || 0;

  // Calculate live budget impact
  useEffect(() => {
    let isCancelled = false;

    if (numericAmount > 0) {
      const categoryId = selectedReason?.category_id || currentPayee.category_id || 'cat_food';

      fetch('/api/payments/budget-impact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: numericAmount,
          category_id: categoryId,
          budget_plan: budgetPlan
        })
      })
        .then(res => res.json())
        .then(data => {
          if (!isCancelled && data.success) {
            setImpact(data.impact);
          }
        })
        .catch(() => {});
    } else {
      setImpact(null);
    }

    return () => {
      isCancelled = true;
    };
  }, [numericAmount, selectedReason, currentPayee, budgetPlan]);

  const handleAmountChange = (val: string) => {
    if (/^\d*\.?\d{0,2}$/.test(val)) {
      setAmountStr(val);
    }
  };

  const handlePay = async () => {
    if (!selectedReason) {
      setErrorMessage('Please select a payment reason');
      return;
    }
    if (numericAmount <= 0) {
      setErrorMessage('Please enter an amount greater than zero');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/payments/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          budget_id: budgetPlan.budget_id,
          payee_handle: currentPayee.handle,
          payee_name: currentPayee.name,
          amount: numericAmount,
          reason_id: selectedReason.id,
          category_id: selectedReason.category_id,
          custom_note: customNote,
          is_student_friendly: true
        })
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Payment execution failed');
      }

      onPaymentSuccess(data.tx);
    } catch (err: any) {
      setErrorMessage(err.message || 'Payment execution failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const isPayDisabled = !selectedReason || numericAmount <= 0 || isProcessing;

  return (
    <div className="space-y-3.5">
      <!-- 1. Active Payee Profile Card -->
      <PayeeCard
        payee={currentPayee}
        onOpenScanner={onOpenScanner}
      />

      <!-- 2. Payment Amount Card with EMBEDDED Compact Reason Selector -->
      <div className="bg-gradient-to-b from-[#0F172A] to-[#0A0F1D] border border-white/[0.08] rounded-2xl p-5 shadow-lg space-y-3.5">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="payment-amount" className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Payment Amount
            </label>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              Instant UPI
            </span>
          </div>

          <div className="flex items-center">
            <span className="text-3xl sm:text-4xl font-extrabold text-emerald-400/80 mr-2 font-mono">₹</span>
            <input
              id="payment-amount"
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              value={amountStr}
              onChange={e => handleAmountChange(e.target.value)}
              className="w-full bg-transparent text-4xl sm:text-5xl font-extrabold text-white font-mono tracking-tight tabular-nums focus:outline-none placeholder-slate-600"
            />
          </div>
        </div>

        <!-- Presets -->
        <div className="flex flex-wrap gap-1.5 pt-2.5 border-t border-white/[0.06]">
          {AMOUNT_PRESETS.map(preset => (
            <button
              key={preset}
              type="button"
              onClick={() => setAmountStr(preset.toString())}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition ${
                numericAmount === preset
                  ? 'bg-emerald-500 text-slate-950 font-bold border border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08]'
              }`}
            >
              ₹{preset}
            </button>
          ))}
        </div>

        <!-- EMBEDDED COMPACT REASON SELECTOR & NOTE -->
        <div className="pt-3 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="reason-select-dropdown" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Reason <span className="text-emerald-400 lowercase font-normal">(mandatory)</span>
            </label>
            <select
              id="reason-select-dropdown"
              value={selectedReason.id}
              onChange={e => {
                const found = PAYMENT_REASONS.find(r => r.id === e.target.value);
                if (found) setSelectedReason(found);
              }}
              className="w-full bg-[#06090F] border border-white/[0.1] hover:border-white/[0.2] rounded-xl px-3 py-1.5 text-xs text-slate-200 font-medium focus:border-emerald-500 focus:outline-none cursor-pointer transition"
            >
              {PAYMENT_REASONS.map(option => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="custom-note" className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Note (Optional)
            </label>
            <input
              id="custom-note"
              type="text"
              placeholder="e.g. Lunch with batchmates"
              value={customNote}
              onChange={e => setCustomNote(e.target.value)}
              maxLength={80}
              className="w-full bg-[#06090F] border border-white/[0.1] hover:border-white/[0.2] rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none transition"
            />
          </div>
        </div>
      </div>

      <!-- 3. Quick Pay Campus Merchants (Placed BELOW Payment Amount) -->
      <div className="bg-gradient-to-b from-[#0F172A] to-[#0A0F1D] border border-white/[0.08] rounded-2xl p-4 shadow-lg space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Quick Pay Campus Merchants
          </label>
          <button
            type="button"
            onClick={onOpenScanner}
            className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-semibold"
          >
            <QrCode className="w-3.5 h-3.5" /> Scan QR
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {sampleMerchants.map(merchant => {
            const isCurrent = merchant.id === currentPayee.id;
            const monogram = merchant.name
              .split(' ')
              .map(w => w[0])
              .slice(0, 2)
              .join('')
              .toUpperCase();

            return (
              <button
                key={merchant.id}
                type="button"
                onClick={() => onSelectMerchant(merchant)}
                className={`min-w-[130px] p-2.5 rounded-xl border text-left transition flex-shrink-0 flex items-center space-x-2.5 ${
                  isCurrent
                    ? 'bg-emerald-500/10 border-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.15)]'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-300 hover:border-white/[0.15] hover:bg-white/[0.05]'
                }`}
              >
                <span className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.08] font-bold text-xs flex items-center justify-center text-emerald-400">
                  {monogram}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{merchant.name}</p>
                  <p className="text-[10px] text-slate-400 truncate font-mono">{merchant.handle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <!-- Error Message if any -->
      {errorMessage && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <!-- 4. Pay CTA Button (Placed ABOVE Live Budget Impact Preview) -->
      <button
        type="button"
        disabled={isPayDisabled}
        onClick={handlePay}
        className={`w-full py-3.5 rounded-2xl font-extrabold text-sm transition-all duration-200 flex items-center justify-center space-x-2 shadow-xl ${
          isPayDisabled
            ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
            : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 hover:from-emerald-400 hover:to-teal-300 active:scale-[0.99] text-slate-950 shadow-[0_0_25px_rgba(16,185,129,0.35)]'
        }`}
      >
        {isProcessing ? (
          <span>Authorizing Payment...</span>
        ) : (
          <>
            <span>Pay ₹{numericAmount.toLocaleString('en-IN')} via Student UPI</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>

      <!-- 5. Live Budget Impact Preview (Placed BELOW Pay Button) -->
      <BudgetImpactPreview impact={impact} paymentAmount={numericAmount} />
    </div>
  );
};
