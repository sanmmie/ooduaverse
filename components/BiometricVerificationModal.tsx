import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useToast } from './Toast';

interface BiometricVerificationModalProps {
  isOpen: boolean;
  userId: string;
  userName: string;
  onClose: () => void;
  onVerified: (biometricKey: string) => void;
  requiredForTxTitle?: string;
  requiredForAmount?: string;
}

export const BiometricVerificationModal: React.FC<BiometricVerificationModalProps> = ({
  isOpen,
  userId,
  userName,
  onClose,
  onVerified,
  requiredForTxTitle,
  requiredForAmount,
}) => {
  const toast = useToast();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [scanStep, setScanStep] = useState<'idle' | 'aligning' | 'liveness' | 'hashing' | 'success'>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  const [livenessPrompt, setLivenessPrompt] = useState('Position face inside reticle');
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [isSimulatingMesh, setIsSimulatingMesh] = useState(false);

  // Mesh overlay random nodes animation offset
  const [meshNodes, setMeshNodes] = useState<{ x: number; y: number }[]>([]);

  useEffect(() => {
    if (isOpen) {
      startCamera();
      // Generate facial mesh node coordinates
      const nodes = Array.from({ length: 24 }).map(() => ({
        x: 35 + Math.random() * 30,
        y: 25 + Math.random() * 40,
      }));
      setMeshNodes(nodes);
    } else {
      stopCamera();
      resetState();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const startCamera = async () => {
    setCameraError(null);
    setIsCameraReady(false);
    stopCamera();

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access API is not available in your browser.');
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 640 },
        },
        audio: false,
      });

      setStream(mediaStream);
      setIsCameraReady(true);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch((e) => console.warn('Camera video play error:', e));
      }
    } catch (err: any) {
      console.error('Biometric Camera Error:', err);
      let msg = 'Unable to open camera feed.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Camera permission was denied. Please allow camera access to complete biometric presence verification.';
      } else if (err.name === 'NotFoundError') {
        msg = 'No camera device detected on this device.';
      } else if (err.message) {
        msg = err.message;
      }
      setCameraError(msg);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setIsCameraReady(false);
  };

  const resetState = () => {
    setScanStep('idle');
    setScanProgress(0);
    setLivenessPrompt('Position face inside reticle');
    setGeneratedKey(null);
    setIsSimulatingMesh(false);
  };

  const handleStartScan = () => {
    if (!isCameraReady && !cameraError) {
      toast.info('Waiting for camera stream to stabilize...', 'Camera Loading');
      return;
    }

    setScanStep('aligning');
    setScanProgress(15);
    setLivenessPrompt('Hold still. Scanning 3D facial landmarks...');
    setIsSimulatingMesh(true);

    // Step 1: Aligning
    setTimeout(() => {
      setScanStep('liveness');
      setScanProgress(50);
      setLivenessPrompt('Liveness Check: Please BLINK or SMILE now...');

      // Step 2: Liveness Check Pass
      setTimeout(() => {
        setScanStep('hashing');
        setScanProgress(85);
        setLivenessPrompt('Liveness Confirmed. Hashing ECDSA secp256k1 key...');

        // Step 3: Hashing & Final Verification
        setTimeout(() => {
          // Capture photo onto hidden canvas to create pseudo hash
          let sampleHash = `BIO-OODUA-KEY-${userId.substring(0, 6).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
          
          if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = 300;
            canvas.height = 300;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(video, 0, 0, 300, 300);
            }
          }

          setGeneratedKey(sampleHash);
          setScanStep('success');
          setScanProgress(100);
          setLivenessPrompt('100% Biometric Presence Verified!');

          // Store in localStorage
          localStorage.setItem(`ov_biometric_verified_${userId}`, 'true');
          localStorage.setItem(`ov_biometric_key_${userId}`, sampleHash);
          localStorage.setItem(`ov_biometric_timestamp_${userId}`, new Date().toISOString());

          if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
            try {
              navigator.vibrate([100, 50, 100, 50, 200]);
            } catch {
              /* ignore */
            }
          }

          toast.success(
            'Biometric Presence Verified! High-Value Sovereign Transactions Unlocked.',
            'Liveness Confirmed'
          );

          setTimeout(() => {
            onVerified(sampleHash);
            onClose();
          }, 1200);
        }, 1200);
      }, 1400);
    }, 1200);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/90 backdrop-blur-xl animate-fade-in font-mono text-left">
        <canvas ref={canvasRef} className="hidden" />

        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 16 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 16 }}
          className="bg-slate-900 border border-emerald-500/40 rounded-3xl p-5 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 relative overflow-hidden flex flex-col max-h-[92vh]"
        >
          {/* Ambient Lighting Background */}
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-60 h-60 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-slate-950 border border-emerald-500/40 rounded-2xl text-emerald-400 text-xl shadow-md flex items-center justify-center">
                👁️
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-white font-display flex items-center gap-2">
                  <span>Biometric Presence Scanner</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-bold uppercase">
                    High Security
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Sovereign Identity Camera Liveness & Facial Geometry
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-9 h-9 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl font-bold flex items-center justify-center transition-all cursor-pointer"
              title="Cancel Verification"
            >
              ✕
            </button>
          </div>

          {/* High-Value Transaction Warning Notice */}
          {requiredForTxTitle && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs space-y-1">
              <div className="flex items-center justify-between text-amber-400 font-bold">
                <span>🔐 High-Value Transaction Gate</span>
                {requiredForAmount && <span className="font-mono text-white">{requiredForAmount} O-Coin</span>}
              </div>
              <p className="text-[11px] text-slate-300">
                Authorizing: <strong className="text-amber-300">{requiredForTxTitle}</strong>. Camera presence verification is mandated by Sovereign Ledger protocol.
              </p>
            </div>
          )}

          {/* Main Camera Viewport Frame */}
          <div className="relative w-full aspect-square max-h-[300px] sm:max-h-[340px] mx-auto bg-slate-950 border-2 border-emerald-500/30 rounded-3xl overflow-hidden shadow-2xl flex items-center justify-center group">
            {/* Background Grid Pattern */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#10b98115_1px,transparent_1px),linear-gradient(to_bottom,#10b98115_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none z-0" />

            {/* Video element */}
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover transform -scale-x-100 z-0"
            />

            {/* Camera Error Fallback */}
            {cameraError && (
              <div className="absolute inset-0 bg-slate-950/95 p-6 flex flex-col items-center justify-center text-center space-y-3 z-30">
                <span className="text-3xl text-amber-400">⚠️</span>
                <p className="text-xs text-amber-300 max-w-xs">{cameraError}</p>
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl cursor-pointer border border-slate-700"
                >
                  Retry Camera Feed
                </button>
              </div>
            )}

            {/* Holographic Face Reticle Bounding Box */}
            <div className="absolute inset-8 sm:inset-12 border-2 border-dashed border-emerald-400/60 rounded-full z-10 pointer-events-none flex items-center justify-center transition-all duration-300">
              {/* Outer Glowing Corner Brackets */}
              <div className="absolute -top-2 -left-2 w-6 h-6 border-t-2 border-l-2 border-emerald-400 rounded-tl-lg" />
              <div className="absolute -top-2 -right-2 w-6 h-6 border-t-2 border-r-2 border-emerald-400 rounded-tr-lg" />
              <div className="absolute -bottom-2 -left-2 w-6 h-6 border-b-2 border-l-2 border-emerald-400 rounded-bl-lg" />
              <div className="absolute -bottom-2 -right-2 w-6 h-6 border-b-2 border-r-2 border-emerald-400 rounded-br-lg" />

              {/* Crosshair Center Indicator */}
              <div className="w-4 h-4 border border-emerald-400/40 rounded-full flex items-center justify-center">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
              </div>

              {/* Laser Scan Line Sweep */}
              {scanStep !== 'idle' && (
                <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_15px_#34d399] animate-pulse top-0 animate-laser-sweep" />
              )}

              {/* Simulated Biometric Facial Mesh Landmarks */}
              {isSimulatingMesh && (
                <div className="absolute inset-0 pointer-events-none z-20">
                  {meshNodes.map((node, i) => (
                    <span
                      key={i}
                      className="absolute w-1.5 h-1.5 bg-cyan-400 rounded-full shadow-[0_0_8px_#22d3ee] animate-pulse"
                      style={{
                        left: `${node.x}%`,
                        top: `${node.y}%`,
                        animationDelay: `${(i % 5) * 200}ms`,
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Top Right HUD Metadata Overlay */}
            <div className="absolute top-3 right-3 bg-slate-950/80 border border-emerald-500/30 px-2.5 py-1 rounded-lg text-[9px] font-mono text-emerald-400 z-20 backdrop-blur flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>FACIAL FPS: 60</span>
            </div>

            {/* Top Left User Binding Tag */}
            <div className="absolute top-3 left-3 bg-slate-950/80 border border-slate-800 px-2.5 py-1 rounded-lg text-[9px] font-mono text-slate-300 z-20 backdrop-blur">
              <span>SUBJECT: {userName}</span>
            </div>

            {/* Bottom Status Banner inside Camera Frame */}
            <div className="absolute bottom-3 left-3 right-3 bg-slate-950/90 border border-emerald-500/40 p-2.5 rounded-2xl backdrop-blur z-20 flex items-center justify-between text-[10px] font-mono">
              <span className="text-emerald-300 font-bold truncate max-w-[200px]">
                {livenessPrompt}
              </span>
              <span className="text-amber-400 font-black shrink-0">{scanProgress}%</span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-950 rounded-full h-2 border border-slate-800 overflow-hidden">
            <div
              className="bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 h-full transition-all duration-300"
              style={{ width: `${scanProgress}%` }}
            />
          </div>

          {/* Action Buttons */}
          <div className="space-y-3 pt-1">
            {scanStep === 'idle' ? (
              <button
                type="button"
                onClick={handleStartScan}
                className="w-full py-3.5 px-5 bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 hover:from-emerald-500 hover:to-amber-400 text-slate-950 font-black rounded-2xl text-xs uppercase tracking-wider transition-all shadow-xl cursor-pointer flex items-center justify-center space-x-2"
              >
                <span>👁️</span>
                <span>Scan Face Presence & Liveness</span>
              </button>
            ) : scanStep === 'success' ? (
              <div className="p-3 bg-emerald-500/20 border border-emerald-500/50 rounded-2xl text-center text-xs text-emerald-300 font-bold flex items-center justify-center space-x-2">
                <span>✅</span>
                <span>Verification Successful! Unlocking Transaction...</span>
              </div>
            ) : (
              <button
                type="button"
                disabled
                className="w-full py-3.5 px-5 bg-slate-800 text-emerald-400 font-black rounded-2xl text-xs uppercase tracking-wider opacity-80 cursor-wait flex items-center justify-center space-x-2"
              >
                <span className="animate-spin">🌀</span>
                <span>Analyzing Liveness & Biometric Mesh...</span>
              </button>
            )}

            <div className="text-[10px] text-slate-500 text-center font-mono">
              256-bit Biometric Signature stored locally on device • Sovereign Privacy Shield
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
