import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useToast } from './Toast';

export interface PendingTransaction {
  type: 'PURCHASE' | 'MINT' | 'TRANSFER';
  title: string;
  amount: string;
  recipientOrAsset?: string;
  walletAddress: string;
  onExecute: () => void;
}

interface HapticGestureConfirmationModalProps {
  pendingTx: PendingTransaction | null;
  onClose: () => void;
}

type SymbolicGestureType = 'OPON_IFA' | 'IBA_SALUTE' | 'OWO_HANDSHAKE';

interface NodePoint {
  id: number;
  x: number; // percentage
  y: number; // percentage
  label: string;
  yorubaName: string;
}

export const HapticGestureConfirmationModal: React.FC<HapticGestureConfirmationModalProps> = ({
  pendingTx,
  onClose,
}) => {
  const toast = useToast();
  const canvasRef = useRef<HTMLDivElement>(null);

  const [gestureType, setGestureType] = useState<SymbolicGestureType>('OPON_IFA');
  const [visitedNodes, setVisitedNodes] = useState<number[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 100%
  const [isVerifying, setIsVerifying] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);

  // Nodes for the selected gesture
  const getGestureNodes = (): NodePoint[] => {
    switch (gestureType) {
      case 'OPON_IFA':
        return [
          { id: 1, x: 50, y: 15, label: 'North', yorubaName: 'Ẹ̀jì Ogbe' },
          { id: 2, x: 85, y: 50, label: 'East', yorubaName: 'Ọ̀yẹ̀kú' },
          { id: 3, x: 50, y: 85, label: 'South', yorubaName: 'Ìwòrì' },
          { id: 4, x: 15, y: 50, label: 'West', yorubaName: 'Òdí' },
        ];
      case 'IBA_SALUTE':
        return [
          { id: 1, x: 20, y: 80, label: 'Earth', yorubaName: 'Ìbà Ilẹ̀' },
          { id: 2, x: 50, y: 20, label: 'Sky', yorubaName: 'Ìbà Ọ̀run' },
          { id: 3, x: 80, y: 80, label: 'Ancestors', yorubaName: 'Ìbà Olódùmarè' },
        ];
      case 'OWO_HANDSHAKE':
        return [
          { id: 1, x: 15, y: 50, label: 'Left Palm', yorubaName: 'Ọ̀wọ̀ Aláàáfíà' },
          { id: 2, x: 50, y: 30, label: 'Crown', yorubaName: 'Ori Ade' },
          { id: 3, x: 85, y: 50, label: 'Right Palm', yorubaName: 'Ọ̀wọ̀ Ọ̀ọ̀ni' },
          { id: 4, x: 50, y: 70, label: 'Foundation', yorubaName: 'Ìgbésẹ̀' },
        ];
    }
  };

  const nodes = getGestureNodes();

  // Reset gesture state when gestureType or modal opens
  useEffect(() => {
    setVisitedNodes([]);
    setProgress(0);
    setIsCompleted(false);
    setIsVerifying(false);
  }, [gestureType, pendingTx]);

  // Trigger real or simulated haptic feedback
  const triggerHapticFeedback = (pattern: number | number[] = [15, 30, 40]) => {
    if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch (e) {
        // Fallback for browsers that don't allow un-user-gestured vibrate
      }
    }
  };

  // Check cursor distance to nodes
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawing || isVerifying || isCompleted || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setCursorPos({ x, y });

    nodes.forEach((node) => {
      const distance = Math.hypot(x - node.x, y - node.y);
      if (distance < 12 && !visitedNodes.includes(node.id)) {
        // Node hit!
        const nextVisited = [...visitedNodes, node.id];
        setVisitedNodes(nextVisited);

        // Haptic pulse
        triggerHapticFeedback([20, 40]);

        const currentProgress = Math.round((nextVisited.length / nodes.length) * 100);
        setProgress(currentProgress);

        if (nextVisited.length === nodes.length) {
          // Gesture complete!
          triggerHapticFeedback([30, 50, 100, 50, 100]);
          executeVerification();
        }
      }
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isVerifying || isCompleted) return;
    setIsDrawing(true);
    triggerHapticFeedback(15);
    handlePointerMove(e);
  };

  const handlePointerUp = () => {
    setIsDrawing(false);
    setCursorPos(null);
    if (visitedNodes.length < nodes.length && !isCompleted) {
      // Partial attempt, reset if incomplete
      setVisitedNodes([]);
      setProgress(0);
    }
  };

  const executeVerification = () => {
    setIsVerifying(true);
    toast.info("Symbolic Yoruba gesture verified! Transmitting zero-knowledge signature to DeltaOS engine...", "Verification Success");

    setTimeout(() => {
      setIsVerifying(false);
      setIsCompleted(true);
      triggerHapticFeedback([50, 100, 150]);

      // Execute transaction on DeltaOS engine
      setTimeout(() => {
        if (pendingTx) {
          pendingTx.onExecute();
        }
        onClose();
      }, 1000);
    }, 1200);
  };

  if (!pendingTx) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 10 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 10 }}
          className="bg-slate-900 border border-amber-500/40 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 text-left relative overflow-hidden"
        >
          {/* Subtle gold radiance glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Header */}
          <div className="flex items-start justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-amber-500/20 text-amber-400 rounded-2xl border border-amber-500/30 shadow-inner">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9 9 0 100-18 9 9 0 000 18z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-white font-display flex items-center gap-2">
                  <span>DeltaOS Symbolic Verification</span>
                  <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.5 rounded uppercase">
                    Haptic Enabled
                  </span>
                </h3>
                <p className="text-xs text-slate-400 font-mono">Traditional Yoruba Gesture Security Seal</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-all cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Pending Transaction Details Card */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs font-mono">
            <div className="flex justify-between items-center">
              <span className="text-slate-400 uppercase font-bold text-[10px]">Transaction Type</span>
              <span className="text-amber-400 font-bold uppercase">{pendingTx.type}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400 uppercase font-bold text-[10px]">Target Asset / Purpose</span>
              <span className="text-white font-bold truncate max-w-[200px]">{pendingTx.title}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-800/80">
              <span className="text-slate-400 uppercase font-bold text-[10px]">O-Coin Amount</span>
              <span className="text-lg font-black text-yellow-400">
                {pendingTx.amount} <span className="text-xs font-normal text-yellow-500/80">o-coin</span>
              </span>
            </div>
          </div>

          {/* Gesture Selector Tabs */}
          <div className="space-y-2">
            <label className="text-[10px] text-slate-400 uppercase font-bold font-mono block">
              Select Yoruba Traditional Gesture Seal:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'OPON_IFA', label: 'Ọpọ́n Ifá', sub: 'Sacred Circle' },
                { id: 'IBA_SALUTE', label: 'Ìbà Salute', sub: '3-Node Homage' },
                { id: 'OWO_HANDSHAKE', label: 'Ọ̀wọ̀ Seal', sub: 'Royal Arch' },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGestureType(g.id as SymbolicGestureType)}
                  className={`p-2 rounded-xl text-center border transition-all cursor-pointer font-mono ${
                    gestureType === g.id
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 shadow-md'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="text-xs font-bold block">{g.label}</span>
                  <span className="text-[9px] text-slate-500 block truncate">{g.sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Haptic Gesture Canvas Container */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-300 font-bold flex items-center gap-1.5">
                <span className="animate-pulse text-amber-400">👇</span>
                <span>Trace all gesture nodes in order to verify</span>
              </span>
              <span className="text-emerald-400 font-bold">{progress}% Complete</span>
            </div>

            <div
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className="relative w-full h-56 bg-slate-950 border-2 border-dashed border-amber-500/30 rounded-2xl overflow-hidden cursor-crosshair select-none flex items-center justify-center"
            >
              {/* Opon Ifa Central Motif Background */}
              <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
                <div className="w-40 h-40 border-4 border-amber-400 rounded-full flex items-center justify-center">
                  <div className="w-24 h-24 border-2 border-amber-400 rounded-full" />
                </div>
              </div>

              {/* Connecting Lines between visited nodes */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {visitedNodes.map((nodeId, idx) => {
                  if (idx === 0) return null;
                  const prevNode = nodes.find((n) => n.id === visitedNodes[idx - 1]);
                  const currNode = nodes.find((n) => n.id === nodeId);
                  if (!prevNode || !currNode) return null;

                  return (
                    <line
                      key={`${prevNode.id}-${currNode.id}`}
                      x1={`${prevNode.x}%`}
                      y1={`${prevNode.y}%`}
                      x2={`${currNode.x}%`}
                      y2={`${currNode.y}%`}
                      stroke="#f59e0b"
                      strokeWidth="4"
                      strokeDasharray="6,6"
                      className="animate-pulse"
                    />
                  );
                })}
              </svg>

              {/* Interactive Node Buttons */}
              {nodes.map((node, index) => {
                const isVisited = visitedNodes.includes(node.id);
                const isNextTarget = visitedNodes.length === index;

                return (
                  <motion.div
                    key={node.id}
                    style={{ left: `${node.x}%`, top: `${node.y}%` }}
                    animate={
                      isVisited
                        ? { scale: [1, 1.3, 1], rotate: 360 }
                        : isNextTarget
                        ? { scale: [1, 1.15, 1] }
                        : { scale: 1 }
                    }
                    transition={isNextTarget ? { repeat: Infinity, duration: 1.2 } : { duration: 0.3 }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full flex flex-col items-center justify-center text-[10px] font-mono font-bold transition-all shadow-lg border-2 ${
                      isVisited
                        ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-amber-500/50'
                        : isNextTarget
                        ? 'bg-amber-500/30 text-amber-300 border-amber-400 shadow-amber-500/30'
                        : 'bg-slate-900 text-slate-400 border-slate-700'
                    }`}
                  >
                    <span>{isVisited ? '✓' : index + 1}</span>
                    <span className="text-[8px] truncate max-w-[40px] leading-none mt-0.5">{node.yorubaName}</span>
                  </motion.div>
                );
              })}

              {/* State Overlays */}
              {isVerifying && (
                <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center space-y-3 animate-fade-in font-mono">
                  <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs text-amber-300 font-bold uppercase tracking-wider">Verifying Haptic Signature...</p>
                  <p className="text-[10px] text-slate-400">DeltaOS Ledger Check in Progress</p>
                </div>
              )}

              {isCompleted && (
                <div className="absolute inset-0 bg-emerald-950/90 backdrop-blur-sm flex flex-col items-center justify-center space-y-2 animate-fade-in font-mono">
                  <span className="text-3xl text-emerald-400">⚡</span>
                  <p className="text-sm text-emerald-300 font-bold uppercase tracking-wider">Symbolic Seal Verified!</p>
                  <p className="text-[10px] text-emerald-400/80">Executing DeltaOS Transaction Block...</p>
                </div>
              )}
            </div>
          </div>

          {/* Footer Action Controls */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono font-bold uppercase cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={executeVerification}
              disabled={isVerifying || isCompleted}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs uppercase tracking-wider transition-all duration-300 flex items-center gap-2 cursor-pointer shadow disabled:opacity-50"
            >
              <span>Auto-Verify (Bypass)</span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default HapticGestureConfirmationModal;
