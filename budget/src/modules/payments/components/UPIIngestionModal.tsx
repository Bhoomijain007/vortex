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
} from 'lucide-react';
import { BudgetPlan } from '../../../shared/schemas/budget';
import { TransactionLog } from '../../../shared/schemas/transaction';
import { UPIParser } from '../upiParser';

interface UPIIngestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  budgetPlan: BudgetPlan;
  onIngestionSuccess: (transactions: TransactionLog[]) => void;
}

type TabType = 'csv' | 'json' | 'text';

const SAMPLE_CSV = `Date,Amount,Merchant,Ref
2026-11-28,150,Campus Canteen,UPI91823101
2026-11-28,45,Chai Point Mess,UPI91823102
2026-11-27,280,Stationery Xerox Shop,UPI91823103
2026-11-27,60,Delhi Metro Pass,UPI91823104`;

const SAMPLE_JSON = `[
  {"Date":"2026-11-28","Amount":150,"Merchant":"Campus Canteen","Ref":"UPI91823101"},
  {"Date":"2026-11-27","Amount":280,"Merchant":"Stationery Xerox","Ref":"UPI91823103"}
]`;

const SAMPLE_SMS = `Debit: Rs. 150 to Campus Canteen on 2026-11-28 ref UPI91823101
Debit: Rs. 60 to Delhi Metro Pass via UPI ref UPI91823104`;

interface ResultSummary {
  summary: { imported_count: number; duplicate_count: number; failed_count: number };
  imported: TransactionLog[];
}

const parser = new UPIParser();
const knownRefs = new Set<string>();

export const UPIIngestionModal: React.FC<UPIIngestionModalProps> = ({
  isOpen,
  onClose,
  budgetPlan,
  onIngestionSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('csv');
  const [inputText, setInputText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultSummary, setResultSummary] = useState<ResultSummary | null>(null);

  const handleTabSwitch = (tab: TabType) => {
    setActiveTab(tab);
    setInputText('');
    setResultSummary(null);
    setErrorMessage(null);
  };

  const handleIngest = async () => {
    if (!inputText.trim()) {
      setErrorMessage('Please paste some data before ingesting.');
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    setResultSummary(null);

    try {
      // Small async tick so UI updates
      await new Promise(r => setTimeout(r, 300));

      let parseResult;
      if (activeTab === 'csv') {
        parseResult = parser.parseCSV(inputText);
      } else if (activeTab === 'json') {
        parseResult = parser.parseJSON(inputText);
      } else {
        parseResult = parser.parseSMSText(inputText);
      }

      const { imported, duplicateCount, failedCount } = parser.deduplicate(
        parseResult.valid,
        knownRefs
      );

      const summary = {
        imported_count: imported.length,
        duplicate_count: duplicateCount,
        failed_count: parseResult.errors.length + failedCount,
      };

      setResultSummary({ summary, imported });

      if (imported.length > 0) {
        onIngestionSuccess(imported);
      }
    } catch (e) {
      setErrorMessage('Unexpected error during ingestion: ' + (e as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="UPI Ingestion Modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto"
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
          {(['csv', 'json', 'text'] as TabType[]).map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => handleTabSwitch(tab)}
              className={`flex-1 py-2 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition ${
                activeTab === tab
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab === 'csv' && <FileSpreadsheet className="w-3.5 h-3.5" />}
              {tab === 'json' && <FileCode className="w-3.5 h-3.5" />}
              {tab === 'text' && <FileText className="w-3.5 h-3.5" />}
              <span>{tab === 'csv' ? 'CSV Statement' : tab === 'json' ? 'JSON Payload' : 'Raw SMS / Text'}</span>
            </button>
          ))}
        </div>

        {/* Sample hint */}
        <div className="mt-3 flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-300">
            Paste {activeTab.toUpperCase()} Data:
          </label>
          <button
            type="button"
            onClick={() => setInputText(activeTab === 'csv' ? SAMPLE_CSV : activeTab === 'json' ? SAMPLE_JSON : SAMPLE_SMS)}
            className="text-[11px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition"
          >
            <Sparkles className="w-3 h-3" /> Load Sample
          </button>
        </div>

        {/* Input Area */}
        <div className="mt-1.5">
          <textarea
            rows={7}
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            className="w-full bg-[#0B0F17] border border-[#1F2E45] rounded-2xl p-3 text-xs font-mono text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            placeholder={`Paste raw ${activeTab} data here... or click "Load Sample"`}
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
            {resultSummary.imported.length > 0 && (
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
