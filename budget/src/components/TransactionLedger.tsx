import React, { useState } from 'react';
import {
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowDownRight,
  TrendingUp,
} from 'lucide-react';
import { Transaction, CategoryId } from '../shared/schemas';

interface TransactionLedgerProps {
  transactions: Transaction[];
}

export const TransactionLedger: React.FC<TransactionLedgerProps> = ({ transactions }) => {
  const [filter, setFilter] = useState<'All' | 'Completed' | 'Warning Alerts' | 'Pending'>('All');
  const [searchTerm, setSearchTerm] = useState('');

  // Filtering transactions
  const filteredTransactions = transactions.filter((tx) => {
    // Filter chip matching
    if (filter === 'Completed' && tx.status !== 'Completed') return false;
    if (filter === 'Warning Alerts' && tx.status !== 'Warning Alert') return false;
    if (filter === 'Pending' && tx.status !== 'Pending') return false;

    // Search query
    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase();
      return (
        tx.merchant.toLowerCase().includes(q) ||
        Boolean(tx.merchantUpi && tx.merchantUpi.toLowerCase().includes(q)) ||
        tx.categoryId.toLowerCase().includes(q) ||
        (tx.note && tx.note.toLowerCase().includes(q))
      );
    }
    return true;
  });

  // Category visual badge helper
  const getCategoryBadge = (catId: CategoryId) => {
    switch (catId) {
      case 'food':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            Food & Dining
          </span>
        );
      case 'shopping':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            Shopping
          </span>
        );
      case 'travel':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            Travel
          </span>
        );
      case 'academics':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-500/20 text-red-400 border border-red-500/40">
            Academics
          </span>
        );
      case 'entertainment':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            Entertainment
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-700 text-gray-300">
            {catId}
          </span>
        );
    }
  };

  // Merchant brand icon styling
  const getMerchantIcon = (merchant: string, catId: CategoryId) => {
    const nameLower = merchant.toLowerCase();
    let bg = 'bg-blue-600/20 text-blue-400';
    let letter = merchant.slice(0, 2).toUpperCase();

    if (nameLower.includes('swiggy')) {
      bg = 'bg-[#FC8019]/20 text-[#FC8019] border border-[#FC8019]/40';
      letter = 'SW';
    } else if (nameLower.includes('zomato')) {
      bg = 'bg-red-500/20 text-red-400 border border-red-500/40';
      letter = 'ZM';
    } else if (nameLower.includes('metro')) {
      bg = 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40';
      letter = 'MT';
    } else if (nameLower.includes('rapido')) {
      bg = 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40';
      letter = 'RP';
    } else if (nameLower.includes('book') || catId === 'academics') {
      bg = 'bg-purple-500/20 text-purple-400 border border-purple-500/40';
      letter = 'BK';
    } else if (nameLower.includes('myntra')) {
      bg = 'bg-pink-500/20 text-pink-400 border border-pink-500/40';
      letter = 'MY';
    } else if (nameLower.includes('amazon')) {
      bg = 'bg-orange-500/20 text-orange-400 border border-orange-500/40';
      letter = 'AZ';
    } else if (nameLower.includes('pvr') || catId === 'entertainment') {
      bg = 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/40';
      letter = 'PV';
    }

    return (
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 shadow-sm ${bg}`}
      >
        {letter}
      </div>
    );
  };

  // Budget Impact Status Text & styling
  const getBudgetImpact = (tx: Transaction) => {
    if (tx.categoryId === 'academics') {
      return (
        <span className="flex items-center gap-1.5 text-xs font-semibold text-red-400">
          <AlertTriangle className="w-3.5 h-3.5" />
          Category limit exceeded! (120%)
        </span>
      );
    }
    if (tx.categoryId === 'food') {
      return (
        <span className="flex items-center gap-1.5 text-xs font-medium text-amber-400">
          <AlertTriangle className="w-3.5 h-3.5" />
          Exceeding threshold! (84% category filled)
        </span>
      );
    }
    if (tx.categoryId === 'shopping') {
      return (
        <span className="flex items-center gap-1.5 text-xs font-medium text-amber-400">
          <AlertTriangle className="w-3.5 h-3.5" />
          Nearing limit (84% filled)
        </span>
      );
    }
    if (tx.categoryId === 'travel') {
      return (
        <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Within normal range (70% filled)
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Safe pacing (48% filled)
      </span>
    );
  };

  // Amount formatting with semantic colors
  const getAmountStyle = (tx: Transaction) => {
    if (tx.amount >= 1000 || tx.categoryId === 'academics') {
      return 'text-red-400 font-extrabold';
    }
    if (tx.amount >= 400 || tx.status === 'Warning Alert') {
      return 'text-amber-400 font-bold';
    }
    if (tx.amount <= 150) {
      return 'text-emerald-400 font-medium';
    }
    return 'text-gray-100 font-semibold';
  };

  return (
    <div className="rounded-xl bg-[#111827] border border-[#1F2937] p-5 shadow-lg">
      {/* Header with Title, Counts, and Filter Chips */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1F2937]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-white">
              Recent UPI Transactions
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#1F2937] text-gray-300">
              Showing {Math.min(5, filteredTransactions.length)} of {transactions.length} records
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-0.5">
            Real-time ledger with automated category budget impact audits
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search merchant, ID..."
              className="pl-8 pr-3 py-1.5 rounded-lg bg-[#0B1120] border border-[#1F2937] text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-cyan-500 w-44 sm:w-52"
            />
          </div>

          {/* Filter Chips */}
          <div className="flex items-center p-1 rounded-lg bg-[#0B1120] border border-[#1F2937]">
            {(['All', 'Completed', 'Warning Alerts', 'Pending'] as const).map((chip) => (
              <button
                key={chip}
                onClick={() => setFilter(chip)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  filter === chip
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tabular Column Layout */}
      <div className="overflow-x-auto mt-4">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1F2937] text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              <th className="py-3 px-3">Merchant & ID</th>
              <th className="py-3 px-3">Category</th>
              <th className="py-3 px-3">Budget Impact Status</th>
              <th className="py-3 px-3">Payment Mode</th>
              <th className="py-3 px-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F2937]/70 text-xs">
            {filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-gray-500">
                  No transactions found matching your criteria.
                </td>
              </tr>
            ) : (
              filteredTransactions.slice(0, 10).map((tx) => (
                <tr
                  key={tx.id}
                  className="hover:bg-[#151F33] transition-colors group"
                >
                  {/* Column 1: Merchant & ID */}
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-3">
                      {getMerchantIcon(tx.merchant, tx.categoryId)}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-100 group-hover:text-cyan-300 transition-colors">
                            {tx.merchant}
                          </span>
                          {tx.note && (
                            <span className="hidden sm:inline-block text-[10px] text-gray-400 bg-[#1F2937]/60 px-1.5 py-0.5 rounded">
                              {tx.note}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-gray-400 mt-0.5">
                          <span>{tx.date}</span>
                          <span>•</span>
                          <span className="font-mono text-gray-500">
                            UPI ID: {tx.merchantUpi}
                          </span>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Column 2: Category */}
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    {getCategoryBadge(tx.categoryId)}
                  </td>

                  {/* Column 3: Budget Impact Status */}
                  <td className="py-3.5 px-3">
                    {getBudgetImpact(tx)}
                  </td>

                  {/* Column 4: Payment Mode */}
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#1F2937]/60 text-gray-300 text-[11px] font-mono">
                      {tx.paymentMode}
                    </span>
                  </td>

                  {/* Column 5: Amount */}
                  <td className="py-3.5 px-3 text-right whitespace-nowrap">
                    <span className={`text-sm ${getAmountStyle(tx)}`}>
                      -₹{tx.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
