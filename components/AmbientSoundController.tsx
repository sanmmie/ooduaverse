import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useToast } from './Toast';

interface DrumPreset {
  name: string;
  yorubaName: string;
  description: string;
  bpm: number;
  steps: {
    gangan: number[]; // 0 = rest, 1 = low tap, 2 = slide up, 3 = high slide down
    bata: number[];   // 0 = rest, 1 = low bass, 2 = sharp slap
    sekere: number[]; // 0 = rest, 1 = shake, 2 = accent rattle
  };
}

const PRESETS: DrumPreset[] = [
  {
    name: 'Homage Ritual',
    yorubaName: 'Ìbà l’ọ́nà',
    description: 'A slow, majestic, highly spiritual rhythm invoking ancestral peace and grounding.',
    bpm: 92,
    steps: {
      gangan: [2, 0, 1, 0, 3, 0, 2, 1],
      bata:   [1, 0, 0, 2, 1, 0, 2, 0],
      sekere: [1, 1, 1, 1, 1, 1, 2, 1]
    }
  },
  {
    name: 'Lively Gathering',
    yorubaName: 'Ilù Agbégẹ́',
    description: 'A lively, festive call-and-response rhythm rich with swift pitch-bent talking drum phrases.',
    bpm: 114,
    steps: {
      gangan: [2, 3, 1, 2, 0, 3, 2, 3],
      bata:   [1, 2, 0, 1, 2, 1, 0, 2],
      sekere: [1, 2, 1, 2, 1, 2, 1, 2]
    }
  },
  {
    name: 'Cosmic Meditation',
    yorubaName: 'Àṣà Àdùrà',
    description: 'A steady, minimalist, deep-trance flow suited for long reading or development sessions.',
    bpm: 80,
    steps: {
      gangan: [1, 0, 0, 2, 0, 0, 1, 0],
      bata:   [1, 0, 1, 0, 0, 0, 1, 0],
      sekere: [1, 0, 1, 0, 1, 0, 2, 0]
    }
  }
];

export const AmbientSoundController: React.FC = () => {
  const toast = useToast();
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activePresetIndex, setActivePresetIndex] = useState<number>(0);
  const [bpm, setBpm] = useState<number>(92);
  const [isMixerOpen, setIsMixerOpen] = useState<boolean>(false);

  // Mixer Volumes (0 to 1)
  const [masterVolume, setMasterVolume] = useState<number>(0.3);
  const [ganganVolume, setGanganVolume] = useState<number>(0.6);
  const [bataVolume, setBataVolume] = useState<number>(0.5);
  const [sekereVolume, setSekereVolume] = useState<number>(0.4);

  // Active step for visual feedback
  const [currentStep, setCurrentStep] = useState<number>(-1);

  // Web Audio Nodes and state
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainNodeRef = useRef<GainNode | null>(null);
  const ganganGainNodeRef = useRef<GainNode | null>(null);
  const bataGainNodeRef = useRef<GainNode | null>(null);
  const sekereGainNodeRef = useRef<GainNode | null>(null);

  // Scheduler tracking variables
  const nextNoteTimeRef = useRef<number>(0);
  const stepIndexRef = useRef<number>(0);
  const schedulerTimerIdRef = useRef<number | null>(null);

  const activePreset = PRESETS[activePresetIndex];

  // Helper to lazily initialize AudioContext
  const initAudio = () => {
    if (audioCtxRef.current) return;

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass();
    audioCtxRef.current = ctx;

    // Master gain
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(masterVolume, ctx.currentTime);
    masterGain.connect(ctx.destination);
    masterGainNodeRef.current = masterGain;

    // Instrument gains
    const gGain = ctx.createGain();
    gGain.gain.setValueAtTime(ganganVolume, ctx.currentTime);
    gGain.connect(masterGain);
    ganganGainNodeRef.current = gGain;

    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(bataVolume, ctx.currentTime);
    bGain.connect(masterGain);
    bataGainNodeRef.current = bGain;

    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(sekereVolume, ctx.currentTime);
    sGain.connect(masterGain);
    sekereGainNodeRef.current = sGain;
  };

  // Sync volumes when sliders move
  useEffect(() => {
    if (masterGainNodeRef.current && audioCtxRef.current) {
      masterGainNodeRef.current.gain.linearRampToValueAtTime(masterVolume, audioCtxRef.current.currentTime + 0.05);
    }
  }, [masterVolume]);

  useEffect(() => {
    if (ganganGainNodeRef.current && audioCtxRef.current) {
      ganganGainNodeRef.current.gain.linearRampToValueAtTime(ganganVolume, audioCtxRef.current.currentTime + 0.05);
    }
  }, [ganganVolume]);

  useEffect(() => {
    if (bataGainNodeRef.current && audioCtxRef.current) {
      bataGainNodeRef.current.gain.linearRampToValueAtTime(bataVolume, audioCtxRef.current.currentTime + 0.05);
    }
  }, [bataVolume]);

  useEffect(() => {
    if (sekereGainNodeRef.current && audioCtxRef.current) {
      sekereGainNodeRef.current.gain.linearRampToValueAtTime(sekereVolume, audioCtxRef.current.currentTime + 0.05);
    }
  }, [sekereVolume]);

  // Sync preset BPM
  useEffect(() => {
    setBpm(activePreset.bpm);
  }, [activePresetIndex]);

  // Generate White Noise Buffer for Sekere
  const createNoiseBuffer = (ctx: AudioContext): AudioBuffer => {
    const bufferSize = ctx.sampleRate * 2; // 2 seconds
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  };

  // --- SOUND SYNTHESIZERS ---

  // Synthesize Sekere (Rattle/Shaker)
  const playSekere = (time: number, type: number) => {
    const ctx = audioCtxRef.current;
    const gainNode = sekereGainNodeRef.current;
    if (!ctx || !gainNode || type === 0) return;

    // Create a noise source
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = createNoiseBuffer(ctx);

    // Filter to isolate shaker frequencies (highpass/bandpass around 5000Hz)
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(type === 2 ? 6500 : 5000, time);
    filter.Q.setValueAtTime(type === 2 ? 2.5 : 1.5, time);

    // Amplitude envelope
    const env = ctx.createGain();
    const duration = type === 2 ? 0.12 : 0.06; // longer rattle on accent
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(type === 2 ? 0.8 : 0.5, time + 0.005);
    env.gain.exponentialRampToValueAtTime(0.001, time + duration);

    // Route
    noiseSource.connect(filter);
    filter.connect(env);
    env.connect(gainNode);

    noiseSource.start(time);
    noiseSource.stop(time + duration + 0.01);
  };

  // Synthesize Talking Drum (Gangan) - Pitch slide oscillator
  const playGangan = (time: number, type: number) => {
    const ctx = audioCtxRef.current;
    const gainNode = ganganGainNodeRef.current;
    if (!ctx || !gainNode || type === 0) return;

    // Osc modeling skin tension
    const osc = ctx.createOscillator();
    osc.type = 'sine';

    // Squeezing ropes modulations:
    // 1 = low stable, 2 = slide up, 3 = high slide down
    if (type === 1) {
      osc.frequency.setValueAtTime(140, time);
      osc.frequency.exponentialRampToValueAtTime(130, time + 0.15);
    } else if (type === 2) {
      osc.frequency.setValueAtTime(120, time);
      osc.frequency.exponentialRampToValueAtTime(260, time + 0.18);
    } else if (type === 3) {
      osc.frequency.setValueAtTime(280, time);
      osc.frequency.exponentialRampToValueAtTime(150, time + 0.2);
    }

    // Traditional wooden resonance filter
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(220, time);
    bandpass.Q.setValueAtTime(1.0, time);

    // Lowpass filter to keep it warm and organic
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(800, time);

    // Amplitude decay envelope
    const env = ctx.createGain();
    const duration = type === 2 ? 0.22 : 0.16;
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(0.7, time + 0.004);
    env.gain.exponentialRampToValueAtTime(0.001, time + duration);

    // Add brief leather hit stick transient (high noise tap)
    const clickNoise = ctx.createBufferSource();
    clickNoise.buffer = createNoiseBuffer(ctx);
    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = 'bandpass';
    clickFilter.frequency.setValueAtTime(1200, time);
    
    const clickEnv = ctx.createGain();
    clickEnv.gain.setValueAtTime(0.3, time);
    clickEnv.gain.exponentialRampToValueAtTime(0.001, time + 0.015);

    clickNoise.connect(clickFilter);
    clickFilter.connect(clickEnv);
    clickEnv.connect(gainNode);

    // Route main oscillator
    osc.connect(bandpass);
    bandpass.connect(lowpass);
    lowpass.connect(env);
    env.connect(gainNode);

    clickNoise.start(time);
    clickNoise.stop(time + 0.02);

    osc.start(time);
    osc.stop(time + duration + 0.01);
  };

  // Synthesize Bata Drum (Double-headed bass/snare balance)
  const playBata = (time: number, type: number) => {
    const ctx = audioCtxRef.current;
    const gainNode = bataGainNodeRef.current;
    if (!ctx || !gainNode || type === 0) return;

    // Body resonant oscillator
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    
    // 1 = Deep Bass, 2 = Sharp high-tension slap
    if (type === 1) {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(85, time);
      osc.frequency.exponentialRampToValueAtTime(60, time + 0.25);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(180, time);

      env.gain.setValueAtTime(0, time);
      env.gain.linearRampToValueAtTime(0.9, time + 0.005);
      env.gain.exponentialRampToValueAtTime(0.001, time + 0.3);

      osc.connect(lp);
      lp.connect(env);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(200, time);
      osc.frequency.exponentialRampToValueAtTime(130, time + 0.12);

      // Higher pass to represent slap wood/leather contact
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(320, time);
      bp.Q.setValueAtTime(2.0, time);

      env.gain.setValueAtTime(0, time);
      env.gain.linearRampToValueAtTime(0.65, time + 0.002);
      env.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

      // Extra white noise punch for slap
      const slapNoise = ctx.createBufferSource();
      slapNoise.buffer = createNoiseBuffer(ctx);
      const slapFilter = ctx.createBiquadFilter();
      slapFilter.type = 'highpass';
      slapFilter.frequency.setValueAtTime(1000, time);

      const slapEnv = ctx.createGain();
      slapEnv.gain.setValueAtTime(0.35, time);
      slapEnv.gain.exponentialRampToValueAtTime(0.001, time + 0.035);

      slapNoise.connect(slapFilter);
      slapFilter.connect(slapEnv);
      slapEnv.connect(gainNode);
      slapNoise.start(time);
      slapNoise.stop(time + 0.04);

      osc.connect(bp);
      bp.connect(env);
    }

    env.connect(gainNode);
    osc.start(time);
    osc.stop(time + 0.35);
  };

  // Scheduler: Clock mechanism checking for steps to trigger
  const scheduler = () => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    // Schedule next notes ahead of current time by 100ms
    while (nextNoteTimeRef.current < ctx.currentTime + 0.1) {
      const scheduleTime = nextNoteTimeRef.current;
      const currentStepIdx = stepIndexRef.current;

      // Fetch trigger types from preset arrays at current index
      const ganganTrigger = activePreset.steps.gangan[currentStepIdx] || 0;
      const bataTrigger = activePreset.steps.bata[currentStepIdx] || 0;
      const sekereTrigger = activePreset.steps.sekere[currentStepIdx] || 0;

      // Play synthesized instruments
      playGangan(scheduleTime, ganganTrigger);
      playBata(scheduleTime, bataTrigger);
      playSekere(scheduleTime, sekereTrigger);

      // Push visual step sync to React UI thread safely
      const targetStep = currentStepIdx;
      setTimeout(() => {
        setCurrentStep(targetStep);
      }, (scheduleTime - ctx.currentTime) * 1000);

      // Calculate time gap to next note (assuming steps of 8th notes)
      const secondsPerBeat = 60.0 / bpm;
      const stepDuration = secondsPerBeat / 2; // 8th note spacing
      
      nextNoteTimeRef.current += stepDuration;
      stepIndexRef.current = (stepIndexRef.current + 1) % 8; // infinite cycle over 8 steps
    }

    // Call scheduler again in 25ms
    schedulerTimerIdRef.current = window.setTimeout(scheduler, 25);
  };

  const startLoop = () => {
    initAudio();
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }

    setIsPlaying(true);
    nextNoteTimeRef.current = audioCtxRef.current ? audioCtxRef.current.currentTime + 0.05 : 0;
    stepIndexRef.current = 0;
    scheduler();

    toast.success(`Playing traditional Oodua loop: ${activePreset.yorubaName}`, "Ambient Sound Initiated");
  };

  const stopLoop = () => {
    if (schedulerTimerIdRef.current) {
      clearTimeout(schedulerTimerIdRef.current);
      schedulerTimerIdRef.current = null;
    }
    setIsPlaying(false);
    setCurrentStep(-1);
  };

  const toggleSound = () => {
    if (isPlaying) {
      stopLoop();
    } else {
      startLoop();
    }
  };

  // Handle cleanup on unmount
  useEffect(() => {
    return () => {
      if (schedulerTimerIdRef.current) {
        clearTimeout(schedulerTimerIdRef.current);
      }
    };
  }, []);

  return (
    <div className="relative">
      
      {/* HEADER BAR ROW ICON CONTROLLER */}
      <div className="flex items-center gap-2">
        
        {/* Pulsing visualizer indicators when playing */}
        {isPlaying && (
          <div className="hidden sm:flex items-end gap-0.5 h-3.5 px-1">
            {[1, 2, 3, 4, 5].map((bar) => {
              // Create randomized slight animations for organic audio-visual aesthetic
              const animDelays = ['0.1s', '0.3s', '0.5s', '0.2s', '0.4s'];
              return (
                <span 
                  key={bar} 
                  className="w-0.5 bg-amber-400 rounded-full animate-pulse"
                  style={{ 
                    height: `${Math.floor(Math.random() * 12) + 4}px`,
                    animationDuration: '0.8s',
                    animationDelay: animDelays[bar - 1]
                  }}
                ></span>
              );
            })}
          </div>
        )}

        <button
          onClick={toggleSound}
          className={`px-3 py-1.5 rounded-xl border flex items-center gap-2 text-xs font-semibold font-mono transition-all duration-300 cursor-pointer shadow-sm ${
            isPlaying
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-400 animate-pulse'
              : 'bg-theme-card/60 border-theme-border text-theme-secondary hover:text-theme-primary hover:border-theme-accent/30'
          }`}
          title="Toggle Yoruba Ambient Percussion Loops"
        >
          <span>🥁</span>
          <span className="hidden md:inline">{isPlaying ? 'Ambience Playing' : 'Ambient Loop'}</span>
        </button>

        {/* Mixer toggle button */}
        <button
          onClick={() => setIsMixerOpen(!isMixerOpen)}
          className={`p-1.5 rounded-xl border flex items-center justify-center transition-all duration-300 cursor-pointer shadow-sm ${
            isMixerOpen 
              ? 'bg-amber-500/20 border-amber-500/40 text-amber-400' 
              : 'bg-theme-card/60 border-theme-border text-theme-secondary hover:text-theme-primary hover:border-theme-accent/20'
          }`}
          title="Customize Ambient Mixer Volumes"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
          </svg>
        </button>
      </div>

      {/* OVERLAY MIXER PANEL DROPDOWN */}
      <AnimatePresence>
        {isMixerOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute right-0 mt-2 w-72 bg-slate-950/95 border border-slate-800 rounded-2xl p-5 shadow-2xl z-30 font-mono text-xs backdrop-blur-md space-y-4"
          >
            {/* Title and Preset chooser */}
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div>
                <h4 className="font-bold text-amber-400">Yoruba Ambient Mixer</h4>
                <p className="text-[9px] text-slate-500">Procedural drumming synthesizer.</p>
              </div>
              <button 
                onClick={() => setIsMixerOpen(false)}
                className="text-slate-400 hover:text-white font-sans text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Presets List */}
            <div className="space-y-1.5">
              <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Select Ritual Rhythm</span>
              <div className="grid grid-cols-1 gap-1">
                {PRESETS.map((preset, idx) => (
                  <button
                    key={preset.name}
                    onClick={() => {
                      setActivePresetIndex(idx);
                      // If playing, restart the loop to sync the patterns/bpm properly
                      if (isPlaying) {
                        stopLoop();
                        setTimeout(() => {
                          startLoop();
                        }, 50);
                      }
                    }}
                    className={`px-3 py-2 rounded-xl text-left transition-all border cursor-pointer ${
                      activePresetIndex === idx
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                        : 'bg-slate-900/40 border-slate-900 text-slate-400 hover:text-white hover:bg-slate-900/80'
                    }`}
                  >
                    <div className="flex justify-between items-center font-bold">
                      <span>{preset.yorubaName}</span>
                      <span className="text-[9px] bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">{preset.bpm} BPM</span>
                    </div>
                    <div className="text-[9px] text-slate-500 mt-0.5">{preset.name} - {preset.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* STEP SEQUENCER VISUALIZER RHYTHM BOX */}
            <div className="space-y-1 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/40">
              <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block mb-1">Rhythm Step Monitor</span>
              <div className="flex justify-between items-center gap-1">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((step) => {
                  const isActive = step === currentStep;
                  
                  // Determine details of active sound in this step
                  const hasGangan = activePreset.steps.gangan[step] !== 0;
                  const hasBata = activePreset.steps.bata[step] !== 0;
                  const hasSekere = activePreset.steps.sekere[step] !== 0;

                  return (
                    <div 
                      key={step} 
                      className={`flex-1 h-7 rounded flex flex-col items-center justify-center border transition-all ${
                        isActive
                          ? 'bg-amber-500/30 border-amber-400 scale-105 z-10 shadow shadow-amber-500/20'
                          : 'bg-slate-950/80 border-slate-900'
                      }`}
                    >
                      <span className={`text-[8px] font-bold ${isActive ? 'text-amber-400' : 'text-slate-600'}`}>{step + 1}</span>
                      <div className="flex gap-0.5 mt-0.5">
                        <span className={`w-1 h-1 rounded-full ${hasGangan ? (isActive ? 'bg-amber-400' : 'bg-emerald-500/60') : 'bg-slate-800'}`}></span>
                        <span className={`w-1 h-1 rounded-full ${hasBata ? (isActive ? 'bg-amber-400' : 'bg-rose-500/60') : 'bg-slate-800'}`}></span>
                        <span className={`w-1 h-1 rounded-full ${hasSekere ? (isActive ? 'bg-amber-400' : 'bg-indigo-500/60') : 'bg-slate-800'}`}></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* VOLUMES MIXER BOARD SLIDERS */}
            <div className="space-y-3 pt-2">
              <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">Mixer Console</span>
              
              {/* Master volume slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span className="font-bold text-slate-300">MASTER LEVEL</span>
                  <span>{Math.round(masterVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={masterVolume}
                  onChange={(e) => setMasterVolume(parseFloat(e.target.value))}
                  className="w-full accent-amber-500 bg-slate-900 h-1 rounded-lg cursor-pointer"
                />
              </div>

              {/* Instrument separate channels */}
              <div className="grid grid-cols-1 gap-2 border-t border-slate-900 pt-2.5">
                {/* Gangan channel */}
                <div className="flex items-center gap-3">
                  <span className="w-16 text-[10px] text-slate-400 font-bold">GANGAN</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={ganganVolume}
                    onChange={(e) => setGanganVolume(parseFloat(e.target.value))}
                    className="flex-grow accent-emerald-500 bg-slate-900 h-1 rounded-lg cursor-pointer"
                  />
                  <span className="w-7 text-right text-[10px] text-slate-500">{Math.round(ganganVolume * 100)}</span>
                </div>

                {/* Bata channel */}
                <div className="flex items-center gap-3">
                  <span className="w-16 text-[10px] text-slate-400 font-bold">BÀTÁ</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={bataVolume}
                    onChange={(e) => setBataVolume(parseFloat(e.target.value))}
                    className="flex-grow accent-rose-500 bg-slate-900 h-1 rounded-lg cursor-pointer"
                  />
                  <span className="w-7 text-right text-[10px] text-slate-500">{Math.round(bataVolume * 100)}</span>
                </div>

                {/* Sekere channel */}
                <div className="flex items-center gap-3">
                  <span className="w-16 text-[10px] text-slate-400 font-bold">ṢẸ̀KẸ̀RẸ̀</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={sekereVolume}
                    onChange={(e) => setSekereVolume(parseFloat(e.target.value))}
                    className="flex-grow accent-indigo-500 bg-slate-900 h-1 rounded-lg cursor-pointer"
                  />
                  <span className="w-7 text-right text-[10px] text-slate-500">{Math.round(sekereVolume * 100)}</span>
                </div>
              </div>
            </div>

            {/* Tempo Control slider */}
            <div className="space-y-1 pt-2 border-t border-slate-900">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span className="font-bold">TEMPO (BPM)</span>
                <span>{bpm} BPM</span>
              </div>
              <input
                type="range"
                min="60"
                max="140"
                step="1"
                value={bpm}
                onChange={(e) => setBpm(parseInt(e.target.value))}
                className="w-full accent-yellow-400 bg-slate-900 h-1 rounded-lg cursor-pointer"
              />
            </div>

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
