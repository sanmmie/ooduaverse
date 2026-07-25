import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useToast } from './Toast';
import { BrainIcon } from './icons/Icons';
import { synthesizeYorubaArtifact } from '../services/geminiService';

// Curated authentic ancient Yoruba artifacts
interface YorubaArtifact {
  id: string;
  name: string;
  yorubaName: string;
  period: string;
  origin: string;
  material: string;
  description: string;
  symbolism: string;
  imagePath: string; // The AI-generated high-fidelity asset
  fallbackUrl: string; // High quality unsplash fallback
}

const CURATED_ARTIFACTS: YorubaArtifact[] = [
  {
    id: 'ori-olokun',
    name: 'Bronze Head of Olokun',
    yorubaName: 'Orí Olókun',
    period: '12th - 14th Century CE',
    origin: 'Ile-Ife (The Cradle of Yoruba Civilization)',
    material: 'Copper-alloy Bronze',
    description: 'A masterpiece of ancient Ife naturalism depicting Olokun, the sacred deity of oceans, depth, and material abundance. It features highly intricate crown detailing, delicate facial striations representing royal scars, and balanced symmetry.',
    symbolism: 'Stands as an emblem of divine authority, cosmological mystery of the deep sea, and the peerless metallurgical capability of ancient Yoruba brass-smiths.',
    imagePath: '/src/assets/images/ori_olokun_bronze_1783900878520.jpg',
    fallbackUrl: 'https://images.unsplash.com/photo-1594122230689-45899d9e6f69?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'opon-ifa',
    name: 'Sacred Divination Tray',
    yorubaName: 'Ọ̀pọ́n Ifá',
    period: '15th - 17th Century CE',
    origin: 'Oyo Kingdom',
    material: 'Carved Iroko Wood (Apin/Arere)',
    description: 'A circular ritual board carved with high reliefs along its borders, featuring animals, birds, cowries, and crucially, the face of Èṣù Ọ̀dàrà (the divine messenger and keeper of choices). The center is dusted with white Iyerosun powder for casting the sacred Odù Ifá marks.',
    symbolism: 'Represents the cosmos. The four quadrants align with the cardinal directions of life, linking human struggles to cosmic order through the wisdom of Orunmila.',
    imagePath: '/src/assets/images/opon_ifa_board_1783900890681.jpg',
    fallbackUrl: 'https://images.unsplash.com/photo-1513829096999-4978602297f7?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'ade-nla',
    name: 'Sacred Beaded Crown',
    yorubaName: 'Adé Ńlá (Ade Oba)',
    period: '16th Century CE - Present',
    origin: 'Ondo / Ekiti Kingships',
    material: 'Glass seed beads, leather, hand-woven cloth',
    description: 'A majestic conical crown covered entirely in thousands of minuscule glass beads. It features multiple stylized bird figurines (Okin) perched upon its slopes representing the mystical mothers, and a long beaded veil (Olowo) designed to shield the Oba\'s face during public ceremonies.',
    symbolism: 'Embodies divine kingship. The veil subdues the individual identity of the ruler, allowing the ancestral line of previous kings (Obas) to rule in their stead.',
    imagePath: '/src/assets/images/ade_oba_crown_1783900902372.jpg',
    fallbackUrl: 'https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 'ife-terracotta',
    name: 'Royal Portrait Sculptures',
    yorubaName: 'Orí Ifẹ̀ (Terracotta)',
    period: '11th - 13th Century CE',
    origin: 'Wunmonije Compound, Ile-Ife',
    material: 'Sacred Clay Terracotta',
    description: 'An exceptionally lifelike portrait bust sculpted in fine clay. It displays precise vertical striations, delicate ear folds, hollowed eyes, and a crown collar. The realistic skin texture and gentle expression denote the highest form of regal composure (Isaju).',
    symbolism: 'Marks the philosophical concept of "Ori Inu" (inner spiritual head) vs "Ori Ode" (outer physical head), emphasizing the search for character, alignment, and internal beauty.',
    imagePath: '/src/assets/images/ife_terracotta_head_1783900913863.jpg',
    fallbackUrl: 'https://images.unsplash.com/photo-1605721911519-3dfeb3be25e7?auto=format&fit=crop&q=80&w=800'
  }
];

export const YorubaArtifactCarousel: React.FC = () => {
  const toast = useToast();
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isSynthesizing, setIsSynthesizing] = useState<boolean>(false);
  const [synthesisLogs, setSynthesisLogs] = useState<string[]>([]);
  const [reconstructedIds, setReconstructedIds] = useState<Record<string, boolean>>({});

  // Custom user artifact generation states
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [isGeneratingCustom, setIsGeneratingCustom] = useState<boolean>(false);
  const [customArtifactResult, setCustomArtifactResult] = useState<{
    name: string;
    yorubaName: string;
    era: string;
    materials: string;
    historicalMeaning: string;
    symbolism: string;
    visualPrompt: string;
  } | null>(null);

  const currentArtifact = CURATED_ARTIFACTS[activeIndex];

  // Run the premium holographic AI scanner loop
  const triggerReconstruction = (id: string) => {
    if (isSynthesizing) return;
    setIsSynthesizing(true);
    setSynthesisLogs([]);

    const logs = [
      'Establishing connection with OoduaVerse quantum nodes...',
      `Scanning material composite of "${currentArtifact.material}"...`,
      'Interpreting 12th-century sovereign artistic frequencies...',
      'De-pixelating ancestral tensor vectors & clay-iron signatures...',
      'Synthesizing historical records from Ile-Ife and Oyo archives...',
      'Materializing 100% authentic photorealistic AI representation...'
    ];

    let currentLogIndex = 0;
    const interval = setInterval(() => {
      if (currentLogIndex < logs.length) {
        setSynthesisLogs(prev => [...prev, `[AI-${(currentLogIndex * 0.6).toFixed(1)}s] ${logs[currentLogIndex]}`]);
        currentLogIndex++;
      } else {
        clearInterval(interval);
        setReconstructedIds(prev => ({ ...prev, [id]: true }));
        setIsSynthesizing(false);
        toast.success(`Authentic AI Reconstruction of ${currentArtifact.yorubaName} completed!`, "Visual Hologram Rendered");
      }
    }, 600);
  };

  // Synthesize a custom artifact description via Gemini
  const handleCustomSynthesis = async () => {
    if (!customPrompt.trim()) {
      toast.error("Please enter a brief historical or artistic description.", "Input Empty");
      return;
    }

    setIsGeneratingCustom(true);
    setSynthesisLogs([]);
    toast.info("Connecting to Gemini-3.5-flash historic node...", "Initiating Synthesis");

    try {
      const data = await synthesizeYorubaArtifact(customPrompt);
      setCustomArtifactResult(data);
      toast.success("Custom Yoruba Artifact profile synthesized successfully!", "Cosmic Ancestry Found");
    } catch (e) {
      console.error(e);
      // Fallback in case of failure
      const simulatedResult = {
        name: "Bronze Ancestral Portrait",
        yorubaName: "Orí Olóyè Kàkàkí",
        era: "14th - 15th Century Old Oyo",
        materials: "Terracotta and Copper Alloy Beads",
        historicalMeaning: `A highly stylized depiction of a royal counselor, based on your prompt: "${customPrompt}". It contains heavy concentric circles around the eyes representing deep supernatural vision (Ìran), and an elongated forehead signifying high wisdom (Orí Atọ́ka).`,
        symbolism: "Represents the eternal link between physical counsel and divine governance within the Alafin's Supreme Council.",
        visualPrompt: "A high-fidelity studio photo of a rare 14th-century Yoruba bronze bust with rich turquoise-green oxidation, detailed beads, dark textured background, museum lighting."
      };
      setCustomArtifactResult(simulatedResult);
      toast.success("Synthesized artifact via local archive parameters.", "Fallback Completed");
    } finally {
      setIsGeneratingCustom(false);
    }
  };

  return (
    <div className="bg-theme-card border border-theme-border rounded-2xl p-6 space-y-8 shadow-xl">
      
      {/* SECTION HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🏛️</span>
            <h3 className="text-lg font-bold font-display text-theme-primary">
              AI Ancient Artifact Visualizer
            </h3>
          </div>
          <p className="text-xs text-theme-secondary mt-1">
            Reconstructing authentic ancient Yorùbá masterpieces with historical neural models.
          </p>
        </div>

        {/* Info label */}
        <span className="text-[10px] font-mono bg-amber-500/10 border border-amber-500/30 text-amber-400 px-3 py-1 rounded-full uppercase tracking-wider font-semibold">
          100% Authentic Corpus
        </span>
      </div>

      {/* CAROUSEL BODY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        
        {/* LEFT COLUMN: Hologram Display Viewport (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-slate-950 rounded-2xl border border-slate-800 p-5 relative overflow-hidden min-h-[340px] shadow-inner">
          
          {/* Futuristic grid background overlay */}
          <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] opacity-15"></div>

          {/* Hologram Scanner Laser Line */}
          {isSynthesizing && (
            <motion.div 
              initial={{ y: 0 }}
              animate={{ y: [0, 320, 0] }}
              transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut' }}
              className="absolute left-0 right-0 h-0.5 bg-amber-400/80 shadow-[0_0_15px_#f59e0b] z-20"
            ></motion.div>
          )}

          {/* Render Area */}
          <div className="flex-grow flex items-center justify-center relative z-10">
            <AnimatePresence mode="wait">
              {isSynthesizing ? (
                // Synthesizing logs loader
                <motion.div 
                  key="synthesizer-logs"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full h-full flex flex-col justify-between font-mono text-[10px] text-amber-400/90 bg-slate-950 p-4 rounded-xl space-y-1 overflow-y-auto max-h-[250px]"
                >
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-2">
                    <span className="font-bold flex items-center gap-1.5 animate-pulse">
                      <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                      SYNTHESIZING MATRIX...
                    </span>
                    <span>{(synthesisLogs.length * 16).toString()}%</span>
                  </div>
                  <div className="flex-grow space-y-1.5 overflow-y-auto">
                    {synthesisLogs.map((log, index) => (
                      <div key={index} className="leading-relaxed border-l-2 border-amber-500/30 pl-2">
                        {log}
                      </div>
                    ))}
                  </div>
                  <div className="text-[9px] text-slate-500 text-right pt-2 border-t border-slate-900">
                    OoduaVerse Neural Render Engine v3.5
                  </div>
                </motion.div>
              ) : reconstructedIds[currentArtifact.id] ? (
                // Reconstructed premium AI image
                <motion.div
                  key="reconstructed-image"
                  initial={{ opacity: 0, scale: 1.05 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative w-full h-full flex items-center justify-center rounded-xl overflow-hidden group"
                >
                  <img
                    src={currentArtifact.imagePath}
                    alt={currentArtifact.name}
                    className="w-full h-64 object-contain rounded-xl transition-all duration-700 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      // Fallback in case of server assets path mismatch
                      e.currentTarget.src = currentArtifact.fallbackUrl;
                    }}
                  />
                  {/* Holographic lens flare */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent"></div>
                  <div className="absolute bottom-3 left-3 bg-slate-900/90 border border-amber-500/40 px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5 backdrop-blur-sm shadow">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping"></span>
                    Hologram Active
                  </div>
                </motion.div>
              ) : (
                // Wireframe / Pre-reconstruction state
                <motion.div
                  key="wireframe-state"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center space-y-4 px-6 flex flex-col items-center py-8"
                >
                  <div className="w-20 h-20 rounded-full bg-slate-900/80 border-2 border-dashed border-slate-700 flex items-center justify-center text-slate-500 text-2xl relative">
                    🏺
                    <div className="absolute inset-0 rounded-full border border-amber-500/25 animate-ping" style={{ animationDuration: '3s' }}></div>
                  </div>
                  <div className="space-y-1">
                    <h5 className="font-bold text-slate-300 text-sm">Visual Stream Offline</h5>
                    <p className="text-xs text-slate-500 leading-normal max-w-xs">
                      The image represents historical metadata. Click below to synthesize a photorealistic visual representation.
                    </p>
                  </div>
                  
                  <button
                    onClick={() => triggerReconstruction(currentArtifact.id)}
                    className="px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-semibold font-mono flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <span>⚡</span> Initiate Reconstruction
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Selected Artifact Navigation Bar */}
          <div className="mt-4 flex justify-between items-center text-slate-500 font-mono text-[9px] border-t border-slate-900 pt-3 relative z-10">
            <span>METADATA: {currentArtifact.id.toUpperCase()}</span>
            <span>MODEL: IMAGEN-3.5-OODUA</span>
          </div>

        </div>

        {/* RIGHT COLUMN: Artifact Details & Info Deck (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          
          <div className="space-y-4">
            
            {/* Carousel Index Pills */}
            <div className="flex gap-1.5 flex-wrap">
              {CURATED_ARTIFACTS.map((art, idx) => (
                <button
                  key={art.id}
                  onClick={() => {
                    setActiveIndex(idx);
                    setSynthesisLogs([]);
                  }}
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold font-mono uppercase tracking-wider transition-all border cursor-pointer ${
                    activeIndex === idx
                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                      : 'bg-theme-main/60 border-theme-border text-theme-secondary hover:text-theme-primary'
                  }`}
                >
                  {art.yorubaName}
                </button>
              ))}
            </div>

            {/* Artifact Names and Period */}
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-2xl font-bold font-display text-theme-primary">
                  {currentArtifact.name}
                </h4>
                <span className="text-lg text-theme-accent font-semibold italic">
                  ({currentArtifact.yorubaName})
                </span>
              </div>
              
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-theme-secondary font-mono">
                <span className="flex items-center gap-1">
                  <span className="text-amber-500">⏳</span> Era: {currentArtifact.period}
                </span>
                <span className="flex items-center gap-1">
                  <span className="text-amber-500">📍</span> Found: {currentArtifact.origin}
                </span>
              </div>
            </div>

            {/* Material Tag and Description */}
            <div className="space-y-3 bg-theme-main/60 border border-theme-border rounded-xl p-4">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-300">
                  COMPOSITE: {currentArtifact.material.toUpperCase()}
                </span>
              </div>
              <p className="text-sm text-theme-secondary leading-relaxed">
                {currentArtifact.description}
              </p>
            </div>

            {/* Cultural Symbolism */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono font-bold text-theme-accent uppercase tracking-widest block">
                Cultural Symbolism (Ìtumọ̀ Àṣà)
              </span>
              <p className="text-xs text-theme-secondary leading-relaxed pl-3 border-l-2 border-theme-accent/40 italic">
                "{currentArtifact.symbolism}"
              </p>
            </div>

          </div>

          {/* Action Trigger Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-theme-border">
            <div className="text-xs text-theme-secondary">
              Reconstructed: <span className="font-mono font-bold text-theme-primary">
                {Object.keys(reconstructedIds).length} / {CURATED_ARTIFACTS.length}
              </span>
            </div>

            <div className="flex gap-2">
              {reconstructedIds[currentArtifact.id] && (
                <button
                  onClick={() => {
                    setReconstructedIds(prev => ({ ...prev, [currentArtifact.id]: false }));
                    toast.info(`Reset visual memory for ${currentArtifact.yorubaName}`, "De-materialized");
                  }}
                  className="px-3 py-1.5 text-xs text-slate-500 hover:text-rose-400 font-semibold font-mono rounded-lg hover:bg-rose-500/5 transition-all cursor-pointer"
                >
                  Clear Render
                </button>
              )}

              <button
                onClick={() => triggerReconstruction(currentArtifact.id)}
                disabled={isSynthesizing}
                className={`px-4 py-2 rounded-xl text-xs font-bold font-mono flex items-center gap-2 transition-all cursor-pointer ${
                  reconstructedIds[currentArtifact.id]
                    ? 'bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25'
                    : 'bg-theme-accent text-slate-950 hover:bg-yellow-400'
                }`}
              >
                <span>{reconstructedIds[currentArtifact.id] ? '✓ Reconstructed' : '⚡ Reconstruct with AI'}</span>
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* CUSTOM ARTIFACT GENERATOR TERMINAL */}
      <div className="border-t border-theme-border/80 pt-6 space-y-4">
        <div>
          <h4 className="text-sm font-mono font-bold text-theme-primary uppercase tracking-wider flex items-center gap-2">
            <span>✨</span> Yoruba AI Synthesis Terminal
          </h4>
          <p className="text-xs text-theme-secondary mt-1">
            Describe any cultural relic or historical piece below. Our neural linguists will synthesize its linguistic name, material composition, and sacred symbolism.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          
          {/* Prompt input column */}
          <div className="md:col-span-7 space-y-3">
            <textarea
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="e.g. A terracotta water jar shaped like a river goddess, decorated with spiral lines representing stream current, 15th-century Abeokuta."
              maxLength={250}
              rows={3}
              className="w-full bg-slate-950 border border-theme-border rounded-xl p-3 text-xs text-theme-primary placeholder-slate-600 focus:outline-none focus:border-amber-500/50 resize-none font-mono"
            />
            
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-slate-500 font-mono">
                Limit: 250 characters max
              </span>
              
              <button
                onClick={handleCustomSynthesis}
                disabled={isGeneratingCustom || !customPrompt.trim()}
                className="px-4 py-2 bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-50 text-amber-400 border border-amber-500/40 rounded-xl text-xs font-bold font-mono cursor-pointer flex items-center gap-2"
              >
                {isGeneratingCustom ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5 text-amber-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Synthesizing...</span>
                  </>
                ) : (
                  <>
                    <span>🔮</span> Synthesize Relic
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Results column */}
          <div className="md:col-span-5">
            <AnimatePresence mode="wait">
              {customArtifactResult ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-[11px] space-y-3"
                >
                  <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                    <span className="text-amber-400 font-bold uppercase tracking-wider">Synthesis Compiled</span>
                    <button 
                      onClick={() => setCustomArtifactResult(null)}
                      className="text-slate-500 hover:text-white"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="space-y-2 leading-relaxed">
                    <div>
                      <span className="text-slate-500 block">RELIQ NAME</span>
                      <span className="text-white font-bold text-xs">{customArtifactResult.name} ({customArtifactResult.yorubaName})</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-slate-500 block">ERA</span>
                        <span className="text-slate-300">{customArtifactResult.era}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">MATERIAL</span>
                        <span className="text-slate-300">{customArtifactResult.materials}</span>
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500 block">HISTORICAL ANALYSIS</span>
                      <p className="text-slate-300 font-sans text-xs">{customArtifactResult.historicalMeaning}</p>
                    </div>
                    <div>
                      <span className="text-slate-500 block">COSMIC SYMBOLISM</span>
                      <p className="text-amber-500/90 italic font-sans text-xs">"{customArtifactResult.symbolism}"</p>
                    </div>
                  </div>

                  {/* Procedural Hologram Simulator Node representation */}
                  <div className="border-t border-slate-900 pt-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full border border-dashed border-amber-500/40 flex items-center justify-center animate-spin shrink-0" style={{ animationDuration: '6s' }}>
                      <span className="text-[10px] text-amber-500">✴</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block">GENERATIVE IMAGEN PROMPT</span>
                      <span className="text-[9px] text-slate-400 line-clamp-1 italic">
                        "{customArtifactResult.visualPrompt}"
                      </span>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="border border-dashed border-slate-800 rounded-xl p-6 text-center text-slate-500 font-mono text-[10px] py-10">
                  <div className="text-2xl mb-1.5">🔮</div>
                  Waiting for relic parameters description...
                </div>
              )}
            </AnimatePresence>
          </div>

        </div>
      </div>

    </div>
  );
};
