import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { motion, AnimatePresence } from 'motion/react';
import { generateMilestoneDeepDive } from '../services/geminiService';
import { useToast } from './Toast';

// Define the milestone interface
export interface Milestone {
  id: string;
  year: string;
  title: string;
  yorubaTitle: string;
  era: 'Ancient' | 'Imperial' | 'Diaspora' | 'Modern' | 'OoduaVerse';
  description: string;
  culturalImpact: string;
  significance: string;
  coords: { xPercent: number; yPercent: number }; // Percentage coords for responsive D3 positioning
}

// Complete rich Yoruba and OoduaVerse dataset
const MILESTONES: Milestone[] = [
  {
    id: 'dawn-ife',
    year: 'c. 800 - 1000 CE',
    title: 'The Dawn of Ife & Bronze Casting',
    yorubaTitle: 'Ìpilẹ̀ṣẹ̀ Ìfẹ̀ Kọ̀lọ̀ọ̀bà',
    era: 'Ancient',
    description: 'The founding of Ile-Ife by Oduduwa and the emergence of highly sophisticated brass, bronze, and terracotta casting. Naturalistic, exquisitely detailed sculptures of royal and spiritual figures demonstrate unparalleled artistic and technological mastery, positioning Ile-Ife as the spiritual cradle and cultural nexus of Yorùbá civilization.',
    culturalImpact: 'Established the sacred kingship (Obaship) system, the cosmic primacy of Ile-Ife, and a world-renowned bronze-casting legacy.',
    significance: 'Spiritual & Artistic Foundation',
    coords: { xPercent: 10, yPercent: 40 }
  },
  {
    id: 'oyo-empire',
    year: 'c. 1300 - 1400 CE',
    title: 'Rise & Expansion of the Oyo Empire',
    yorubaTitle: 'Ìgbéga Ìjọba Ọ̀yọ́',
    era: 'Imperial',
    description: 'The rise of Oyo under Alaafin Oranyan and subsequent sovereign rulers. Utilizing advanced cavalry networks, tactical diplomacy, and vast trade corridors, Oyo grew into a preeminent West African empire. A sophisticated, early checks-and-balances constitution governed the empire through the Alaafin (King) and the Oyo Mesi (nobles’ council).',
    culturalImpact: 'Fostered deep regional trade guilds, robust pan-Yoruba diplomatic links, and deified Alaafin Sango as the enduring Orisha of thunder and justice.',
    significance: 'Constitutional Governance & Military Might',
    coords: { xPercent: 25, yPercent: 65 }
  },
  {
    id: 'spiritual-diaspora',
    year: 'c. 1700 - 1800 CE',
    title: 'Atlantic Diaspora & Spiritual Syncretism',
    yorubaTitle: 'Ìpínkiri Ẹ̀mí àti Àṣà',
    era: 'Diaspora',
    description: 'Despite the devastating Transatlantic Slave Trade, captured Yoruba practitioners preserved their language, cosmology, and ancestral values in the Americas. This persistent spirit gave rise to vibrant syncretic systems across the Atlantic, including Santería (Lucumí) in Cuba, Candomblé in Brazil, and Shango in Trinidad.',
    culturalImpact: 'Transformed Yoruba into a globalized, resilient spiritual identity, securing the survival of Bata drumming rhythms, tonal chants, and Orisha veneration abroad.',
    significance: 'Global Transatlantic Cultural Resilience',
    coords: { xPercent: 42, yPercent: 35 }
  },
  {
    id: 'kiriji-war',
    year: '1886 CE',
    title: 'Treaty of Kiriji-Mesin',
    yorubaTitle: 'Ìmùlẹ̀ Àlàáfíà Kírìjì',
    era: 'Modern',
    description: 'The signing of the historic peace treaty ending the Kiriji War (1877–1886), recognized as the longest internecine civil war fought with firearms. Negotiated by Yoruba kings, spiritual authorities, and diplomats, the treaty affirmed the sovereign borders of individual Yoruba kingdoms while establishing a system of mutual cooperation.',
    culturalImpact: 'Introduced early systemic diplomatic dispute resolution frameworks, ending decades of civil strife and strengthening unified Yoruba cultural pride.',
    significance: 'Diplomatic Peacemaking & Sovereign Borders',
    coords: { xPercent: 60, yPercent: 70 }
  },
  {
    id: 'festac-77',
    year: '1977 CE',
    title: "FESTAC '77 Cultural Renaissance",
    yorubaTitle: "Àjọ̀dún Àṣà FESTAC '77",
    era: 'Modern',
    description: 'The Second World Black and African Festival of Arts and Culture hosted in Lagos. It acted as an monumental renaissance of global pan-Africanism. Yoruba art, poetry, and theater took center stage, exhibiting the depth of indigenous traditions to visual artists, musicians, and scholars worldwide.',
    culturalImpact: 'Re-ignited international academic and creative interest in Yoruba aesthetics, beadwork, and Wole Soyinka’s early literary masterpieces.',
    significance: 'Pan-African Revival & Global Showcasing',
    coords: { xPercent: 75, yPercent: 45 }
  },
  {
    id: 'ooduaverse-genesis',
    year: '2024 CE',
    title: 'Genesis of the OoduaVerse',
    yorubaTitle: 'Ìbẹ̀rẹ̀ Ayé OoduaVerse',
    era: 'OoduaVerse',
    description: 'The digital genesis of the OoduaVerse virtual sovereign platform. For the first time, indigenous Yoruba oral lore, Ifá systemics, and tonal orthography were mapped onto advanced neural networks (YorubaGPT), creating a self-governed interactive space to counter cultural attrition.',
    culturalImpact: 'Decentralized ancestral teaching, allowing global diaspora members to learn correct tonal speech, view sacred maps, and collect rare tokenized Yoruba artwork.',
    significance: 'Digital Sovereignty & Generative Safeguarding',
    coords: { xPercent: 88, yPercent: 60 }
  },
  {
    id: 'digital-passport',
    year: '2026 CE',
    title: 'Sovereign Citizen Network Launch',
    yorubaTitle: 'Kíkójọpọ̀ Ọmọ Alálẹ̀',
    era: 'OoduaVerse',
    description: 'The launch of the interactive Yoruba Digital Identity Passport system. Over the secure decentralized sandbox ledger, individuals are bound to an ancestral motif, given custody of their educational metrics, and supplied with a starting O-Coin dividend, connecting global practitioners in an autonomous digital nation.',
    culturalImpact: 'Anchored ancestral traditions directly onto digital-native institutions, providing independent global networks for Yoruba educational pathways and trade.',
    significance: 'Autonomous Virtual Nationhood',
    coords: { xPercent: 96, yPercent: 40 }
  }
];

// Helper for Era color schemes
const getEraTheme = (era: Milestone['era']) => {
  switch (era) {
    case 'Ancient':
      return {
        bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
        fill: '#10b981',
        glow: 'shadow-emerald-500/20',
        text: 'text-emerald-300'
      };
    case 'Imperial':
      return {
        bg: 'bg-rose-500/10 border-rose-500/30 text-rose-400',
        fill: '#f43f5e',
        glow: 'shadow-rose-500/20',
        text: 'text-rose-300'
      };
    case 'Diaspora':
      return {
        bg: 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400',
        fill: '#6366f1',
        glow: 'shadow-indigo-500/20',
        text: 'text-indigo-300'
      };
    case 'Modern':
      return {
        bg: 'bg-purple-500/10 border-purple-500/30 text-purple-400',
        fill: '#a855f7',
        glow: 'shadow-purple-500/20',
        text: 'text-purple-300'
      };
    case 'OoduaVerse':
      return {
        bg: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
        fill: '#f59e0b',
        glow: 'shadow-amber-500/20',
        text: 'text-amber-300'
      };
  }
};

export const HistoricalTimeline: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const toast = useToast();

  const [selectedId, setSelectedId] = useState<string>('dawn-ife');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 220 });

  // Deep-dive oracle state
  const [oracleAnswer, setOracleAnswer] = useState<string>('');
  const [isOracleLoading, setIsOracleLoading] = useState<boolean>(false);

  const selectedMilestone = MILESTONES.find(m => m.id === selectedId) || MILESTONES[0];

  // Track parent width/height dynamically
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width } = entry.contentRect;
        setDimensions({
          width: Math.max(width, 320), // minimum width
          height: 220
        });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Clear previous AI oracle answer when switching milestones
  useEffect(() => {
    setOracleAnswer('');
  }, [selectedId]);

  // Handle calling the YorubaGPT oracle
  const handleQueryOracle = async () => {
    setIsOracleLoading(true);
    toast.info("Connecting to OoduaVerse historical record node...", "Oracle Consulted");
    try {
      const responseText = await generateMilestoneDeepDive(
        selectedMilestone.title,
        selectedMilestone.era,
        selectedMilestone.description
      );
      setOracleAnswer(responseText);
      toast.success("Oracle response retrieved.", "Ancestral Node Online");
    } catch (err: any) {
      console.warn(err);
      toast.error("Deciphering timeline query aborted or timed out.", "Query Failed");
    } finally {
      setIsOracleLoading(false);
    }
  };

  // Render D3 SVG interactive nodes and paths
  useEffect(() => {
    if (!svgRef.current || !dimensions.width) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // clear out previous renders

    const { width, height } = dimensions;

    // Create custom linear scale from 0 to 100 representing percentage coords
    const x = d3.scaleLinear()
      .domain([0, 100])
      .range([40, width - 40]);

    const y = d3.scaleLinear()
      .domain([0, 100])
      .range([30, height - 50]);

    // Draw the woven thread background (Curved Monotone spline connecting milestones chronologically)
    const lineGenerator = d3.line<Milestone>()
      .x(d => x(d.coords.xPercent))
      .y(d => y(d.coords.yPercent))
      .curve(d3.curveMonotoneX);

    // Glow Filter definition for the D3 elements
    const defs = svg.append('defs');
    const filter = defs.append('filter')
      .attr('id', 'neon-glow')
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%');

    filter.append('feGaussianBlur')
      .attr('stdDeviation', '4')
      .attr('result', 'blur');

    filter.append('feMerge')
      .selectAll('feMergeNode')
      .data(['blur', 'SourceGraphic'])
      .enter()
      .append('feMergeNode')
      .attr('in', d => d);

    // Underlay subtle timeline river shadow
    svg.append('path')
      .datum(MILESTONES)
      .attr('d', lineGenerator)
      .attr('fill', 'none')
      .attr('stroke', 'rgba(245, 158, 11, 0.05)')
      .attr('stroke-width', 12);

    // Main thread timeline line
    svg.append('path')
      .datum(MILESTONES)
      .attr('d', lineGenerator)
      .attr('fill', 'none')
      .attr('stroke', '#f59e0b')
      .attr('stroke-width', 2.5)
      .attr('stroke-dasharray', '5, 5')
      .attr('opacity', 0.8)
      .attr('class', 'timeline-path-dashed');

    // Outer solid connecting wire
    svg.append('path')
      .datum(MILESTONES)
      .attr('d', lineGenerator)
      .attr('fill', 'none')
      .attr('stroke', 'rgba(217, 119, 6, 0.4)')
      .attr('stroke-width', 1);

    // Create interactive groups for each node
    const nodeGroups = svg.selectAll('.milestone-node')
      .data(MILESTONES)
      .enter()
      .append('g')
      .attr('class', 'milestone-node cursor-pointer')
      .attr('transform', d => `translate(${x(d.coords.xPercent)}, ${y(d.coords.yPercent)})`)
      .on('click', (event, d) => {
        setSelectedId(d.id);
      })
      .on('mouseover', (event, d) => {
        setHoveredId(d.id);
      })
      .on('mouseout', () => {
        setHoveredId(null);
      });

    // Outer rotating concentric ring for SELECTED node
    nodeGroups.filter(d => d.id === selectedId)
      .append('circle')
      .attr('r', 18)
      .attr('fill', 'none')
      .attr('stroke', '#f59e0b')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '3, 3')
      .attr('opacity', 0.9)
      .append('animateTransform')
      .attr('attributeName', 'transform')
      .attr('type', 'rotate')
      .attr('from', '0')
      .attr('to', '360')
      .attr('dur', '10s')
      .attr('repeatCount', 'indefinite');

    // Outer pulsing ring for SELECTED / HOVERED nodes
    nodeGroups.append('circle')
      .attr('r', d => (d.id === selectedId || d.id === hoveredId) ? 13 : 9)
      .attr('fill', 'none')
      .attr('stroke', d => getEraTheme(d.era).fill)
      .attr('stroke-width', d => (d.id === selectedId) ? 3 : 1.5)
      .attr('opacity', d => (d.id === selectedId || d.id === hoveredId) ? 0.9 : 0.6)
      .style('filter', d => (d.id === selectedId || d.id === hoveredId) ? 'url(#neon-glow)' : 'none')
      .style('transition', 'all 0.3s ease');

    // Inner core solid circle
    nodeGroups.append('circle')
      .attr('r', d => (d.id === selectedId) ? 6 : 4.5)
      .attr('fill', d => d.id === selectedId ? '#ffffff' : getEraTheme(d.era).fill)
      .style('transition', 'all 0.3s ease');

    // Year text label above or below node based on coordinates to avoid visual overlap
    nodeGroups.append('text')
      .attr('y', d => d.coords.yPercent > 50 ? -18 : 22)
      .attr('text-anchor', 'middle')
      .attr('fill', d => d.id === selectedId ? '#ffffff' : '#9ca3af')
      .attr('font-size', '10px')
      .attr('font-family', 'var(--font-mono, "JetBrains Mono", monospace)')
      .attr('font-weight', d => d.id === selectedId ? 'bold' : 'normal')
      .text(d => d.year)
      .style('transition', 'all 0.3s ease');

    // Short truncated title text (only shown on larger screens or for selected node)
    nodeGroups.append('text')
      .attr('y', d => d.coords.yPercent > 50 ? -32 : 36)
      .attr('text-anchor', 'middle')
      .attr('fill', d => d.id === selectedId ? '#f59e0b' : '#6b7280')
      .attr('font-size', '9px')
      .attr('font-weight', d => d.id === selectedId ? 'bold' : 'normal')
      .text(d => d.id === selectedId || width > 640 ? d.title.split(' & ')[0].split(' - ')[0] : '')
      .style('transition', 'all 0.3s ease');

  }, [dimensions, selectedId, hoveredId]);

  const eraTheme = getEraTheme(selectedMilestone.era);

  return (
    <div className="space-y-6">
      {/* Intro header */}
      <div className="bg-theme-card/30 border border-theme-border/60 rounded-2xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[10px] font-mono font-bold tracking-widest text-theme-accent uppercase bg-theme-accent/10 px-2.5 py-1 rounded-full border border-theme-accent/20">
            Interactive D3 Chronicles
          </span>
          <h3 className="text-xl font-bold font-display text-theme-primary mt-2">The Woven Thread of Yoruba Time</h3>
          <p className="text-xs text-theme-secondary mt-1">
            Click nodes along the pulsing cosmic spline to navigate civilizational breakthroughs from c. 800 CE to the OoduaVerse era.
          </p>
        </div>

        <div className="flex gap-2">
          {['Ancient', 'Imperial', 'Diaspora', 'Modern', 'OoduaVerse'].map((eraName) => {
            const tempTheme = getEraTheme(eraName as Milestone['era']);
            return (
              <span 
                key={eraName}
                className="text-[9px] font-mono px-2 py-0.5 rounded border border-theme-border bg-theme-main/60 flex items-center gap-1 text-theme-secondary"
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tempTheme.fill }}></span>
                {eraName}
              </span>
            );
          })}
        </div>
      </div>

      {/* D3 VISUALIZATION CANVAS STAGE */}
      <div 
        ref={containerRef} 
        id="timeline-svg-container"
        className="relative bg-theme-card border border-theme-border rounded-2xl p-2 select-none overflow-hidden h-56 flex items-center justify-center shadow-inner"
      >
        {/* Intricate traditional Yoruba pattern watermark */}
        <div className="absolute inset-0 opacity-[0.015] pointer-events-none bg-repeat bg-center" style={{ backgroundImage: 'url("/src/assets/images/adire_banner_pattern_1784470220430.jpg")' }}></div>
        
        {/* Background cosmic grid layout */}
        <div className="absolute inset-0 bg-radial-gradient from-theme-card via-theme-card to-theme-main/30 pointer-events-none"></div>

        <svg 
          ref={svgRef} 
          width={dimensions.width} 
          height={dimensions.height}
          className="relative z-10 block"
        />

        {/* Floating helper note */}
        <div className="absolute bottom-2 right-4 text-[9px] font-mono text-theme-secondary opacity-60">
          Scroll/drag container if truncated
        </div>
      </div>

      {/* DETAILED INFORMATION PANEL & BENTO DETAILS */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedId}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          transition={{ duration: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch"
        >
          {/* LFT COLUMN: Quick facts & Titles */}
          <div className="md:col-span-5 bg-theme-card border border-theme-border rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden">
            {/* Glowing background radial accent representing the era theme */}
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl pointer-events-none opacity-10 transition-all duration-500" style={{ backgroundColor: eraTheme.fill }}></div>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className={`text-[10px] font-mono font-bold tracking-widest px-2.5 py-1 rounded-full border uppercase ${eraTheme.bg}`}>
                  {selectedMilestone.era} Era
                </span>
                <span className="text-[11px] font-mono text-theme-secondary">
                  {selectedMilestone.year}
                </span>
              </div>

              <div className="space-y-1">
                <h1 className="text-xs font-mono font-bold tracking-wide uppercase text-theme-accent">
                  {selectedMilestone.yorubaTitle}
                </h1>
                <h2 className="text-2xl font-black font-display text-theme-primary leading-snug">
                  {selectedMilestone.title}
                </h2>
              </div>
            </div>

            <div className="pt-6 border-t border-theme-border/50 space-y-3 mt-6">
              <span className="text-[10px] font-mono text-theme-secondary uppercase tracking-widest block">
                Sovereign Significance
              </span>
              <p className="text-xs font-semibold text-theme-primary leading-relaxed">
                {selectedMilestone.significance}
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN: Full historical text, impact & YorubaGPT integrations */}
          <div className="md:col-span-7 bg-theme-card border border-theme-border rounded-2xl p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <h4 className="text-xs font-mono font-bold text-theme-secondary uppercase tracking-widest">
                Historical Context & Narrative
              </h4>
              <p className="text-sm text-theme-secondary leading-relaxed">
                {selectedMilestone.description}
              </p>

              {/* Blockquote style Yoruba cultural impact statement */}
              <div className="bg-theme-main/60 border-l-2 border-theme-accent p-4 rounded-r-xl space-y-1">
                <span className="text-[9px] font-mono text-theme-accent uppercase tracking-widest font-bold">
                  Cultural Systemic Impact
                </span>
                <p className="text-xs text-theme-secondary italic leading-relaxed">
                  "{selectedMilestone.culturalImpact}"
                </p>
              </div>
            </div>

            {/* AI DEEP DIVE INTERACTIVE BLOCK */}
            <div className="pt-5 border-t border-theme-border/60 space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="space-y-0.5">
                  <h5 className="text-xs font-bold text-theme-primary">Consult the DeltaOS YorubaGPT Oracle</h5>
                  <p className="text-[10px] text-theme-secondary">Generate deep, personalized cosmological & historical analysis of this era.</p>
                </div>

                <button
                  onClick={handleQueryOracle}
                  disabled={isOracleLoading}
                  className="px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-slate-950 font-mono font-bold text-xs uppercase tracking-wider rounded-lg shadow transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isOracleLoading ? (
                    <>
                      <svg className="animate-spin h-3.5 w-3.5 text-slate-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Transcribing...</span>
                    </>
                  ) : (
                    <>
                      <span>Consult Oracle</span>
                      <span>✦</span>
                    </>
                  )}
                </button>
              </div>

              {/* Streaming/Typing style oracle response box */}
              {isOracleLoading && (
                <div className="bg-theme-main/30 border border-theme-border rounded-xl p-4 flex flex-col items-center justify-center py-8 space-y-2 animate-pulse">
                  <div className="text-theme-accent text-lg">✦</div>
                  <p className="text-xs text-theme-secondary font-mono">Channeling cosmic memory from the Ifá systemics library...</p>
                </div>
              )}

              {oracleAnswer && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="bg-theme-main/50 border border-amber-500/20 rounded-xl p-4 relative"
                >
                  <div className="absolute top-3 right-3 text-[9px] font-mono font-bold bg-amber-500/10 border border-amber-500/30 text-amber-400 px-1.5 py-0.5 rounded">
                    YorubaGPT Verified
                  </div>
                  
                  <div className="flex gap-2.5 items-start">
                    <div className="w-6 h-6 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold shrink-0 mt-0.5 text-xs">
                      O
                    </div>
                    <div className="space-y-2 text-xs leading-relaxed text-theme-secondary">
                      <p className="font-mono text-[10px] text-amber-400 font-bold uppercase">DeltaOS Chronicle Transmission:</p>
                      <p className="text-theme-primary">{oracleAnswer}</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
