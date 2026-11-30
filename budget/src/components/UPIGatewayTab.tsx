import React, { useState, useCallback } from 'react';
import {
  Scan,
  Upload,
  Layers,
  History,
  CreditCard,
  Edit2
} from 'lucide-react';

// Shared contracts
import { Transaction, BudgetPlan as LocalBudgetPlan } from '../shared/schemas';
import type { UPIPayee } from '../shared/schemas/payment';
import type { BudgetPlan as PaymentBudgetPlan } from '../shared/schemas/budget';
import type { TransactionLog } from '../shared/schemas/transaction';

// Role 2 Components (Exact architecture from Bhoomijain007/vortex.git)
import { QRScannerModal } from '../modules/payments/components/QRScannerModal';
import { PaymentCheckout } from '../modules/payments/components/PaymentCheckout';
import { PaymentReceiptModal } from '../modules/payments/components/PaymentReceiptModal';
import { UPIIngestionModal } from '../modules/payments/components/UPIIngestionModal';
import { SAMPLE_STUDENT_MERCHANTS } from '../modules/payments/payeeService';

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

// Map category IDs smoothly between vortex (cat_food) and budget (food)
function normalizeCategoryId(id: string): string {
  if (id === 'cat_food') return 'food';
  if (id === 'cat_books') return 'academics';
  if (id === 'cat_travel') return 'travel';
  if (id === 'cat_leisure') return 'entertainment';
  if (id === 'cat_subscriptions') return 'shopping';
  if (id === 'cat_utilities') return 'shopping';
  return id;
}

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
  const normCategory = normalizeCategoryId(tx.category_id);
  return {
    merchant: tx.merchant_or_note,
    merchantUpi: undefined,
    date: tx.timestamp,
    categoryId: normCategory,
    amount: tx.amount,
    status: 'Completed',
    paymentMode: 'UPI',
    note: tx.payment_reason ?? tx.custom_note,
    source: tx.source,
    reference_id: tx.reference_id,
    is_student_friendly: tx.is_student_friendly,
  };
}

export const UPIGatewayTab: React.FC<UPIGatewayTabProps> = ({
  budgetPlan,
  transactions,
  onAddTransaction,
  onBatchAddTransactions,
  onUpdateTransactionCategory,
}) => {
  const [sampleMerchants, setSampleMerchants] = useState<UPIPayee[]>(SAMPLE_STUDENT_MERCHANTS);
  const [currentPayee, setCurrentPayee] = useState<UPIPayee>(SAMPLE_STUDENT_MERCHANTS[0]);
  const [selectedTxFilter, setSelectedTxFilter] = useState<string>('all');

  // Modals
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isIngestionOpen, setIsIngestionOpen] = useState(false);
  const [latestReceiptTx, setLatestReceiptTx] = useState<TransactionLog | null>(null);

  // Active view: 'pay' or 'history'
  const [activeView, setActiveView] = useState<'pay' | 'history'>('pay');

  // Adapted objects for Role 2 components
  const adaptedBudgetPlan = adaptBudgetPlan(budgetPlan);
  const adaptedTransactions = adaptTransactions(transactions);

  const handleScanSuccess = (payee: UPIPayee) => {
    setCurrentPayee(payee);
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
    (importedLogs: TransactionLog[]) => {
      const localTxs = importedLogs.map(txLogToLocalTx);
      onBatchAddTransactions(localTxs);
      setIsIngestionOpen(false);
    },
    [onBatchAddTransactions]
  );

  const handleUpdateCategory = useCallback(
    (txId: string, newCategoryId: string) => {
      const normCat = normalizeCategoryId(newCategoryId);
      onUpdateTransactionCategory(txId, normCat);
      if (latestReceiptTx && latestReceiptTx.tx_id === txId) {
        setLatestReceiptTx({ ...latestReceiptTx, category_id: normCat });
      }
    },
    [onUpdateTransactionCategory, latestReceiptTx]
  );

  const filteredTransactions = adaptedTransactions.filter(tx => {
    if (selectedTxFilter === 'all') return true;
    return tx.source === selectedTxFilter;
  });

  return (
    <div className="bg-[#0B0F17] text-slate-100 flex flex-col antialiased rounded-3xl border border-[#1F2E45] overflow-hidden shadow-2xl">
      {/* ── Top Navigation Bar (Exact PayCampus Header Architecture) ── */}
      <header className="sticky top-0 z-40 bg-[#0B0F17]/90 backdrop-blur-md border-b border-[#1F2E45]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-emerald-400 flex items-center justify-center text-slate-950 font-black text-xl shadow-[0_0_20px_rgba(16,185,129,0.3)]">
              ⚡
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <h1 className="font-bold text-base tracking-tight text-white">PayCampus</h1>
                <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  Role 2: Payments & Ingestion
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Simulated UPI Payments & External Statement Ingestion
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setIsScannerOpen(true)}
              className="p-2.5 sm:px-3 sm:py-2 rounded-xl bg-[#141C2A] hover:bg-[#1B2538] text-slate-200 border border-[#1F2E45] transition flex items-center gap-1.5 text-xs font-semibold focus:ring-2 focus:ring-emerald-400"
              aria-label="Open QR Scanner"
            >
              <Scan className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">Scan QR</span>
            </button>

            <button
              type="button"
              onClick={() => setIsIngestionOpen(true)}
              className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition flex items-center gap-1.5 text-xs font-semibold focus:ring-2 focus:ring-emerald-400"
              aria-label="Open UPI statement ingestion modal"
            >
              <Upload className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">Import Statements</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── Main Container ── */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* Navigation Switch Tabs */}
        <div className="flex p-1 bg-[#141C2A] rounded-2xl border border-[#1F2E45] max-w-sm mx-auto">
          <button
            type="button"
            onClick={() => setActiveView('pay')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 ${
              activeView === 'pay'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>UPI Payment</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('history')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 ${
              activeView === 'history'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Captured Log ({transactions.length})</span>
          </button>
        </div>

        {/* VIEW 1: UPI Checkout Flow (Exact PayCampus Checkout) */}
        {activeView === 'pay' && (
          <div className="max-w-xl mx-auto">
            <PaymentCheckout
              currentPayee={currentPayee}
              sampleMerchants={sampleMerchants}
              budgetPlan={adaptedBudgetPlan}
              transactions={adaptedTransactions}
              onOpenScanner={() => setIsScannerOpen(true)}
              onSelectMerchant={m => setCurrentPayee(m)}
              onPaymentSuccess={handlePaymentSuccess}
            />
          </div>
        )}

        {/* VIEW 2: Captured Normalized Transaction Logs (Produced for Role 3) */}
        {activeView === 'history' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#141C2A] border border-[#1F2E45] rounded-3xl p-5 shadow-lg">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  Normalized Transaction Logs
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Produced for Role 3 (Analytics & Tracker) via strict schema contract
                </p>
              </div>

              {/* Filter pills */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'All Sources' },
                  { id: 'in_app_payment', label: 'In-App UPI' },
                  { id: 'upi_import', label: 'Imported UPI' },
                  { id: 'external_report', label: 'SMS / Text' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedTxFilter(tab.id)}
                    className={`px-3 py-1 rounded-xl text-xs font-medium transition ${
                      selectedTxFilter === tab.id
                        ? 'bg-emerald-500 text-slate-950 font-bold'
                        : 'bg-[#0B0F17] text-slate-400 hover:text-slate-200 border border-[#1F2E45]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* List */}
            {filteredTransactions.length === 0 ? (
              <div className="text-center py-12 bg-[#141C2A]/40 rounded-3xl border border-[#1F2E45] p-6">
                <History className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-300">No transactions recorded yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Make an in-app payment or import a statement using the buttons above.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredTransactions.map(tx => {
                  const normCatId = normalizeCategoryId(tx.category_id);
                  const cat = adaptedBudgetPlan.categories.find(c => c.category_id === normCatId || c.category_id === tx.category_id);
                  const isEssential = tx.is_student_friendly || cat?.is_essential;

                  return (
                    <div
                      key={tx.tx_id}
                      className="bg-[#141C2A] border border-[#1F2E45] hover:border-emerald-500/30 rounded-2xl p-4 transition flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#0B0F17] border border-[#1F2E45] flex items-center justify-center text-lg flex-shrink-0">
                          {cat?.icon || '💳'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center space-x-2">
                            <p className="text-sm font-semibold text-white truncate">
                              {tx.merchant_or_note}
                            </p>
                            {isEssential && (
                              <span className="hidden sm:inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                                Essential
                              </span>
                            )}
                          </div>
                          <div className="flex items-center space-x-2 text-[11px] text-slate-400 mt-0.5 font-mono">
                            <span>{new Date(tx.timestamp).toLocaleDateString()}</span>
                            <span>•</span>
                            <span className="capitalize">{tx.source.replace('_', ' ')}</span>
                            {tx.reference_id && (
                              <>
                                <span>•</span>
                                <span className="text-slate-500">Ref: {tx.reference_id}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0 ml-4">
                        <p className="text-base font-bold font-mono text-white tabular-nums">
                          -₹{tx.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </p>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                          {cat?.name || 'Uncategorized'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer Info */}
      <footer className="mt-auto py-5 border-t border-[#1F2E45]/60 text-center text-xs text-slate-500">
        <p>
          Role 2: Payment Interface & UPI Transaction Ingestion • Consumes Role 1 BudgetPlan • Produces Role 3 TransactionLog
        </p>
      </footer>

      {/* ── Modals (Exact Architecture from Bhoomijain007/vortex.git) ── */}
      <QRScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleScanSuccess}
        sampleMerchants={sampleMerchants}
      />

      <UPIIngestionModal
        isOpen={isIngestionOpen}
        onClose={() => setIsIngestionOpen(false)}
        budgetPlan={adaptedBudgetPlan}
        onIngestionSuccess={handleIngestionSuccess}
      />

      <PaymentReceiptModal
        transaction={latestReceiptTx}
        budgetPlan={adaptedBudgetPlan}
        onClose={() => setLatestReceiptTx(null)}
        onUpdateCategory={handleUpdateCategory}
        recentTransactions={adaptedTransactions}
      />
    </div>
  );
};
