import React, { useState } from 'react';
import {
  X,
  FileSpreadsheet,
  FileCode,
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Copy
} from 'lucide-react';
import { BudgetPlan } from '../../../../shared/schemas/budget';
import { TransactionLog } from '../../../../shared/schemas/transaction';

interface UPIIngestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  budgetPlan: BudgetPlan;
  onIngestionSuccess: (importedCount: number) => void;
}

type TabType = 'csv' | 'json' | 'text';

const SAMPLE_CSV = `Date,Amount,Merchant,Ref
2026-11-28,150,Campus Canteen,UPI91823101
2026-11-28,45,Chai Point Mess,UPI91823102
2026-11-27,280,Stationery Xerox Shop,UPI91823103
2026-11-27,60,Delhi Metro Pass,UPI91823104
2026-11-26,199,Spotify Student Premium,UPI91823105
2026-11-26,500,PVR Cinemas,UPI91823106
2026-11-25,120,Hostel Laundromat,UPI91823107`;

const SAMPLE_JSON = `[
  {
    "amount": 220,
    "date": "2026-11-28",
    "merchant": "Swiggy Campus Delivery",
    "reference_id": "UPI77889901"
  },
  {
    "amount": 350,
    "date": "2026-11-27",
    "merchant": "Engineering Book Depot",
    "reference_id": "UPI77889902"
  },
  {
    "amount": 80,
    "date": "2026-11-27",
    "merchant": "Campus Auto Rickshaw",
    "reference_id": "UPI77889903"
  }
]`;

const SAMPLE_TEXT = `Paid Rs. 140 to Campus Canteen on 28-Nov-2026. UPI Ref: 445566778899

Sent INR 35 to Nescafe Chai Stall on 27-Nov-2026. Ref: 223344556677

Paid Rs 450 to University Bookstore on 26-Nov-2026. UTR: 889900112233`;

export const UPIIngestionModal: React.FC<UPIIngestionModalProps> = ({
  isOpen,
  onClose,
  budgetPlan,
  onIngestionSuccess
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('csv');
  const [inputText, setInputText] = useState(SAMPLE_CSV);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resultSummary, setResultSummary] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleTabSwitch = (tab: TabType) => {
    setActiveTab(tab);
    setResultSummary(null);
    setErrorMessage(null);
    if (tab === 'csv') setInputText(SAMPLE_CSV);
    if (tab === 'json') setInputText(SAMPLE_JSON);
    if (tab === 'text') setInputText(SAMPLE_TEXT);
  };

  const handleIngest = async () => {
    if (!inputText.trim()) {
      setErrorMessage('Please enter or paste statement data');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setResultSummary(null);

    let endpoint = '/api/payments/ingest/csv';
    let payload: any = {
      budget_id: budgetPlan.budget_id,
      available_categories: budgetPlan.categories
    };

    if (activeTab === 'csv') {
      endpoint = '/api/payments/ingest/csv';
      payload.csv_content = inputText;
    } else if (activeTab === 'json') {
      endpoint = '/api/payments/ingest/json';
      payload.json_content = inputText;
    } else {
      endpoint = '/api/payments/ingest/receipt-text';
      payload.text = inputText;
    }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to ingest data');
      }

      setResultSummary(data);
      if (data.summary.imported_count > 0) {
        onIngestionSuccess(data.summary.imported_count);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred during ingestion');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="External Report & UPI Ingestion"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto"
    >
      <div className="relative w-full max-w-xl bg-[#141C2A] border border-[#1F2E45] rounded-3xl p-6 sm:p-7 shadow-2xl my-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#1F2E45]">
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                UPI Ingestion & Auto-Categorization
              </h2>
              <p className="text-xs text-slate-400">
                Import external statements or SMS receipts into your student budget
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-xl bg-slate-800/60 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Format Tabs */}
        <div className="flex space-x-2 mt-4 p-1 bg-[#0B0F17] rounded-2xl border border-[#1F2E45]">
          <button
            type="button"
            onClick={() => handleTabSwitch('csv')}
            className={`flex-1 py-2 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition ${
              activeTab === 'csv'
                ? 'bg-emerald-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>CSV Statement</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabSwitch('json')}
            className={`flex-1 py-2 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition ${
              activeTab === 'json'
                ? 'bg-emerald-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>JSON Payload</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabSwitch('text')}
            className={`flex-1 py-2 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition ${
              activeTab === 'text'
                ? 'bg-emerald-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Raw SMS / Text</span>
          </button>
        </div>

        {/* Input Area */}
        <div className="mt-4">
          <div className="flex justify-between items-center mb-1.5">
            <label className="text-xs font-semibold text-slate-300">
              Paste {activeTab.toUpperCase()} Data:
            </label>
            <span className="text-[11px] text-emerald-400 font-medium">
              ✨ Auto-maps to {budgetPlan.categories.length} budget categories
            </span>
          </div>
          <textarea
            rows={7}
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            className="w-full bg-[#0B0F17] border border-[#1F2E45] rounded-2xl p-3 text-xs font-mono text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            placeholder={`Paste raw ${activeTab} data here...`}
          />
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Result Summary */}
        {resultSummary && (
          <div className="mt-4 p-4 rounded-2xl bg-[#0B0F17] border border-emerald-500/30 space-y-3">
            <div className="flex items-center space-x-2 text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Ingestion Complete with Deduplication Guard</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-xl bg-[#141C2A] border border-[#1F2E45]">
                <p className="text-[10px] text-slate-400">Imported</p>
                <p className="text-lg font-bold font-mono text-emerald-400">
                  {resultSummary.summary.imported_count}
                </p>
              </div>
              <div className="p-2 rounded-xl bg-[#141C2A] border border-[#1F2E45]">
                <p className="text-[10px] text-slate-400">Duplicates Skipped</p>
                <p className="text-lg font-bold font-mono text-amber-400">
                  {resultSummary.summary.duplicate_count}
                </p>
              </div>
              <div className="p-2 rounded-xl bg-[#141C2A] border border-[#1F2E45]">
                <p className="text-[10px] text-slate-400">Errors</p>
                <p className="text-lg font-bold font-mono text-slate-400">
                  {resultSummary.summary.failed_count}
                </p>
              </div>
            </div>

            {/* Auto-categorized sample pills */}
            {resultSummary.imported && resultSummary.imported.length > 0 && (
              <div className="pt-2 border-t border-[#1F2E45]/80">
                <p className="text-[11px] font-semibold text-slate-400 mb-1.5">
                  Normalized & Auto-Tagged Records:
                </p>
                <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1">
                  {resultSummary.imported.map((tx: TransactionLog) => (
                    <div
                      key={tx.tx_id}
                      className="p-1.5 rounded-lg bg-[#141C2A] border border-[#1F2E45] flex items-center justify-between text-[11px]"
                    >
                      <span className="text-slate-300 truncate max-w-[200px]">
                        {tx.merchant_or_note}
                      </span>
                      <div className="flex items-center space-x-2">
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                          {budgetPlan.categories.find(c => c.category_id === tx.category_id)?.name || 'Uncategorized'}
                        </span>
                        <span className="font-mono font-semibold text-white">
                          ₹{tx.amount}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={handleIngest}
            disabled={isSubmitting}
            className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-bold text-xs rounded-xl shadow transition flex items-center justify-center gap-1.5"
          >
            {isSubmitting ? 'Parsing & Categorizing...' : 'Run UPI Ingestion & Auto-Categorize'}
          </button>
          {resultSummary && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 bg-[#0B0F17] hover:bg-slate-800 text-slate-200 text-xs font-semibold rounded-xl border border-[#1F2E45]"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
