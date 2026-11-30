import React, { useState, useEffect, useCallback } from 'react';
import {
  History,
  Upload,
  Zap,
  ShieldCheck,
  Layers,
  Filter,
  ArrowUpRight,
  ExternalLink,
  RefreshCw,
  CreditCard,
  Edit2
} from 'lucide-react';

// Role 1 schemas
import { Transaction, BudgetPlan as LocalBudgetPlan } from '../shared/schemas';

// Role 2 schemas (vortex)
import type { UPIPayee } from '../shared/schemas/payment';
import type { BudgetPlan as PaymentBudgetPlan } from '../shared/schemas/budget';
import type { TransactionLog } from '../shared/schemas/transaction';

// Role 2 components (vortex)
import { PaymentCheckout } from '../modules/payments/components/PaymentCheckout';
import { QRScannerModal } from '../modules/payments/components/QRScannerModal';
import { PaymentReceiptModal } from '../modules/payments/components/PaymentReceiptModal';
import { UPIIngestionModal } from '../modules/payments/components/UPIIngestionModal';
import { SAMPLE_STUDENT_MERCHANTS } from '../modules/payments/payeeService';

// ─── Prop types ──────────────────────────────────────────────────────────────

interface UPIGatewayTabProps {
  budgetPlan: LocalBudgetPlan;
  transactions: Transaction[];
  onAddTransaction: (data: Omit<Transaction, 'id'>) => {
    projectedPercent: number;
    isNearLimit: boolean;
    isOverLimit: boolean;
    categoryName: string;
  };
  onBatchAddTransactions: (txs: Omit<Transaction, 'id'>[]) => void;
  onUpdateTransactionCategory: (txId: string, newCategoryId: string) => void;
}

// ─── Adapters: local → vortex schema ─────────────────────────────────────────

function adaptBudgetPlan(local: LocalBudgetPlan): PaymentBudgetPlan {
  return {
    budget_id: local.budget_id,
    total_amount: local.totalBudget,
    currency: local.currency ?? 'INR',
    cycle_start: local.cycleStart,
    cycle_end: local.cycleEnd,
    categories: local.categories.map(cat => ({
      category_id: cat.id,
      name: cat.name,
      allocated_amount: cat.allotted,
      color: cat.color,
      icon: cat.iconName,
      is_essential: cat.is_essential,
    })),
  };
}

function adaptTransactions(txs: Transaction[]): TransactionLog[] {
  return txs.map(tx => ({
    tx_id: tx.id,
    amount: tx.amount,
    timestamp: tx.date,
    source: (tx.source as TransactionLog['source']) ?? 'in_app_payment',
    merchant_or_note: tx.merchant,
    category_id: tx.categoryId,
    reference_id: tx.reference_id,
    payment_reason: tx.note,
    is_student_friendly: tx.is_student_friendly,
  }));
}

function txLogToLocalTx(tx: TransactionLog): Omit<Transaction, 'id'> {
  return {
    merchant: tx.merchant_or_note,
    merchantUpi: undefined,
    date: tx.timestamp,
    categoryId: tx.category_id,
    amount: tx.amount,
    status: 'Completed',
    paymentMode: 'UPI',
    note: tx.payment_reason ?? tx.custom_note,
    source: tx.source,
    reference_id: tx.reference_id,
    is_student_friendly: tx.is_student_friendly,
  };
}

// ─── Main Component ───────────────────────────────────────────────────────────

export const UPIGatewayTab: React.FC<UPIGatewayTabProps> = ({
  budgetPlan,
  transactions,
  onAddTransaction,
  onBatchAddTransactions,
  onUpdateTransactionCategory,
}) => {
  // Mode: 'live-server' (Port 4002 original engine) vs 'integrated'
  const [gatewayMode, setGatewayMode] = useState<'live-server' | 'integrated'>('live-server');
  const [isServerOnline, setIsServerOnline] = useState<boolean>(true);

  // Adapt schemas for integrated view
  const paymentBudgetPlan = adaptBudgetPlan(budgetPlan);
  const paymentTransactions = adaptTransactions(transactions);

  // Modal states for integrated view
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isIngestionOpen, setIsIngestionOpen] = useState(false);
  const [latestReceiptTx, setLatestReceiptTx] = useState<TransactionLog | null>(null);

  // Merchants & selected payee
  const [merchants] = useState<UPIPayee[]>(SAMPLE_STUDENT_MERCHANTS);
  const [currentPayee, setCurrentPayee] = useState<UPIPayee>(SAMPLE_STUDENT_MERCHANTS[0]);

  // Active view: 'pay' or 'history'
  const [activeView, setActiveView] = useState<'pay' | 'history'>('pay');
  const [txFilter, setTxFilter] = useState<string>('all');

  // Check if payments server on 4002 is responding
  useEffect(() => {
    fetch('http://localhost:4002/api/payments/merchants', { method: 'GET' })
      .then(res => {
        if (res.ok) setIsServerOnline(true);
      })
      .catch(() => {
        setIsServerOnline(false);
      });
  }, []);

  const handleScanSuccess = (payee: UPIPayee) => {
    setCurrentPayee(payee);
    setIsScannerOpen(false);
    setActiveView('pay');
  };

  const handlePaymentSuccess = useCallback(
    (tx: TransactionLog) => {
      onAddTransaction(txLogToLocalTx(tx));
      setLatestReceiptTx(tx);
    },
    [onAddTransaction]
  );

  const handleIngestionSuccess = useCallback(
    (importedTxs: TransactionLog[]) => {
      const localTxs = importedTxs.map(txLogToLocalTx);
      onBatchAddTransactions(localTxs);
    },
    [onBatchAddTransactions]
  );

  const handleUpdateCategory = useCallback(
    (txId: string, newCategoryId: string) => {
      onUpdateTransactionCategory(txId, newCategoryId);
    },
    [onUpdateTransactionCategory]
  );

  const filteredTxs = paymentTransactions.filter(tx =>
    txFilter === 'all' ? true : tx.category_id === txFilter
  );

  return (
    <div className="space-y-4">
      {/* ── Top Bar with Engine Mode Selector ────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1F2937]/50">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            UPI Payment Gateway
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Role 2 — Student UPI Payments, Camera QR Scanner & Statement Ingestion
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Mode switch */}
          <div className="flex p-1 bg-[#141C2A] border border-[#1F2E45] rounded-xl gap-1 text-xs">
            <button
              type="button"
              onClick={() => setGatewayMode('live-server')}
              className={`px-3 py-1.5 font-semibold rounded-lg transition flex items-center gap-1.5 ${
                gatewayMode === 'live-server'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Original PayCampus</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block ml-0.5" />
            </button>
            <button
              type="button"
              onClick={() => setGatewayMode('integrated')}
              className={`px-3 py-1.5 font-semibold rounded-lg transition flex items-center gap-1.5 ${
                gatewayMode === 'integrated'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Compact UI</span>
            </button>
          </div>

          {/* Standalone Window link */}
          <a
            href="http://localhost:4002"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 transition"
            title="Open original payment app in a new tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Open Port 4002</span>
          </a>
        </div>
      </div>

      {/* ── MODE 1: ORIGINAL PAYCAMPUS ENGINE EMBEDDED (Port 4002) ── */}
      {gatewayMode === 'live-server' ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-2 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10B981]" />
              <span className="font-semibold text-slate-200">
                Live Payments Engine Connected
              </span>
              <span className="text-slate-500 font-mono text-[11px]">(http://localhost:4002)</span>
            </div>
            <button
              type="button"
              onClick={() => {
                const iframe = document.getElementById('paycampus-frame') as HTMLIFrameElement;
                if (iframe) iframe.src = iframe.src;
              }}
              className="hover:text-emerald-400 flex items-center gap-1 text-[11px] transition"
            >
              <RefreshCw className="w-3 h-3" /> Reload Frame
            </button>
          </div>

          <div className="w-full bg-[#06090F] border border-[#1F2E45] rounded-3xl overflow-hidden shadow-2xl">
            <iframe
              id="paycampus-frame"
              src="http://localhost:4002"
              title="PayCampus Live UPI Payments"
              className="w-full h-[880px] border-0"
              allow="camera; microphone"
            />
          </div>
        </div>
      ) : (
        /* ── MODE 2: COMPACT INTEGRATED DASHBOARD VIEW ── */
        <div className="space-y-5">
          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-3">
            {[
              {
                label: 'Total Transactions',
                value: paymentTransactions.length,
                icon: <Layers className="w-4 h-4 text-emerald-400" />,
                color: 'text-emerald-400',
              },
              {
                label: 'Total Spent',
                value: `₹${paymentTransactions.reduce((s, t) => s + t.amount, 0).toLocaleString('en-IN')}`,
                icon: <ArrowUpRight className="w-4 h-4 text-amber-400" />,
                color: 'text-amber-400',
              },
              {
                label: 'Budget Left',
                value: `₹${Math.max(
                  0,
                  budgetPlan.totalBudget - paymentTransactions.reduce((s, t) => s + t.amount, 0)
                ).toLocaleString('en-IN')}`,
                icon: <ShieldCheck className="w-4 h-4 text-teal-400" />,
                color: 'text-teal-400',
              },
            ].map(stat => (
              <div
                key={stat.label}
                className="bg-[#141C2A] border border-[#1F2E45] rounded-2xl p-4 flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-slate-800/60 flex items-center justify-center">
                  {stat.icon}
                </div>
                <div>
                  <p className={`text-base font-bold font-mono tabular-nums ${stat.color}`}>
                    {stat.value}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Subheader with View Toggle & Ingest */}
          <div className="flex items-center justify-between">
            <div className="flex p-1 bg-[#141C2A] border border-[#1F2E45] rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setActiveView('pay')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                  activeView === 'pay'
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Zap className="w-3.5 h-3.5" /> Pay
              </button>
              <button
                type="button"
                onClick={() => setActiveView('history')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                  activeView === 'history'
                    ? 'bg-emerald-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <History className="w-3.5 h-3.5" /> History
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsIngestionOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-[#141C2A] border border-[#1F2E45] hover:border-emerald-500/50 text-slate-300 hover:text-emerald-300 transition"
            >
              <Upload className="w-3.5 h-3.5" /> Import UPI
            </button>
          </div>

          {/* Checkout or History */}
          {activeView === 'pay' ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div>
                <PaymentCheckout
                  currentPayee={currentPayee}
                  sampleMerchants={merchants}
                  budgetPlan={paymentBudgetPlan}
                  transactions={paymentTransactions}
                  onOpenScanner={() => setIsScannerOpen(true)}
                  onSelectMerchant={setCurrentPayee}
                  onPaymentSuccess={handlePaymentSuccess}
                />
              </div>

              <div className="bg-[#141C2A] border border-[#1F2E45] rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-2">
                  <History className="w-4 h-4 text-emerald-400" />
                  Recent Campus Transactions
                </h3>
                {paymentTransactions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-slate-800/60 flex items-center justify-center mb-3">
                      <Zap className="w-7 h-7 text-slate-600" />
                    </div>
                    <p className="text-slate-400 text-sm font-medium">No transactions yet</p>
                    <p className="text-slate-500 text-xs mt-1">Make a payment or import UPI statements</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                    {[...paymentTransactions].reverse().slice(0, 15).map(tx => (
                      <div
                        key={tx.tx_id}
                        className="p-3 rounded-xl bg-[#0B0F17] border border-[#1F2E45] flex items-center justify-between hover:border-emerald-500/30 transition"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-200 truncate">
                            {tx.merchant_or_note}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                              {paymentBudgetPlan.categories.find(c => c.category_id === tx.category_id)?.name ?? 'Uncategorized'}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {new Date(tx.timestamp).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono font-semibold text-sm text-white ml-3 flex-shrink-0">
                          -₹{tx.amount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-[#141C2A] border border-[#1F2E45] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                  <History className="w-4 h-4 text-emerald-400" />
                  All UPI Transactions
                </h3>
                <div className="flex items-center gap-2">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={txFilter}
                    onChange={e => setTxFilter(e.target.value)}
                    className="bg-[#0B0F17] border border-[#1F2E45] rounded-xl px-2.5 py-1 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="all">All Categories</option>
                    {paymentBudgetPlan.categories.map(cat => (
                      <option key={cat.category_id} value={cat.category_id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredTxs.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-sm">
                  No transactions found{txFilter !== 'all' ? ' in this category' : ''}.
                </div>
              ) : (
                <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
                  {[...filteredTxs].reverse().map(tx => (
                    <div
                      key={tx.tx_id}
                      className="p-3.5 rounded-xl bg-[#0B0F17] border border-[#1F2E45] flex items-center justify-between gap-3 hover:border-emerald-500/30 transition group"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-semibold text-slate-200 truncate">
                            {tx.merchant_or_note}
                          </p>
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                              tx.source === 'in_app_payment'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            }`}
                          >
                            {tx.source === 'in_app_payment' ? 'In-App' : 'Imported'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-300 border border-slate-700">
                            {paymentBudgetPlan.categories.find(c => c.category_id === tx.category_id)?.name ?? 'Uncategorized'}
                          </span>
                          {tx.payment_reason && (
                            <span className="text-[10px] text-slate-500 truncate">
                              {tx.payment_reason}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="font-mono font-bold text-sm text-white">
                        -₹{tx.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Modals for integrated mode */}
          <QRScannerModal
            isOpen={isScannerOpen}
            onClose={() => setIsScannerOpen(false)}
            onScanSuccess={handleScanSuccess}
            sampleMerchants={merchants}
          />

          {latestReceiptTx && (
            <PaymentReceiptModal
              transaction={latestReceiptTx}
              budgetPlan={paymentBudgetPlan}
              onClose={() => setLatestReceiptTx(null)}
              onUpdateCategory={handleUpdateCategory}
              recentTransactions={paymentTransactions}
            />
          )}

          <UPIIngestionModal
            isOpen={isIngestionOpen}
            onClose={() => setIsIngestionOpen(false)}
            budgetPlan={paymentBudgetPlan}
            onIngestionSuccess={handleIngestionSuccess}
          />
        </div>
      )}
    </div>
  );
};
