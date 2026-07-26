import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useToast } from './Toast';

export interface FiatCurrency {
  code: string;
  name: string;
  symbol: string;
  flag: string;
  ratePerOCoin: number; // How many Fiat units 1 O-Coin is worth
}

export const FIAT_CURRENCIES: FiatCurrency[] = [
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', flag: '🇳🇬', ratePerOCoin: 385.50 },
  { code: 'USD', name: 'US Dollar', symbol: '$', flag: '🇺🇸', ratePerOCoin: 0.25 },
  { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺', ratePerOCoin: 0.23 },
  { code: 'GBP', name: 'British Pound', symbol: '£', flag: '🇬🇧', ratePerOCoin: 0.19 },
  { code: 'CAD', name: 'Canadian Dollar', symbol: '$', flag: '🇨🇦', ratePerOCoin: 0.34 },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', flag: '🇿🇦', ratePerOCoin: 4.65 },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', flag: '🇧🇷', ratePerOCoin: 1.42 },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', flag: '🇯🇵', ratePerOCoin: 38.80 },
];

interface CurrencyConverterProps {
  walletBalance?: string; // O-Coin balance string
}

export const CurrencyConverter: React.FC<CurrencyConverterProps> = ({ walletBalance = '0' }) => {
  const toast = useToast();

  const [selectedFiatCode, setSelectedFiatCode] = useState<string>('NGN');
  const [direction, setDirection] = useState<'O_TO_FIAT' | 'FIAT_TO_O'>('O_TO_FIAT');
  const [amount, setAmount] = useState<string>('100');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [rates, setRates] = useState<FiatCurrency[]>(FIAT_CURRENCIES);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const numericWalletBalance = parseFloat(walletBalance) || 0;
  const currentFiat = rates.find((f) => f.code === selectedFiatCode) || rates[0];

  // Refresh rate simulation
  const handleRefreshRates = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      // Apply tiny realistic market fluctuation (+- 0.5%)
      const updated = rates.map((f) => {
        const delta = (Math.random() - 0.48) * 0.01; // slight upward tilt
        return {
          ...f,
          ratePerOCoin: parseFloat((f.ratePerOCoin * (1 + delta)).toFixed(4)),
        };
      });
      setRates(updated);
      setLastUpdated(new Date());
      setIsRefreshing(false);
      toast.success('DeltaOS liquidity oracle updated market exchange rates!', 'Rates Synced');
    }, 600);
  };

  // Convert input
  const numericAmount = parseFloat(amount) || 0;
  const convertedResult =
    direction === 'O_TO_FIAT'
      ? numericAmount * currentFiat.ratePerOCoin
      : numericAmount / (currentFiat.ratePerOCoin || 1);

  const swapDirection = () => {
    setDirection((prev) => (prev === 'O_TO_FIAT' ? 'FIAT_TO_O' : 'O_TO_FIAT'));
  };

  const handleApplyPreset = (value: number | 'FULL') => {
    if (value === 'FULL') {
      setAmount(numericWalletBalance.toString());
      setDirection('O_TO_FIAT');
    } else {
      setAmount(value.toString());
    }
  };

  return (
    <div className="bg-slate-900 border border-amber-500/30 rounded-3xl p-6 shadow-2xl space-y-5 text-left relative overflow-hidden font-mono">
      {/* Background ambient radiance */}
      <div className="absolute top-0 right-0 -mt-8 -mr-8 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-2xl border border-amber-500/30">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
            </svg>
          </div>
          <div>
            <h3 className="text-base font-bold text-white font-display">O-Coin Currency Simulator</h3>
            <p className="text-[11px] text-slate-400">DeltaOS Real-Time Global Fiat Liquidity Rate</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefreshRates}
          disabled={isRefreshing}
          className="p-2 bg-slate-800 hover:bg-slate-700 text-amber-400 rounded-xl border border-amber-500/20 text-xs transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
          title="Refresh DeltaOS Oracle Exchange Rates"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Live Market Ticker Card */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-2">
          <span className="text-emerald-400 font-bold flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            1 O-Coin =
          </span>
          <span className="text-white font-black text-sm">
            {currentFiat.symbol}
            {currentFiat.ratePerOCoin.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
          </span>
          <span className="text-slate-400 text-[11px]">{currentFiat.code}</span>
        </div>

        <div className="flex items-center gap-2 text-[10px]">
          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded font-bold">
            +2.8% (24h)
          </span>
          <span className="text-slate-500">
            Synced {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      {/* Converter Input Controls Grid */}
      <div className="space-y-3">
        {/* FROM Field */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-1.5 focus-within:border-amber-500/60 transition-all">
          <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase font-bold">
            <span>You Send ({direction === 'O_TO_FIAT' ? 'O-Coin (OODUA)' : `${currentFiat.name} (${currentFiat.code})`})</span>
            {direction === 'O_TO_FIAT' && (
              <span className="text-slate-500">
                Wallet: <strong className="text-amber-400">{numericWalletBalance.toFixed(2)}</strong> o-coin
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <input
              type="number"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="bg-transparent text-xl font-bold text-white focus:outline-none w-full"
              placeholder="0.00"
            />

            {direction === 'O_TO_FIAT' ? (
              <div className="flex items-center gap-1.5 bg-slate-900 border border-amber-500/30 px-3 py-1.5 rounded-xl shrink-0 text-xs font-bold text-yellow-400">
                <span className="text-base">👑</span>
                <span>O-Coin</span>
              </div>
            ) : (
              <select
                value={selectedFiatCode}
                onChange={(e) => setSelectedFiatCode(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs focus:outline-none cursor-pointer"
              >
                {rates.map((f) => (
                  <option key={f.code} value={f.code}>
                    {f.flag} {f.code} ({f.symbol})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Swap Direction Toggle Button */}
        <div className="flex justify-center -my-2 relative z-10">
          <button
            type="button"
            onClick={swapDirection}
            className="p-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-full shadow-lg border-2 border-slate-900 transition-all duration-300 hover:rotate-180 cursor-pointer"
            title="Swap Conversion Direction"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5L7.5 3m0 0L12 7.5M7.5 3v13.5m13.5-3L16.5 21m0 0L12 16.5m4.5 4.5V7.5" />
            </svg>
          </button>
        </div>

        {/* TO Field */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-1.5">
          <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase font-bold">
            <span>You Receive ({direction === 'O_TO_FIAT' ? `${currentFiat.name} (${currentFiat.code})` : 'O-Coin (OODUA)'})</span>
            <span className="text-emerald-400 font-bold">Zero Fee Simulation</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="text-xl font-black text-emerald-400 truncate">
              {direction === 'O_TO_FIAT' ? currentFiat.symbol : ''}
              {convertedResult.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
              {direction === 'FIAT_TO_O' ? ' o-coin' : ''}
            </div>

            {direction === 'O_TO_FIAT' ? (
              <select
                value={selectedFiatCode}
                onChange={(e) => setSelectedFiatCode(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs focus:outline-none cursor-pointer"
              >
                {rates.map((f) => (
                  <option key={f.code} value={f.code}>
                    {f.flag} {f.code} ({f.symbol})
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex items-center gap-1.5 bg-slate-900 border border-amber-500/30 px-3 py-1.5 rounded-xl shrink-0 text-xs font-bold text-yellow-400">
                <span className="text-base">👑</span>
                <span>O-Coin</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Presets */}
      <div className="space-y-1.5">
        <span className="text-[10px] text-slate-400 uppercase font-bold block">Quick Presets:</span>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => handleApplyPreset('FULL')}
            className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg font-bold transition-all cursor-pointer"
          >
            Max DeltaWallet ({numericWalletBalance.toFixed(0)})
          </button>
          {[100, 500, 1000, 5000].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handleApplyPreset(preset)}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-all cursor-pointer border border-slate-700"
            >
              {preset.toLocaleString()}
            </button>
          ))}
        </div>
      </div>

      {/* Fiat Rate Reference Table */}
      <div className="pt-2 border-t border-slate-800 space-y-2">
        <div className="flex justify-between items-center text-[10px] text-slate-400 uppercase font-bold">
          <span>Global Fiat Market Matrix</span>
          <span>1 O-Coin Rate</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          {rates.map((fiat) => (
            <button
              key={fiat.code}
              type="button"
              onClick={() => setSelectedFiatCode(fiat.code)}
              className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                selectedFiatCode === fiat.code
                  ? 'bg-amber-500/10 border-amber-500 text-amber-300'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span>{fiat.flag} {fiat.code}</span>
                <span className="font-bold text-white">
                  {fiat.symbol}{fiat.ratePerOCoin.toFixed(2)}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CurrencyConverter;
