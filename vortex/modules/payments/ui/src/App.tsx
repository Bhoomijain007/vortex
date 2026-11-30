import React, { useState, useEffect } from 'react';
import {
  Scan,
  Upload,
  Layers,
  History,
  ShieldCheck,
  CreditCard,
  Zap,
  Sparkles,
  ArrowUpRight,
  Filter,
  CheckCircle2,
  Edit2
} from 'lucide-react';
import { UPIPayee } from '../../../shared/schemas/payment';
import { BudgetPlan } from '../../../shared/schemas/budget';
import { TransactionLog } from '../../../shared/schemas/transaction';
import { QRScannerModal } from './components/QRScannerModal';
import { PaymentCheckout } from './components/PaymentCheckout';
import { PaymentReceiptModal } from './components/PaymentReceiptModal';
import { UPIIngestionModal } from './components/UPIIngestionModal';
import { SAMPLE_STUDENT_MERCHANTS } from '../services/payeeService';
import { DEFAULT_MOCK_BUDGET_PLAN } from '../server/api';

export const App: React.FC = () => {
  const [sampleMerchants, setSampleMerchants] = useState<UPIPayee[]>(SAMPLE_STUDENT_MERCHANTS);
  const [currentPayee, setCurrentPayee] = useState<UPIPayee>(SAMPLE_STUDENT_MERCHANTS[0]);
  const [budgetPlan, setBudgetPlan] = useState<BudgetPlan>(DEFAULT_MOCK_BUDGET_PLAN);
  const [transactions, setTransactions] = useState<TransactionLog[]>([]);
  const [selectedTxFilter, setSelectedTxFilter] = useState<string>('all');

  // Modals
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isIngestionOpen, setIsIngestionOpen] = useState(false);
  const [latestReceiptTx, setLatestReceiptTx] = useState<TransactionLog | null>(null);

  // Active view: 'pay' or 'history'
  const [activeView, setActiveView] = useState<'pay' | 'history'>('pay');

  // Load merchants & transactions on mount
  const refreshTransactions = async () => {
    try {
      const res = await fetch('/api/payments/transactions');
      const data = await res.json();
      if (data.success) {
        setTransactions(data.transactions);
      }
    } catch {
      // Offline fallback
    }
  };

  useEffect(() => {
    fetch('/api/payments/merchants')
      .then(r => r.json())
      .then(d => {
        if (d.success && d.merchants.length > 0) {
          setSampleMerchants(d.merchants);
          setCurrentPayee(d.merchants[0]);
        }
      })
      .catch(() => {});

    refreshTransactions();
  }, []);

  const handleScanSuccess = (payee: UPIPayee) => {
    setCurrentPayee(payee);
    setActiveView('pay');
  };

  const handlePaymentSuccess = (tx: TransactionLog) => {
    setLatestReceiptTx(tx);
    refreshTransactions();
  };

  const handleUpdateCategory = async (txId: string, newCategoryId: string) => {
    try {
      const res = await fetch(`/api/payments/transactions/${txId}/category`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category_id: newCategoryId })
      });
      const data = await res.json();
      if (data.success) {
        refreshTransactions();
        if (latestReceiptTx && latestReceiptTx.tx_id === txId) {
          setLatestReceiptTx({ ...latestReceiptTx, category_id: newCategoryId });
        }
      }
    } catch (err) {
      console.error('Failed to update category:', err);
    }
  };

  const filteredTransactions = transactions.filter(tx => {
    if (selectedTxFilter === 'all') return true;
    return tx.source === selectedTxFilter;
  });

  const totalSpentAll = transactions.reduce((sum, tx) => sum + tx.amount, 0);

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col antialiased">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#0B0F17]/90 backdrop-blur-md border-b border-[#1F2E45]">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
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

      {/* Main Container */}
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

        {/* VIEW 1: UPI Checkout Flow */}
        {activeView === 'pay' && (
          <div className="max-w-xl mx-auto">
            <PaymentCheckout
              currentPayee={currentPayee}
              sampleMerchants={sampleMerchants}
              budgetPlan={budgetPlan}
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
                  const cat = budgetPlan.categories.find(c => c.category_id === tx.category_id);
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
      <footer className="mt-auto py-6 border-t border-[#1F2E45]/60 text-center text-xs text-slate-500">
        <p>
          Role 2: Payment Interface & UPI Transaction Ingestion • Consumes Role 1 BudgetPlan • Produces Role 3 TransactionLog
        </p>
      </footer>

      {/* Modals */}
      <QRScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleScanSuccess}
        sampleMerchants={sampleMerchants}
      />

      <UPIIngestionModal
        isOpen={isIngestionOpen}
        onClose={() => setIsIngestionOpen(false)}
        budgetPlan={budgetPlan}
        onIngestionSuccess={() => {
          refreshTransactions();
        }}
      />

      <PaymentReceiptModal
        transaction={latestReceiptTx}
        budgetPlan={budgetPlan}
        onClose={() => setLatestReceiptTx(null)}
        onUpdateCategory={handleUpdateCategory}
        recentTransactions={transactions}
      />
    </div>
  );
};
