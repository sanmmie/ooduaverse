import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CitizenProfile } from '../types';
import { useToast } from './Toast';
import { OnlineIndicator, AvatarWithOnlineStatus } from './OnlineIndicator';

interface CallModalProps {
  recipient: CitizenProfile;
  callType: 'voice' | 'video';
  onClose: () => void;
}

export const CallModal: React.FC<CallModalProps> = ({ recipient, callType, onClose }) => {
  const toast = useToast();
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(callType === 'voice');
  const [callDuration, setCallDuration] = useState(0);
  const [callStatus, setCallStatus] = useState<'connecting' | 'connected' | 'ended'>('connecting');
  const [inCallMessage, setInCallMessage] = useState('');
  const [inCallChat, setInCallChat] = useState<{ sender: string; text: string; time: string }[]>([]);

  // Start media stream on mount
  useEffect(() => {
    let activeStream: MediaStream | null = null;

    async function startMedia() {
      try {
        const constraints = {
          audio: true,
          video: callType === 'video' ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
        };
        activeStream = await navigator.mediaDevices.getUserMedia(constraints);
        setStream(activeStream);

        if (localVideoRef.current && callType === 'video') {
          localVideoRef.current.srcObject = activeStream;
        }

        // Simulate connection established after 1.5s
        setTimeout(() => {
          setCallStatus('connected');
          toast.success(`Connected to ${recipient.displayName}!`, `${callType === 'video' ? 'Video' : 'Voice'} Call Active`);
        }, 1500);

      } catch (err: any) {
        console.warn('Call media stream access info:', err);
        // Fallback simulation if camera/microphone permissions are restricted in iframe
        setCallStatus('connected');
        toast.info(`Calling ${recipient.displayName} (Simulated audio/video session)`, "Live Call");
      }
    }

    startMedia();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [callType, recipient]);

  // Call duration counter
  useEffect(() => {
    if (callStatus !== 'connected') return;

    const timer = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [callStatus]);

  const toggleMute = () => {
    if (stream) {
      stream.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
    }
    setIsMuted(!isMuted);
    toast.info(isMuted ? 'Microphone Unmuted' : 'Microphone Muted', 'Audio Control');
  };

  const toggleVideo = () => {
    if (stream) {
      stream.getVideoTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
    }
    setIsVideoOff(!isVideoOff);
    toast.info(isVideoOff ? 'Camera Turned On' : 'Camera Turned Off', 'Video Control');
  };

  const handleEndCall = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    setCallStatus('ended');
    toast.info(`Call with ${recipient.displayName} ended.`, 'Call Disconnected');
    setTimeout(() => {
      onClose();
    }, 400);
  };

  const handleSendInCallMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inCallMessage.trim()) return;

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setInCallChat(prev => [...prev, { sender: 'You', text: inCallMessage.trim(), time: now }]);
    setInCallMessage('');
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/90 backdrop-blur-2xl animate-fade-in overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-3xl bg-slate-900 border border-amber-500/30 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Top Header Bar */}
        <div className="p-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <AvatarWithOnlineStatus isOnline={recipient.isOnline !== false} size="md">
              <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold">
                {recipient.displayName ? recipient.displayName.charAt(0) : 'U'}
              </div>
            </AvatarWithOnlineStatus>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>{recipient.displayName}</span>
                <OnlineIndicator isOnline={recipient.isOnline !== false} showLabel labelText="Online" />
              </h3>
              <p className="text-xs text-amber-400 font-mono">
                {callStatus === 'connecting' && 'Ringing... Connecting encrypted line'}
                {callStatus === 'connected' && `Encrypted Call Active • ${formatTime(callDuration)}`}
                {callStatus === 'ended' && 'Call Ended'}
              </p>
            </div>
          </div>

          <button
            onClick={handleEndCall}
            className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-full border border-red-500/30 transition-colors"
            title="End Call"
          >
            ✕
          </button>
        </div>

        {/* Call View Canvas Area */}
        <div className="relative flex-1 bg-slate-950 min-h-[300px] flex items-center justify-center overflow-hidden p-4">
          {/* Main Display: Video or Avatar */}
          {callType === 'video' && !isVideoOff ? (
            <div className="relative w-full h-full min-h-[280px] bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover rounded-2xl"
              />
              <div className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-md px-3 py-1 rounded-full text-[10px] text-amber-400 border border-amber-500/20 font-mono">
                📹 Live Local Video Feed
              </div>
            </div>
          ) : (
            <div className="text-center space-y-4 my-8">
              <div className="relative inline-block">
                <div className="w-28 h-28 mx-auto rounded-full bg-gradient-to-tr from-amber-500/20 to-yellow-500/20 border-2 border-amber-500/40 flex items-center justify-center text-4xl text-amber-400 shadow-2xl">
                  {recipient.displayName ? recipient.displayName.charAt(0) : '👤'}
                </div>
                {callStatus === 'connected' && (
                  <span className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-slate-950 flex items-center justify-center text-[10px] text-slate-950 font-bold animate-pulse">
                    🎤
                  </span>
                )}
              </div>

              <div>
                <h4 className="text-lg font-black text-white">{recipient.displayName}</h4>
                <p className="text-xs text-slate-400 font-mono mt-1">{recipient.kingdomOrigin || 'OoduaVerse Sovereign Citizen'}</p>
              </div>

              {/* Speaking / Wave Audio Visualizer effect */}
              {callStatus === 'connected' && (
                <div className="flex items-center justify-center gap-1.5 h-6">
                  <span className="w-1.5 h-4 bg-amber-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-6 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-5 bg-amber-400 rounded-full animate-bounce" />
                  <span className="w-1.5 h-3 bg-yellow-400 rounded-full animate-bounce [animation-delay:-0.25s]" />
                </div>
              )}
            </div>
          )}

          {/* In-Call Quick Chat Drawer / Messages */}
          {inCallChat.length > 0 && (
            <div className="absolute bottom-4 left-4 right-4 max-h-32 overflow-y-auto bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-1 backdrop-blur-md">
              {inCallChat.map((msg, idx) => (
                <div key={idx} className="text-xs text-slate-200">
                  <span className="font-bold text-amber-400">{msg.sender}:</span> {msg.text}
                  <span className="text-[9px] text-slate-400 ml-2">{msg.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* In-Call Text Bar */}
        <form onSubmit={handleSendInCallMessage} className="p-2.5 bg-slate-950 border-t border-slate-800 flex gap-2 shrink-0">
          <input
            type="text"
            value={inCallMessage}
            onChange={(e) => setInCallMessage(e.target.value)}
            placeholder={`Send quick note to ${recipient.displayName.split(' ')[0]} during call...`}
            className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500/50"
          />
          <button
            type="submit"
            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl transition-all"
          >
            Send
          </button>
        </form>

        {/* Bottom Call Controls Toolbar */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-center gap-4 shrink-0">
          {/* Mute/Unmute */}
          <button
            onClick={toggleMute}
            className={`p-3.5 rounded-full border transition-all ${
              isMuted
                ? 'bg-red-500/20 border-red-500/40 text-red-400'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
            }`}
            title={isMuted ? 'Unmute Mic' : 'Mute Mic'}
          >
            {isMuted ? '🎙️❌' : '🎙️'}
          </button>

          {/* Video Toggle */}
          {callType === 'video' && (
            <button
              onClick={toggleVideo}
              className={`p-3.5 rounded-full border transition-all ${
                isVideoOff
                  ? 'bg-red-500/20 border-red-500/40 text-red-400'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
              title={isVideoOff ? 'Turn Camera On' : 'Turn Camera Off'}
            >
              {isVideoOff ? '📹❌' : '📹'}
            </button>
          )}

          {/* End Call Button */}
          <button
            onClick={handleEndCall}
            className="px-6 py-3.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider rounded-full shadow-lg transition-all flex items-center gap-2 cursor-pointer"
          >
            <span>🛑</span>
            <span>End Call</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
