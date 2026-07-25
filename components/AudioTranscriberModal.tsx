import React, { useState, useRef } from 'react';
import Modal from './Modal';
import { LoadingSpinner, SpeakerIcon } from './icons/Icons';
import { useToast } from './Toast';
import { transcribeAudioWithGemini, generateTextToSpeech, decode, decodeAudioData } from '../services/geminiService';

interface AudioTranscriberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTranscript?: (transcript: string) => void;
}

export const AudioTranscriberModal: React.FC<AudioTranscriberModalProps> = ({
  isOpen,
  onClose,
  onSelectTranscript
}) => {
  const toast = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState<string>('');
  const [isPlayingPronunciation, setIsPlayingPronunciation] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const mimeType = mediaRecorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);

        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      setTranscript('');
      setAudioBlob(null);
      setAudioUrl(null);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

      toast.info('Recording started. Speak clearly in Yoruba or English...', 'Microphone Active');
    } catch (err: any) {
      console.error('Error accessing microphone:', err);
      toast.error('Unable to access microphone. Please check browser permissions.', 'Microphone Error');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      toast.success('Recording captured. Click Transcribe to process with Gemini 3.5 Flash.', 'Audio Recorded');
    }
  };

  const handleTranscribe = async () => {
    if (!audioBlob) return;
    setIsTranscribing(true);

    try {
      // Read blob as base64
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const result = reader.result as string;
        const base64Audio = result.split(',')[1];
        const mimeType = audioBlob.type || 'audio/webm';

        try {
          const text = await transcribeAudioWithGemini(base64Audio, mimeType);
          setTranscript(text);
          toast.success('Audio successfully transcribed by gemini-3.5-flash!', 'Transcription Complete');
        } catch (error: any) {
          console.error(error);
          toast.error(error.message || 'Failed to transcribe audio.', 'Transcription Error');
        } finally {
          setIsTranscribing(false);
        }
      };
    } catch (err: any) {
      console.error(err);
      setIsTranscribing(false);
      toast.error('Error processing audio data.', 'File Error');
    }
  };

  const handleCopy = () => {
    if (!transcript) return;
    navigator.clipboard.writeText(transcript);
    toast.success('Transcript copied to clipboard!', 'Copied');
  };

  const handleUseTranscript = () => {
    if (!transcript) return;
    if (onSelectTranscript) {
      onSelectTranscript(transcript);
    }
    // Also dispatch global search event
    window.dispatchEvent(new CustomEvent('ooduaverse-global-search', {
      detail: { query: transcript }
    }));
    toast.success(`Broadcasting query "${transcript}" across OoduaVerse...`, 'Query Dispatched');
    onClose();
  };

  const handlePlayPronunciation = async () => {
    if (!transcript || isPlayingPronunciation) return;
    setIsPlayingPronunciation(true);
    try {
      const base64Pcm = await generateTextToSpeech(transcript, 'Ọ̀yọ́ Standard Yorùbá');
      const audioBytes = decode(base64Pcm);
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const audioBuffer = await decodeAudioData(audioBytes, ctx, 24000, 1);

      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.onended = () => setIsPlayingPronunciation(false);
      source.start();
    } catch (err) {
      console.error(err);
      setIsPlayingPronunciation(false);
      toast.error('Failed to generate speech for transcript.', 'TTS Error');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="🎙️ Gemini 3.5 Flash Audio Transcriber">
      <div className="space-y-5 py-1 text-theme-primary">
        
        {/* Banner */}
        <div className="p-3 bg-theme-accent/10 border border-theme-accent/30 rounded-xl flex items-center gap-3">
          <div className="p-2 bg-theme-accent text-slate-950 rounded-xl font-bold text-lg">
            ⚡
          </div>
          <div className="text-xs">
            <span className="font-bold text-theme-accent block font-mono uppercase">AI Speech-to-Text Studio</span>
            <p className="text-theme-secondary leading-tight mt-0.5">
              Record microphone audio to generate verbatim transcriptions in Yorùbá (with tonal diacritics) or English powered by <strong className="text-theme-primary">gemini-3.5-flash</strong>.
            </p>
          </div>
        </div>

        {/* Recorder Box */}
        <div className="p-6 bg-theme-main/50 border border-theme-border rounded-2xl flex flex-col items-center justify-center space-y-4 shadow-inner">
          <div className="text-center">
            <span className="text-3xl font-mono font-extrabold text-theme-accent tracking-widest">
              {formatTime(recordingTime)}
            </span>
            <p className="text-[10px] text-theme-secondary font-mono mt-1 uppercase">
              {isRecording ? '🔴 Live Audio Capture...' : audioBlob ? '✅ Recording Captured' : 'Ready to record'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!isRecording ? (
              <button
                onClick={startRecording}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-rose-600/30 transition-all cursor-pointer"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
                <span>Start Recording</span>
              </button>
            ) : (
              <button
                onClick={stopRecording}
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer animate-pulse"
              >
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-950" />
                <span>Stop Recording</span>
              </button>
            )}
          </div>

          {audioUrl && !isRecording && (
            <div className="w-full pt-2">
              <audio src={audioUrl} controls className="w-full h-8 rounded-lg" />
            </div>
          )}
        </div>

        {/* Action Button: Transcribe */}
        {audioBlob && !isRecording && (
          <button
            onClick={handleTranscribe}
            disabled={isTranscribing}
            className="w-full py-3 bg-theme-accent hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-md"
          >
            {isTranscribing ? (
              <>
                <LoadingSpinner />
                <span>Transcribing with gemini-3.5-flash...</span>
              </>
            ) : (
              <>
                <span>✨ Transcribe Audio with Gemini 3.5 Flash</span>
              </>
            )}
          </button>
        )}

        {/* Transcript Output Box */}
        {transcript && (
          <div className="space-y-3 p-4 bg-theme-card/80 border border-theme-border rounded-2xl animate-fade-in shadow-md">
            <div className="flex items-center justify-between border-b border-theme-border/60 pb-2">
              <span className="text-xs font-bold text-theme-accent font-mono uppercase tracking-wider flex items-center gap-1.5">
                <span>📝</span>
                <span>Transcribed Result</span>
              </span>
              <button
                onClick={handlePlayPronunciation}
                disabled={isPlayingPronunciation}
                className={`p-1.5 bg-theme-main border border-theme-border text-theme-accent rounded-lg text-xs hover:bg-theme-accent hover:text-slate-950 transition-all cursor-pointer ${isPlayingPronunciation ? 'animate-pulse' : ''}`}
                title="Listen with Yoruba TTS"
              >
                <SpeakerIcon />
              </button>
            </div>

            <p className="text-sm font-sans leading-relaxed text-theme-primary bg-theme-main/60 p-3 rounded-xl border border-theme-border/50 select-all font-medium">
              {transcript}
            </p>

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={handleCopy}
                className="flex-1 py-2 bg-theme-main hover:bg-theme-main/80 border border-theme-border text-theme-primary rounded-xl text-xs font-semibold transition-all cursor-pointer"
              >
                📋 Copy Text
              </button>
              <button
                onClick={handleUseTranscript}
                className="flex-1 py-2 bg-theme-accent text-slate-950 font-bold rounded-xl text-xs transition-all hover:bg-amber-300 cursor-pointer"
              >
                🔍 Search in OoduaVerse
              </button>
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-theme-border/60 flex items-center justify-between text-[10px] text-theme-secondary font-mono">
          <span>Model: gemini-3.5-flash</span>
          <span>Supports: Yorùbá diacritics & English</span>
        </div>
      </div>
    </Modal>
  );
};

export default AudioTranscriberModal;
