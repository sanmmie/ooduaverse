import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FIAT_CURRENCIES, FiatCurrency } from './CurrencyConverter';
import { useToast } from './Toast';
import { fetchPriceAlertsFromFirestore, savePriceAlertToFirestore } from '../services/firebaseService';

export interface PriceAlert {
  id: string;
  fiatCode: string;
  condition: 'ABOVE' | 'BELOW';
  targetPrice: number;
  alertType: 'PER_TOKEN' | 'TOTAL_HOLDINGS';
  enabled: boolean;
  createdAt: string;
  lastTriggeredAt?: string;
}

interface PriceAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletBalance?: string;
}

const LOCAL_STORAGE_ALERTS_KEY = 'ov_price_alerts';

export const PriceAlertModal: React.FC<PriceAlertModalProps> = ({
  isOpen,
  onClose,
  walletBalance = '0',
}) => {
  const toast = useToast();
  const numericWalletBalance = parseFloat(walletBalance) || 0;

  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [selectedFiatCode, setSelectedFiatCode] = useState<string>('NGN');
  const [condition, setCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE');
  const [alertType, setAlertType] = useState<'PER_TOKEN' | 'TOTAL_HOLDINGS'>('PER_TOKEN');
  const [targetPriceInput, setTargetPriceInput] = useState<string>('400');
  const [enablePushNotifications, setEnablePushNotifications] = useState<boolean>(true);

  const selectedFiat = FIAT_CURRENCIES.find((f) => f.code === selectedFiatCode) || FIAT_CURRENCIES[0];

  // Load stored alerts from localStorage and Firestore
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_ALERTS_KEY);
      if (stored) {
        setAlerts(JSON.parse(stored));
      } else {
        // Default seed alert
        const seedAlerts: PriceAlert[] = [
          {
            id: 'alert-seed-1',
            fiatCode: 'NGN',
            condition: 'ABOVE',
            targetPrice: 400.0,
            alertType: 'PER_TOKEN',
            enabled: true,
            createdAt: new Date().toISOString(),
          },
          {
            id: 'alert-seed-2',
            fiatCode: 'USD',
            condition: 'ABOVE',
            targetPrice: 0.30,
            alertType: 'PER_TOKEN',
            enabled: true,
            createdAt: new Date().toISOString(),
          },
        ];
        setAlerts(seedAlerts);
        localStorage.setItem(LOCAL_STORAGE_ALERTS_KEY, JSON.stringify(seedAlerts));
        seedAlerts.forEach(a => savePriceAlertToFirestore(a).catch(err => console.warn('Alert firestore seed error:', err)));
      }
    } catch (e) {
      console.error('Failed to load price alerts:', e);
    }

    fetchPriceAlertsFromFirestore().then(fsAlerts => {
      if (fsAlerts && fsAlerts.length > 0) {
        setAlerts(fsAlerts);
      }
    }).catch(e => console.warn('Fetch price alerts Firestore error:', e));
  }, []);

  // Save alerts helper
  const saveAlerts = (newAlerts: PriceAlert[]) => {
    setAlerts(newAlerts);
    try {
      localStorage.setItem(LOCAL_STORAGE_ALERTS_KEY, JSON.stringify(newAlerts));
      newAlerts.forEach(a => savePriceAlertToFirestore(a).catch(err => console.warn('Alert firestore save error:', err)));
    } catch (e) {
      console.error('Failed to save price alerts:', e);
    }
  };

  // Add new alert
  const handleAddAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedTarget = parseFloat(targetPriceInput);

    if (isNaN(parsedTarget) || parsedTarget <= 0) {
      toast.error('Please enter a valid positive target price threshold.', 'Invalid Threshold');
      return;
    }

    const newAlert: PriceAlert = {
      id: `alert-${Date.now()}`,
      fiatCode: selectedFiatCode,
      condition,
      targetPrice: parsedTarget,
      alertType,
      enabled: true,
      createdAt: new Date().toISOString(),
    };

    const updated = [newAlert, ...alerts];
    saveAlerts(updated);

    toast.success(
      `Alert created for 1 O-Coin ${condition === 'ABOVE' ? '≥' : '≤'} ${selectedFiat.symbol}${parsedTarget} ${selectedFiatCode}`,
      'Price Threshold Saved'
    );

    // Reset input to current rate default
    setTargetPriceInput('');
  };

  // Toggle alert active state
  const handleToggleAlert = (id: string) => {
    const updated = alerts.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a));
    saveAlerts(updated);
  };

  // Delete alert
  const handleDeleteAlert = (id: string) => {
    const updated = alerts.filter((a) => a.id !== id);
    saveAlerts(updated);
    toast.info('Price threshold alert removed from watchlist.', 'Alert Deleted');
  };

  // Test push notification simulation
  const handleTestNotification = (alert: PriceAlert) => {
    const fiat = FIAT_CURRENCIES.find((f) => f.code === alert.fiatCode) || FIAT_CURRENCIES[0];

    // Trigger haptic if available
    if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
      try {
        navigator.vibrate([100, 50, 100]);
      } catch (e) {
        /* ignore */
      }
    }

    toast.success(
      `🚨 ALERT TRIGGERED: O-Coin has reached ${fiat.symbol}${alert.targetPrice} ${fiat.code}! (${
        alert.alertType === 'PER_TOKEN' ? 'Token Rate Target' : 'Holding Portfolio Target'
      })`,
      'DeltaOS Price Push Alert'
    );
  };

  // Set default price when fiat selection changes
  useEffect(() => {
    if (selectedFiat) {
      const defaultVal =
        alertType === 'PER_TOKEN'
          ? (selectedFiat.ratePerOCoin * 1.1).toFixed(2)
          : (selectedFiat.ratePerOCoin * numericWalletBalance * 1.1).toFixed(2);
      setTargetPriceInput(defaultVal);
    }
  }, [selectedFiatCode, alertType, numericWalletBalance]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in font-mono">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 12 }}
          className="bg-slate-900 border border-amber-500/40 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl space-y-6 text-left relative overflow-hidden max-h-[90vh] flex flex-col"
        >
          {/* Top radiance */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-36 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-4 shrink-0">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-amber-500/20 text-amber-400 rounded-2xl border border-amber-500/30">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-white font-display flex items-center gap-2">
                  <span>Price Threshold Alerts</span>
                  <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded uppercase font-bold">
                    Push Enabled
                  </span>
                </h3>
                <p className="text-xs text-slate-400">Set real-time fiat trigger notifications for O-Coin</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-all cursor-pointer text-lg font-bold"
            >
              ✕
            </button>
          </div>

          {/* Scrollable Body Content */}
          <div className="space-y-6 overflow-y-auto pr-1 flex-1 scrollbar-thin scrollbar-thumb-amber-500/30">
            {/* Create New Alert Form */}
            <form onSubmit={handleAddAlert} className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-4">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block">
                + Set New Price Alert
              </span>

              {/* Currency & Condition Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Fiat Currency Selector */}
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase font-bold block">Fiat Currency</label>
                  <select
                    value={selectedFiatCode}
                    onChange={(e) => setSelectedFiatCode(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 text-white font-bold px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {FIAT_CURRENCIES.map((f) => (
                      <option key={f.code} value={f.code}>
                        {f.flag} {f.name} ({f.code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Alert Condition Toggle */}
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase font-bold block">Trigger Condition</label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setCondition('ABOVE')}
                      className={`py-1 text-center text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        condition === 'ABOVE'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Rises Above (≥)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCondition('BELOW')}
                      className={`py-1 text-center text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        condition === 'BELOW'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Drops Below (≤)
                    </button>
                  </div>
                </div>
              </div>

              {/* Scope & Target Price Input */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Scope Selection */}
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase font-bold block">Calculation Scope</label>
                  <select
                    value={alertType}
                    onChange={(e) => setAlertType(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-700 text-white font-bold px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    <option value="PER_TOKEN">1 O-Coin Rate</option>
                    <option value="TOTAL_HOLDINGS">My Total Portfolio Value</option>
                  </select>
                </div>

                {/* Target Price Field */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[10px]">
                    <label className="text-slate-400 uppercase font-bold block">Target Price ({selectedFiat.code})</label>
                    <span className="text-slate-500">
                      Live: {selectedFiat.symbol}
                      {alertType === 'PER_TOKEN'
                        ? selectedFiat.ratePerOCoin.toFixed(2)
                        : (selectedFiat.ratePerOCoin * numericWalletBalance).toFixed(2)}
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-slate-400 font-bold">{selectedFiat.symbol}</span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={targetPriceInput}
                      onChange={(e) => setTargetPriceInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 focus:border-amber-500 text-white font-bold pl-8 pr-3 py-2 rounded-xl text-xs focus:outline-none"
                      placeholder="0.00"
                    />
                  </div>
                </div>
              </div>

              {/* Notifications switch & Submit */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enablePushNotifications}
                    onChange={(e) => setEnablePushNotifications(e.target.checked)}
                    className="accent-amber-500 rounded cursor-pointer"
                  />
                  <span>Send Push & Web Toast Notifications</span>
                </label>

                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer shadow"
                >
                  Save Alert
                </button>
              </div>
            </form>

            {/* Active Threshold Watchlist */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <span>Active Watchlist Alerts</span>
                  <span className="bg-amber-500/20 text-amber-300 text-[10px] px-2 py-0.5 rounded-full border border-amber-500/30">
                    {alerts.filter((a) => a.enabled).length} Active
                  </span>
                </span>
                <span className="text-[10px] text-slate-500">Live Oracle Check Every 10s</span>
              </div>

              {alerts.length === 0 ? (
                <div className="p-6 text-center bg-slate-950 border border-slate-800 rounded-2xl text-slate-500 text-xs">
                  No active price threshold alerts set. Add one above to get notified!
                </div>
              ) : (
                <div className="space-y-2.5">
                  {alerts.map((alert) => {
                    const fiat = FIAT_CURRENCIES.find((f) => f.code === alert.fiatCode) || FIAT_CURRENCIES[0];
                    const currentRate =
                      alert.alertType === 'PER_TOKEN'
                        ? fiat.ratePerOCoin
                        : fiat.ratePerOCoin * numericWalletBalance;

                    const percentDiff = (((currentRate - alert.targetPrice) / alert.targetPrice) * 100).toFixed(1);
                    const isTriggered =
                      alert.condition === 'ABOVE' ? currentRate >= alert.targetPrice : currentRate <= alert.targetPrice;

                    return (
                      <div
                        key={alert.id}
                        className={`bg-slate-950 border rounded-2xl p-3.5 space-y-2 transition-all ${
                          alert.enabled
                            ? isTriggered
                              ? 'border-emerald-500/60 bg-emerald-950/20'
                              : 'border-slate-800 hover:border-amber-500/30'
                            : 'border-slate-800/50 opacity-60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center space-x-2.5 min-w-0">
                            <span className="text-lg">{fiat.flag}</span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-white uppercase">
                                  {alert.fiatCode} {alert.condition === 'ABOVE' ? '≥' : '≤'} {fiat.symbol}
                                  {alert.targetPrice.toLocaleString()}
                                </span>
                                <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">
                                  {alert.alertType === 'PER_TOKEN' ? '1 Token' : 'Portfolio'}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                Current Rate: <strong className="text-amber-400">{fiat.symbol}{currentRate.toFixed(2)}</strong> ({percentDiff}% from target)
                              </p>
                            </div>
                          </div>

                          {/* Action controls */}
                          <div className="flex items-center space-x-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleTestNotification(alert)}
                              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg text-[10px] font-bold transition-all cursor-pointer border border-amber-500/20"
                              title="Test Alert Notification"
                            >
                              🔔 Test
                            </button>

                            {/* Enable/Disable Toggle */}
                            <button
                              type="button"
                              onClick={() => handleToggleAlert(alert.id)}
                              className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                                alert.enabled ? 'bg-emerald-500' : 'bg-slate-800'
                              }`}
                            >
                              <div
                                className={`w-4 h-4 rounded-full bg-white transition-transform ${
                                  alert.enabled ? 'translate-x-4' : 'translate-x-0'
                                }`}
                              />
                            </button>

                            {/* Delete */}
                            <button
                              type="button"
                              onClick={() => handleDeleteAlert(alert.id)}
                              className="p-1 text-slate-500 hover:text-red-400 transition-all cursor-pointer text-xs"
                              title="Remove Alert"
                            >
                              ✕
                            </button>
                          </div>
                        </div>

                        {/* Proximity Progress Bar */}
                        <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-500 ${
                              isTriggered ? 'bg-emerald-400' : 'bg-amber-500'
                            }`}
                            style={{
                              width: `${Math.min(100, Math.max(10, (currentRate / alert.targetPrice) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Footer Controls */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-800 shrink-0">
            <span className="text-[10px] text-slate-500">
              DeltaOS Market Push Notifications Active
            </span>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default PriceAlertModal;
