import React from 'react';
import { BadgeCheck, QrCode } from 'lucide-react';
import { UPIPayee } from '../../../../shared/schemas/payment';

interface PayeeCardProps {
  payee: UPIPayee;
  onOpenScanner: () => void;
  onSelectSuggestedReason?: (reason: string) => void;
}

export const PayeeCard: React.FC<PayeeCardProps> = ({
  payee,
  onOpenScanner
}) => {
  // Use monogram / initials instead of emojis
  const initials = payee.avatar && !/^\p{Emoji}/u.test(payee.avatar)
    ? payee.avatar
    : payee.name
        .split(' ')
        .map(w => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

  return (
    <div className="bg-[#0F1626] border border-[#1E293B] rounded-2xl p-5 shadow-lg relative overflow-hidden">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3.5">
          <div className="relative">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-[#1E293B] flex items-center justify-center font-bold text-emerald-400 text-sm tracking-wider shadow-inner">
              {initials}
            </div>
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-sm font-semibold text-white tracking-tight">
                {payee.name}
              </h2>
              {payee.verified && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <BadgeCheck className="w-3 h-3" /> Verified
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              {payee.handle}
            </p>
            {payee.location && (
              <p className="text-[11px] text-slate-500 mt-0.5">
                {payee.location}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenScanner}
          className="text-xs bg-[#080C14] hover:bg-[#162035] text-slate-300 hover:text-emerald-400 px-3 py-1.5 rounded-xl border border-[#1E293B] transition flex items-center gap-1.5"
          aria-label="Scan different merchant QR"
        >
          <QrCode className="w-3.5 h-3.5 text-emerald-400" />
          <span>Change</span>
        </button>
      </div>
    </div>
  );
};
