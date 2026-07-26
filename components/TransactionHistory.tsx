import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { getDbLedger, DbLedgerTransaction, formatLedgerDisplay } from '../services/authMockService';
import { FiatCurrency } from './CurrencyConverter';
import { useToast } from './Toast';

interface TransactionHistoryProps {
  walletId: string;
  selectedFiat?: FiatCurrency;
  refreshKey?: number; // trigger re-fetch when transactions complete
}

type DateRangeOption = 'ALL' | 'TODAY' | '7_DAYS' | '30_DAYS' | 'CUSTOM';

export const TransactionHistory: React.FC<TransactionHistoryProps> = ({
  walletId,
  selectedFiat,
  refreshKey = 0,
}) => {
  const toast = useToast();
  const [allWalletTransactions, setAllWalletTransactions] = useState<DbLedgerTransaction[]>([]);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dateRangeOption, setDateRangeOption] = useState<DateRangeOption>('ALL');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  useEffect(() => {
    try {
      const allTx = getDbLedger();
      // Filter transactions for current active wallet
      const walletTx = allTx.filter((tx) => tx.walletId === walletId);
      
      // Sort newest first by createdAt
      const sorted = [...walletTx].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      setAllWalletTransactions(sorted);
    } catch (e) {
      console.error('Failed to load transaction ledger history', e);
    }
  }, [walletId, refreshKey]);

  // Computed filtered transactions based on query & date range
  const filteredTransactions = useMemo(() => {
    return allWalletTransactions.filter((tx) => {
      // 1. Search query filter (Asset Name, Description, Reference, Type)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesDesc = tx.description?.toLowerCase().includes(query);
        const matchesRef = tx.reference?.toLowerCase().includes(query);
        const matchesType = tx.type?.toLowerCase().includes(query);
        const matchesAmount = tx.amount?.toString().includes(query);

        if (!matchesDesc && !matchesRef && !matchesType && !matchesAmount) {
          return false;
        }
      }

      // 2. Type Filter
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) {
        return false;
      }

      // 3. Date Range Filter
      if (dateRangeOption !== 'ALL') {
        const txDate = new Date(tx.createdAt);
        const now = new Date();

        if (dateRangeOption === 'TODAY') {
          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          if (txDate < startOfToday) return false;
        } else if (dateRangeOption === '7_DAYS') {
          const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          if (txDate < sevenDaysAgo) return false;
        } else if (dateRangeOption === '30_DAYS') {
          const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          if (txDate < thirtyDaysAgo) return false;
        } else if (dateRangeOption === 'CUSTOM') {
          if (customStartDate) {
            const start = new Date(customStartDate);
            start.setHours(0, 0, 0, 0);
            if (txDate < start) return false;
          }
          if (customEndDate) {
            const end = new Date(customEndDate);
            end.setHours(23, 59, 59, 999);
            if (txDate > end) return false;
          }
        }
      }

      return true;
    });
  }, [allWalletTransactions, searchQuery, typeFilter, dateRangeOption, customStartDate, customEndDate]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setDateRangeOption('ALL');
    setCustomStartDate('');
    setCustomEndDate('');
    setTypeFilter('ALL');
  };

  const handleCopyHash = (hashStr?: string) => {
    if (!hashStr) return;
    navigator.clipboard.writeText(hashStr);
    setCopiedHash(hashStr);
    toast.success('SHA-256 block hash copied to clipboard!', 'Hash Copied');
    setTimeout(() => setCopiedHash(null), 2000);
  };

  const getTxTypeBadge = (type: DbLedgerTransaction['type']) => {
    switch (type) {
      case 'MINT':
        return {
          label: 'MINT',
          bgColor: 'bg-emerald-500/20',
          textColor: 'text-emerald-400',
          borderColor: 'border-emerald-500/40',
          icon: '⚡',
          isCredit: true,
        };
      case 'CREDIT':
        return {
          label: 'CREDIT',
          bgColor: 'bg-emerald-500/20',
          textColor: 'text-emerald-300',
          borderColor: 'border-emerald-500/40',
          icon: '📥',
          isCredit: true,
        };
      case 'DEBIT':
        return {
          label: 'DEBIT',
          bgColor: 'bg-amber-500/20',
          textColor: 'text-amber-400',
          borderColor: 'border-amber-500/40',
          icon: '📤',
          isCredit: false,
        };
      case 'TRANSFER':
        return {
          label: 'TRANSFER',
          bgColor: 'bg-blue-500/20',
          textColor: 'text-blue-300',
          borderColor: 'border-blue-500/40',
          icon: '🔄',
          isCredit: false,
        };
    }
  };

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const hasActiveFilters = searchQuery !== '' || dateRangeOption !== 'ALL' || typeFilter !== 'ALL' || customStartDate !== '' || customEndDate !== '';

  return (
    <div className="bg-slate-900 border border-amber-500/30 rounded-3xl p-6 shadow-2xl space-y-4 text-left relative overflow-hidden font-mono">
      {/* Subtle ambient light mesh */}
      <div className="absolute top-0 right-0 -mt-8 -mr-8 w-44 h-44 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-2xl border border-amber-500/30 shadow-inner">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h3 className="text-base font-bold text-white font-display flex items-center gap-2">
              <span>Transaction History</span>
              <span className="text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold">
                {filteredTransactions.length} {filteredTransactions.length === 1 ? 'Activity' : 'Activities'}
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">DeltaOS Immutable Hash-Chain Ledger Search</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-[10px] text-amber-400 hover:text-amber-200 bg-slate-800 border border-amber-500/30 px-2.5 py-1 rounded-xl font-bold transition-all cursor-pointer"
            >
              Reset Filters
            </button>
          )}
          <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-xl hidden sm:flex items-center gap-1 font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Verified Chain
          </span>
        </div>
      </div>

      {/* Search Bar & Date Filter Controls */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          {/* Search Input */}
          <div className="sm:col-span-7 relative flex items-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="w-4 h-4 absolute left-3 text-slate-500 pointer-events-none"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search asset, description, reference..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 text-white font-mono text-xs pl-9 pr-8 py-2 rounded-xl focus:outline-none placeholder:text-slate-600 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 text-slate-400 hover:text-white text-xs cursor-pointer p-0.5"
              >
                ✕
              </button>
            )}
          </div>

          {/* Type Filter */}
          <div className="sm:col-span-5 flex items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white font-mono text-xs px-2.5 py-2 rounded-xl focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="ALL">All Types</option>
              <option value="MINT">Mint (⚡)</option>
              <option value="CREDIT">Credit (📥)</option>
              <option value="DEBIT">Debit (📤)</option>
              <option value="TRANSFER">Transfer (🔄)</option>
            </select>

            {/* Date Range Dropdown */}
            <select
              value={dateRangeOption}
              onChange={(e) => setDateRangeOption(e.target.value as DateRangeOption)}
              className="w-full bg-slate-950 border border-slate-800 text-white font-mono text-xs px-2.5 py-2 rounded-xl focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="ALL">All Time</option>
              <option value="TODAY">Today</option>
              <option value="7_DAYS">Last 7 Days</option>
              <option value="30_DAYS">Last 30 Days</option>
              <option value="CUSTOM">Custom Range</option>
            </select>
          </div>
        </div>

        {/* Custom Date Range Pickers (shown when CUSTOM selected) */}
        {dateRangeOption === 'CUSTOM' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs"
          >
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">From:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-white px-2 py-1 rounded-lg w-full focus:outline-none focus:border-amber-500 cursor-pointer"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">To:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-white px-2 py-1 rounded-lg w-full focus:outline-none focus:border-amber-500 cursor-pointer"
              />
            </div>
          </motion.div>
        )}
      </div>

      {/* Scrollable Transaction List */}
      {filteredTransactions.length === 0 ? (
        <div className="p-8 text-center bg-slate-950/60 border border-slate-800 rounded-2xl text-slate-400 space-y-2">
          <p className="text-xs font-bold text-slate-300">
            {hasActiveFilters ? 'No Matching Transactions Found' : 'No Financial Activities Recorded Yet'}
          </p>
          <p className="text-[11px] text-slate-500">
            {hasActiveFilters
              ? 'Try adjusting your search term, asset keyword, or date range filter.'
              : 'Execute a dividend claim or acquire a cultural artifact to create your first ledger block.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-2 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-lg text-xs font-bold hover:bg-amber-500/30 transition-all cursor-pointer inline-block"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1 scrollbar-thin scrollbar-thumb-amber-500/30">
          {filteredTransactions.map((tx) => {
            const badge = getTxTypeBadge(tx.type);
            const numAmount = parseFloat(tx.amount) || 0;
            const fiatVal = selectedFiat ? numAmount * selectedFiat.ratePerOCoin : null;

            return (
              <motion.div
                key={tx.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-slate-950/80 hover:bg-slate-950 border border-slate-800/90 hover:border-amber-500/40 rounded-2xl p-3.5 transition-all duration-200 space-y-2 group"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className={`p-2 rounded-xl border ${badge.bgColor} ${badge.borderColor} text-sm shrink-0`}>
                      {badge.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase ${badge.bgColor} ${badge.textColor} ${badge.borderColor}`}>
                          {badge.label}
                        </span>
                        <span className="text-xs font-bold text-white truncate max-w-[180px] sm:max-w-[260px]">
                          {tx.description}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-2">
                        <span>{formatDate(tx.createdAt)}</span>
                        <span>•</span>
                        <span className="text-slate-400 font-mono text-[9px] truncate">Ref: {tx.reference}</span>
                      </p>
                    </div>
                  </div>

                  {/* Amount Display */}
                  <div className="text-right shrink-0">
                    <p className={`text-sm font-black ${badge.isCredit ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {badge.isCredit ? '+' : '-'}{formatLedgerDisplay(tx.amount, 2)} <span className="text-[10px] font-normal text-yellow-500/80">o-coin</span>
                    </p>
                    {fiatVal !== null && selectedFiat && (
                      <p className="text-[10px] text-slate-400 font-bold">
                        ≈ {selectedFiat.symbol}{fiatVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {selectedFiat.code}
                      </p>
                    )}
                  </div>
                </div>

                {/* Cryptographic Hash Details Row */}
                {tx.hash && (
                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-900 text-[9px] text-slate-500">
                    <span className="flex items-center gap-1 font-mono">
                      <span className="text-amber-500/70">Hash:</span>
                      <span className="text-slate-400 font-semibold">{tx.hash.substring(0, 16)}...{tx.hash.substring(tx.hash.length - 8)}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleCopyHash(tx.hash)}
                      className="text-amber-400 hover:text-amber-200 underline cursor-pointer text-[9px]"
                    >
                      {copiedHash === tx.hash ? 'Copied ✓' : 'Copy Hash'}
                    </button>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Footer Info */}
      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-500">
        <span>
          Showing {filteredTransactions.length} of {allWalletTransactions.length} total blocks
        </span>
        <span className="text-amber-400/80 font-bold">256-bit ECDSA Chained</span>
      </div>
    </div>
  );
};

export default TransactionHistory;

