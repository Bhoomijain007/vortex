import React from 'react';
import { PaymentReasonId, PaymentReasonOption } from '../../../../shared/schemas/payment';
import { PAYMENT_REASONS } from '../../services/paymentProcessor';

interface ReasonSelectorProps {
  selectedReasonId: PaymentReasonId | null;
  onSelectReason: (reason: PaymentReasonOption) => void;
  customNote: string;
  onChangeCustomNote: (val: string) => void;
}

export const ReasonSelector: React.FC<ReasonSelectorProps> = ({
  selectedReasonId,
  onSelectReason,
  customNote,
  onChangeCustomNote
}) => {
  const currentReason = PAYMENT_REASONS.find(r => r.id === selectedReasonId) || PAYMENT_REASONS[0];

  return (
    <div className="bg-[#0F1626] border border-[#1E293B] rounded-2xl p-5 shadow-lg space-y-3.5">
      <div className="flex items-center justify-between">
        <label htmlFor="reason-select-dropdown" className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Reason for Payment <span className="text-emerald-400 text-[10px] lowercase font-normal ml-1">(mandatory)</span>
        </label>
      </div>

      {/* Clean Accessible Dropdown Box without emojis */}
      <div className="relative">
        <select
          id="reason-select-dropdown"
          value={currentReason.id}
          onChange={e => {
            const found = PAYMENT_REASONS.find(r => r.id === e.target.value);
            if (found) onSelectReason(found);
          }}
          className="w-full bg-[#080C14] border border-[#1E293B] rounded-xl px-3.5 py-2.5 text-xs text-slate-200 font-medium focus:border-emerald-500 focus:outline-none appearance-none cursor-pointer"
        >
          {PAYMENT_REASONS.map(option => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 text-xs">
          ▼
        </div>
      </div>

      {/* Optional Note Field */}
      <div>
        <label htmlFor="custom-note" className="block text-xs font-medium text-slate-400 mb-1">
          Optional Note / Reference:
        </label>
        <input
          id="custom-note"
          type="text"
          placeholder="e.g. Lunch with batchmates, Lab xerox"
          value={customNote}
          onChange={e => onChangeCustomNote(e.target.value)}
          maxLength={80}
          className="w-full bg-[#080C14] border border-[#1E293B] rounded-xl px-3.5 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
        />
      </div>
    </div>
  );
};
