import React, { useState, useEffect, useRef } from 'react';
import { generateArtifactAnalysis } from '../services/geminiService';
import { useToast } from './Toast';
import { LoadingSpinner, BrainIcon } from './icons/Icons';
import { VoiceSearchButton } from './VoiceSearchButton';

export interface ArchiveItem {
  id: string;
  title: string;
  yorubaTitle: string;
  category: 'artifact' | 'document';
  era: string;
  origin: string;
  material: string;
  currentLocation: string;
  imageUrl: string;
  summary: string;
  historicalValue: string;
  custodyNote: string;
}

export const ARCHIVE_DATABASE: ArchiveItem[] = [
  {
    id: 'archive-ori-olokun',
    title: 'Bronze Head of Ife',
    yorubaTitle: 'Orí Olókun',
    category: 'artifact',
    era: '12th - 14th Century CE',
    origin: 'Wunmonije Compound, Ile-Ife',
    material: 'Copper alloy (Bronze / Brass)',
    currentLocation: 'British Museum & National Museum of Ife',
    imageUrl: '/src/assets/images/ori_olokun_bronze_1783900878520.jpg',
    summary: 'A globally celebrated, highly naturalistic masterpiece of classic African metal casting depicting a sacred sovereign (Oni) of Ile-Ife. Its pristine proportions shattered 19th-century colonial preconceptions about African fine art.',
    historicalValue: 'Stands as an absolute proof of advanced, sovereign sub-Saharan metallurgical science, aesthetic sophistication, and political complexity.',
    custodyNote: 'Discovered in 1938. Part of a cache of eighteen bronze heads. Calls for physical repatriation to Ile-Ife continue globally.'
  },
  {
    id: 'archive-beaded-crown',
    title: 'Sacred Beaded Crown',
    yorubaTitle: 'Adé Ńlá (Ade Oba)',
    category: 'artifact',
    era: 'Late 19th Century',
    origin: 'Oyo Kingdom / Ekiti Region',
    material: 'Glass seed beads, leather, starched cloth',
    currentLocation: 'Virtual Repatriation Vault (OoduaVerse)',
    imageUrl: '/src/assets/images/ade_oba_crown_1783900902372.jpg',
    summary: 'A sacred high crown adorned with intricate multicolored beadwork, featuring stylized bird figurines (Okin) on the peak, and a dense beaded veil (Olowo) designed to shield the king’s personal face from ordinary eyes.',
    historicalValue: 'Embodies the presence of divine kingship (Oba), acting as a physical receptor for the sovereign authority (Aṣẹ) of ancestral spirits.',
    custodyNote: 'Maintained in sacred royal vaults; replicated and registered as a sovereign cultural asset inside the OoduaVerse.'
  },
  {
    id: 'archive-bata-drum',
    title: 'Consecrated Sango Bata Drum Set',
    yorubaTitle: 'Ìlù Batá Sàngó',
    category: 'artifact',
    era: '18th Century',
    origin: 'Old Oyo Empire',
    material: 'Hardwood shell, treated goatskin, brass studs, leather straps',
    currentLocation: 'Oyo Palace Ancestral Archives',
    imageUrl: '/src/assets/images/bata_drum_sango_1784469931357.jpg',
    summary: 'A sacred three-drum ensemble (Iya-ilu, Itotele, Okonkolo) dedicated to Sango, the deity of lightning and justice. Each drum is asymmetrical with double heads, played using hand and leather strap techniques.',
    historicalValue: 'Forms a sophisticated, non-verbal tone language transmitter capable of reciting complex praise poetry (Oríkì) and sovereign legal decrees.',
    custodyNote: 'Under continuous custodianship of palace drummers (Ayan) in Oyo State, protected from profane commercial display.'
  },
  {
    id: 'archive-ivory-mask',
    title: 'Ivory Pendant Mask of Queen Idia',
    yorubaTitle: 'Iboji Iyoba Idia',
    category: 'artifact',
    era: '16th Century',
    origin: 'Benin-Yoruba Frontier',
    material: 'Polished elephant ivory, iron inlays',
    currentLocation: 'Metropolitan Museum of Art, New York',
    imageUrl: '/src/assets/images/queen_idia_ivory_1784469945912.jpg',
    summary: 'A pristine, stylized portrait pendant mask carved of premium ivory, depicting the famous warrior Queen Mother Idia, adorned with a tiara representing Portuguese traders and mudfish (symbols of wealth and divinity).',
    historicalValue: 'Symbolizes matriarchal leadership, deep military diplomacy, and political authority. Commemorated globally as an icon of African renaissance.',
    custodyNote: 'Looted during the British Benin Punitive Expedition of 1897. Currently undergoing high-priority international return negotiations.'
  },
  {
    id: 'archive-treaty-kiriji',
    title: 'Treaty of Peace (Yoruba Civil Wars)',
    yorubaTitle: 'Ìwé Àdéhùn Àlàáfíà (Kiriji)',
    category: 'document',
    era: 'September 23, 1886',
    origin: 'Kiriji War Camp (Imesi-Ile)',
    material: 'Aged parchment paper, black ink',
    currentLocation: 'National Archives of Nigeria, Ibadan',
    imageUrl: '/src/assets/images/kiriji_treaty_1784469962284.jpg',
    summary: 'The historic peace accord signed by the warring Yoruba confederates (Ijesha, Ekiti Parapo, Oyo, Ibadan) brokered to end the Kiriji War—the longest civil conflict among Yoruba states.',
    historicalValue: 'Documentary evidence of sophisticated diplomacy, native constitutional mediation, and territorial boundaries of Yoruba sub-national entities.',
    custodyNote: 'Preserved under climate-controlled conditions in the Ibadan archives, scanned and indexed for global research.'
  },
  {
    id: 'archive-grammar-ms',
    title: 'Grammar and Vocabulary of the Yoruba Language',
    yorubaTitle: 'Àkọsílẹ̀ Èdè Yorùbá fún Gbogbo Ènìyàn',
    category: 'document',
    era: '1843 - 1852',
    origin: 'Freetown / Abeokuta',
    material: 'Rag paper, iron gall ink',
    currentLocation: 'Church Mission Society (CMS) Library, London',
    imageUrl: '/src/assets/images/yoruba_grammar_ms_1784470013190.jpg',
    summary: 'Handwritten manuscripts and early printed codices by Bishop Samuel Ajayi Crowther, formulating the first standardized written orthography, tone marking systems, and translations of the Yoruba language.',
    historicalValue: 'The foundation of modern written Yoruba literacy, elevating oral literature, proverbs, and philosophical texts into global print media.',
    custodyNote: 'Scanned digital duplicates shared under open-access treaties between European and Nigerian academic networks.'
  },
  {
    id: 'archive-candomble-ledger',
    title: 'Casa Branca Sisterhood Ledger',
    yorubaTitle: 'Ìwé Ẹgbẹ́ Ìyá Nassô',
    category: 'document',
    era: '1830s - 1850s',
    origin: 'Salvador da Bahia, Brazil',
    material: 'Leather-bound ledger book, aging paper',
    currentLocation: 'Casa Branca do Engenho Velho, Bahia',
    imageUrl: '/src/assets/images/candomble_ledger_1784469997756.jpg',
    summary: 'A rare administrative and liturgical notebook compiled in a blend of archaic Yoruba (Lucumí) and Portuguese, tracking freedmen savings, traditional herbal formulations, and initiation lineages.',
    historicalValue: 'The primary documentation of how enslaved Yoruba populations reconstructed sovereign religious, financial, and family support systems in South America.',
    custodyNote: 'Maintained by the current high priestesses (Mãe de Santo) of Casa Branca as an extremely sacred ancestral document.'
  },
  {
    id: 'archive-bible-translation',
    title: 'First Yoruba Complete Bible',
    yorubaTitle: 'Bíbélì Mímọ́ Àkọ́kọ́',
    category: 'document',
    era: '1884',
    origin: 'Ake, Abeokuta',
    material: 'Pressed cotton paper, leather spine binding',
    currentLocation: 'Centenary Hall Museum, Abeokuta',
    imageUrl: '/src/assets/images/yoruba_bible_1784469979831.jpg',
    summary: 'The historic first printed version of the complete Bible translated from Hebrew and Greek directly into Yoruba. This effort heavily utilized native poetic metaphors, deep vocabulary, and standardized vowel pronunciations.',
    historicalValue: 'A monument of linguistic engineering. Crowther’s translations preserved several archaic Yoruba words that had fallen out of common spoken usage.',
    custodyNote: 'Under community custodianship in Egbaland, accessed by pilgrims, researchers, and linguistic preservationists.'
  }
];

const DigitalArchive: React.FC = () => {
  const toast = useToast();
  const [filter, setFilter] = useState<'all' | 'artifact' | 'document'>('all');
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<ArchiveItem | null>(null);
  
  // Interactive Gemini Analysis State
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [userQuestion, setUserQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState<{ sender: 'user' | 'oracle'; text: string }[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [isArchiveLoading, setIsArchiveLoading] = useState(true);

  useEffect(() => {
    setIsArchiveLoading(true);
    const timer = setTimeout(() => {
      setIsArchiveLoading(false);
    }, 800);
    return () => clearTimeout(timer);
  }, [filter, search]);

  // Global search select listener
  useEffect(() => {
    const handleGlobalSelect = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        let matchedId = '';
        if (customEvent.detail.type === 'article') {
          // If user searched a living archive topic, we can map to a similar item
          if (customEvent.detail.id === 'article-art') matchedId = 'archive-ori-olokun';
          if (customEvent.detail.id === 'article-music') matchedId = 'archive-bata-drum';
          if (customEvent.detail.id === 'article-folklore') matchedId = 'archive-grammar-ms';
        } else if (customEvent.detail.type === 'landmark') {
          if (customEvent.detail.id === 'ile-ife') matchedId = 'archive-ori-olokun';
          if (customEvent.detail.id === 'osun-osogbo') matchedId = 'archive-beaded-crown';
        }

        if (matchedId) {
          const matched = ARCHIVE_DATABASE.find(item => item.id === matchedId);
          if (matched) {
            handleOpenInspect(matched);
          }
        }
      }
    };
    window.addEventListener('ooduaverse-search-select', handleGlobalSelect);
    return () => window.removeEventListener('ooduaverse-search-select', handleGlobalSelect);
  }, []);

  // Scroll to bottom of chat when history updates
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const handleOpenInspect = (item: ArchiveItem) => {
    setSelectedItem(item);
    setAiAnalysis('');
    setChatHistory([]);
    setUserQuestion('');
  };

  const handleCloseInspect = () => {
    setSelectedItem(null);
    setAiAnalysis('');
    setChatHistory([]);
    setUserQuestion('');
  };

  const triggerCosmicScan = async (item: ArchiveItem) => {
    setIsAiLoading(true);
    setAiAnalysis('');
    try {
      const analysis = await generateArtifactAnalysis(item.title, item.category);
      setAiAnalysis(analysis);
      toast.blessing('Aṣẹ! The digital oracle has decoded the artifact frequency.', 'Scan Complete');
    } catch (error) {
      toast.error('The ancestral connection timed out. Please try again.', 'Oracle Timeout');
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleAskOracle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userQuestion.trim() || !selectedItem || isAiLoading) return;

    const query = userQuestion;
    setUserQuestion('');
    
    // Add to history
    setChatHistory(prev => [...prev, { sender: 'user', text: query }]);
    setIsAiLoading(true);

    try {
      const response = await generateArtifactAnalysis(selectedItem.title, selectedItem.category, query);
      setChatHistory(prev => [...prev, { sender: 'oracle', text: response }]);
    } catch (error) {
      setChatHistory(prev => [...prev, { sender: 'oracle', text: 'Apologies, traveler. The divine frequency is noisy. Re-establishing connection...' }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Filter items
  const filteredItems = ARCHIVE_DATABASE.filter(item => {
    const matchesFilter = filter === 'all' || item.category === filter;
    const s = search.toLowerCase();
    const matchesSearch = item.title.toLowerCase().includes(s) ||
      item.yorubaTitle.toLowerCase().includes(s) ||
      item.material.toLowerCase().includes(s) ||
      item.origin.toLowerCase().includes(s) ||
      item.era.toLowerCase().includes(s) ||
      item.summary.toLowerCase().includes(s);
    return matchesFilter && matchesSearch;
  });

  return (
    <div id="digital-archive-panel" className="space-y-6">
      {/* Control center banner */}
      <div className="bg-theme-main/30 border border-theme-border/60 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all duration-300">
        <div>
          <h3 className="text-xl font-bold font-display text-theme-primary flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5 text-amber-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 13.5h3.86a2.25 2.25 0 012.008 1.24l.885 1.77a2.25 2.25 0 002.007 1.24h1.98a2.25 2.25 0 002.007-1.24l.885-1.77a2.25 2.25 0 012.007-1.24h3.86m-18 0h18a2.25 2.25 0 012.25 2.25v4.5A2.25 2.25 0 0118 22H6a2.25 2.25 0 01-2.25-2.25v-4.5m18-9a2.25 2.25 0 00-2.25-2.25h-3.86a2.25 2.25 0 00-2.007 1.24l-.885 1.77a2.25 2.25 0 01-2.007 1.24h-1.98a2.25 2.25 0 01-2.007-1.24l-.885-1.77A2.25 2.25 0 005.12 4.5H1.5V9" />
            </svg>
            Sovereign Digital Repository
          </h3>
          <p className="text-xs text-theme-secondary mt-0.5">
            Preserving and reclaiming sacred West African artifacts and colonial-era treaties through virtual custody.
          </p>
        </div>

        {/* Filter categories & search */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Text search */}
          <div className="relative flex-1 sm:flex-initial min-w-[220px]">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search repository..."
              className="w-full pl-8 pr-20 py-1.5 bg-theme-main border border-theme-border rounded-xl text-xs text-theme-primary focus:outline-none focus:border-amber-500 transition-all"
            />
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="absolute left-2.5 top-2 w-4 h-4 text-theme-secondary">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.637 10.637z" />
            </svg>
            <div className="absolute inset-y-0 right-0 pr-1.5 flex items-center">
              <VoiceSearchButton
                onResult={(text) => setSearch(text)}
                size="sm"
              />
            </div>
          </div>

          <div className="flex bg-theme-main border border-theme-border p-1 rounded-xl">
            {[
              { id: 'all', label: 'All Items' },
              { id: 'artifact', label: 'Artifacts' },
              { id: 'document', label: 'Documents' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as any)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  filter === tab.id
                    ? 'bg-theme-card text-amber-500 border border-theme-border/50 shadow-sm font-bold'
                    : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {isArchiveLoading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={`skeleton-archive-${idx}`}
              className="bg-theme-card border border-theme-border/50 rounded-2xl overflow-hidden flex flex-col justify-between animate-pulse h-[360px]"
            >
              {/* Image box skeleton */}
              <div className="relative h-44 bg-theme-main/60 w-full"></div>
              
              {/* Content skeleton */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="h-3 bg-theme-main/60 rounded w-1/4"></div>
                  <div className="h-4 bg-theme-main/60 rounded w-3/4"></div>
                  <div className="h-3 bg-theme-main/60 rounded w-1/2"></div>
                  <div className="space-y-1.5 pt-2">
                    <div className="h-2.5 bg-theme-main/40 rounded w-full"></div>
                    <div className="h-2.5 bg-theme-main/40 rounded w-5/6"></div>
                  </div>
                </div>
                
                {/* Footer skeleton */}
                <div className="pt-3 border-t border-theme-border/20 flex justify-between">
                  <div className="h-2.5 bg-theme-main/60 rounded w-1/3"></div>
                  <div className="h-2.5 bg-theme-main/60 rounded w-1/4"></div>
                </div>
              </div>
            </div>
          ))
        ) : filteredItems.map(item => (
          <div
            key={item.id}
            onClick={() => handleOpenInspect(item)}
            className="group bg-theme-card border border-theme-border hover:border-theme-accent/30 rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 flex flex-col justify-between cursor-pointer relative"
          >
            {/* Category tag label */}
            <span className={`absolute top-3 left-3 z-10 text-[9px] font-mono font-bold px-2 py-0.5 rounded-md border backdrop-blur-md shadow-md uppercase tracking-wider ${
              item.category === 'artifact' 
                ? 'bg-purple-950/80 text-purple-300 border-purple-500/30' 
                : 'bg-amber-950/80 text-amber-300 border-amber-500/30'
            }`}>
              {item.category}
            </span>

            {/* Scanned Image Wrapper */}
            <div className="relative h-44 overflow-hidden bg-slate-950">
              <img
                src={item.imageUrl}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80 group-hover:opacity-100"
                referrerPolicy="no-referrer"
              />
              {/* Scan holographic scanline overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-60"></div>
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(245,158,11,0.08),transparent_70%)]"></div>
            </div>

            {/* Description */}
            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-1.5">
                <div className="text-[10px] text-amber-500 font-mono tracking-wider font-bold">
                  {item.era}
                </div>
                <h4 className="text-base font-bold text-theme-primary group-hover:text-theme-accent transition-colors">
                  {item.title}
                </h4>
                <p className="text-xs font-semibold text-theme-secondary italic font-mono">
                  {item.yorubaTitle}
                </p>
                <p className="text-xs text-theme-secondary line-clamp-3 leading-relaxed pt-1">
                  {item.summary}
                </p>
              </div>

              {/* Action and metadata summary */}
              <div className="pt-3 border-t border-theme-border/30 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <span className="truncate max-w-[130px]">{item.origin}</span>
                <span className="text-amber-500 group-hover:underline flex items-center gap-1 font-semibold">
                  Inspect File
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-2.5 h-2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </span>
              </div>
            </div>
          </div>
        ))}

        {filteredItems.length === 0 && (
          <div className="col-span-full py-16 flex flex-col items-center justify-center text-center border border-dashed border-theme-border rounded-2xl bg-theme-card/10">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-slate-600 mb-2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-.778.099-1.533.284-2.253" />
            </svg>
            <h4 className="text-sm font-bold text-theme-primary">No files match your query</h4>
            <p className="text-xs text-theme-secondary max-w-xs mt-1">
              Adjust your filter or search query to explore the ancestral archive indices.
            </p>
          </div>
        )}
      </div>

      {/* --- FLOATING DEEP INSPECT MODAL --- */}
      {selectedItem && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-theme-sidebar border border-theme-border rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl relative">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-theme-border/50 flex items-center justify-between bg-theme-header relative">
              <div className="space-y-0.5">
                <span className="text-[9px] font-mono uppercase tracking-widest text-amber-500 font-bold">
                  DeltaOS Virtual Custody File • {selectedItem.category}
                </span>
                <h3 className="text-lg sm:text-xl font-bold font-display text-theme-primary">
                  {selectedItem.title}
                </h3>
              </div>
              <button
                onClick={handleCloseInspect}
                className="p-1.5 rounded-lg bg-theme-main border border-theme-border text-theme-secondary hover:text-theme-primary cursor-pointer transition-all"
                title="Close File"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Scrollable Modal Content */}
            <div className="flex-grow overflow-y-auto p-6 sm:p-8 space-y-8">
              
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                
                {/* Visual / Image display (md:span-5) */}
                <div className="md:col-span-5 space-y-4">
                  <div className="border border-theme-border rounded-xl overflow-hidden bg-slate-950 shadow-inner relative group">
                    <img
                      src={selectedItem.imageUrl}
                      alt={selectedItem.title}
                      className="w-full aspect-square object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                    <div className="absolute bottom-3 left-3 text-white font-mono text-[10px] tracking-widest uppercase bg-slate-950/60 backdrop-blur-md px-2 py-1 rounded">
                      High-Resolution Scan
                    </div>
                  </div>

                  {/* Scientific metadata table */}
                  <div className="bg-theme-main/40 border border-theme-border rounded-xl p-4 space-y-2.5 text-xs">
                    <div className="text-[10px] uppercase font-mono tracking-wider font-bold text-amber-500 border-b border-theme-border/40 pb-1.5">
                      Technical Profile
                    </div>
                    
                    <div className="flex justify-between py-0.5">
                      <span className="text-theme-secondary font-mono">Yoruba Nomenclature:</span>
                      <span className="text-theme-primary font-bold italic font-mono">{selectedItem.yorubaTitle}</span>
                    </div>
                    <div className="flex justify-between py-0.5">
                      <span className="text-theme-secondary font-mono">Historical Era:</span>
                      <span className="text-theme-primary font-semibold">{selectedItem.era}</span>
                    </div>
                    <div className="flex justify-between py-0.5">
                      <span className="text-theme-secondary font-mono">Point of Origin:</span>
                      <span className="text-theme-primary font-semibold text-right">{selectedItem.origin}</span>
                    </div>
                    <div className="flex justify-between py-0.5">
                      <span className="text-theme-secondary font-mono">Medium / Composition:</span>
                      <span className="text-theme-primary font-semibold">{selectedItem.material}</span>
                    </div>
                    <div className="flex justify-between py-0.5">
                      <span className="text-theme-secondary font-mono">Physical Depository:</span>
                      <span className="text-theme-primary font-semibold text-right max-w-[150px] truncate" title={selectedItem.currentLocation}>
                        {selectedItem.currentLocation}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Cultural narratives & interactive oracle (md:span-7) */}
                <div className="md:col-span-7 space-y-6">
                  {/* Detailed descriptions */}
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <h5 className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold">Historical Custody & Preservation</h5>
                      <p className="text-sm text-theme-primary leading-relaxed">
                        {selectedItem.summary}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <h5 className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold">Philosophical Value & Power</h5>
                      <p className="text-sm text-theme-secondary leading-relaxed">
                        {selectedItem.historicalValue}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <h5 className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold">Legal Custody & Sovereign Note</h5>
                      <p className="text-xs text-slate-500 italic bg-theme-main/20 p-2.5 rounded-lg border border-theme-border/30">
                        {selectedItem.custodyNote}
                      </p>
                    </div>
                  </div>

                  {/* Gemini interactive oracle integration box */}
                  <div className="border border-purple-500/20 bg-purple-500/[0.02] rounded-xl p-5 space-y-4 relative">
                    {/* Background indicator */}
                    <div className="absolute top-4 right-4 text-purple-500/20">
                      <BrainIcon />
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-theme-primary flex items-center gap-1.5 font-display">
                        <span>Gemini Ancestral Oracle Analysis</span>
                        <span className="px-1.5 py-0.5 bg-purple-500/10 text-purple-400 text-[8px] font-mono tracking-wider uppercase rounded">Live Integration</span>
                      </h4>
                      <p className="text-xs text-theme-secondary">
                        Invoke the DeltaOS intelligence core to conduct a dynamic virtual reading of this historic file’s metaphysical properties.
                      </p>
                    </div>

                    {/* Scan Trigger Button */}
                    {!aiAnalysis && chatHistory.length === 0 && (
                      <button
                        onClick={() => triggerCosmicScan(selectedItem)}
                        disabled={isAiLoading}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-amber-600 text-white rounded-xl text-xs font-bold hover:opacity-90 cursor-pointer disabled:opacity-50 transition-all shadow-md"
                      >
                        {isAiLoading ? (
                          <>
                            <LoadingSpinner />
                            <span>Aligning Spiritual Frequency...</span>
                          </>
                        ) : (
                          <>
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 21m0 0l-.813-5.096L3 15.09M9 21l3-11.25m-3 11.25H3m14.062-6.113L15 21m0 0l-.813-5.096L9 15.091M15 21l3-11.25M15 21h6M9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75zm-.375 0h.008v.015h-.008V9.75zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75zm-.375 0h.008v.015h-.008V9.75z" />
                            </svg>
                            <span>Trigger Oracle Cosmic Scan (AI Analysis)</span>
                          </>
                        )}
                      </button>
                    )}

                    {/* AI Output Stream */}
                    {(aiAnalysis || chatHistory.length > 0) && (
                      <div className="space-y-4">
                        {aiAnalysis && (
                          <div className="bg-slate-900 border border-purple-500/10 p-3.5 rounded-lg text-xs leading-relaxed text-theme-primary space-y-1 relative">
                            <span className="text-[9px] font-mono uppercase text-amber-500 font-bold block mb-1">DeltaOS Scan Result:</span>
                            <p className="whitespace-pre-wrap">{aiAnalysis}</p>
                          </div>
                        )}

                        {/* Interactive custom questions dialogue list */}
                        {chatHistory.length > 0 && (
                          <div className="max-h-48 overflow-y-auto space-y-3 pr-1 pt-1">
                            {chatHistory.map((chat, idx) => (
                              <div
                                key={idx}
                                className={`flex flex-col max-w-[85%] text-xs p-2.5 rounded-xl ${
                                  chat.sender === 'user'
                                    ? 'bg-amber-500/10 border border-amber-500/20 text-theme-primary ml-auto rounded-tr-none'
                                    : 'bg-slate-900 border border-purple-500/10 text-theme-primary mr-auto rounded-tl-none'
                                }`}
                              >
                                <span className="text-[8px] font-mono text-slate-500 uppercase font-bold mb-1">
                                  {chat.sender === 'user' ? 'Initiate Question' : 'DeltaOS Response'}
                                </span>
                                <p className="leading-relaxed whitespace-pre-wrap">{chat.text}</p>
                              </div>
                            ))}
                            <div ref={chatEndRef} />
                          </div>
                        )}

                        {/* Interactive question form */}
                        <form onSubmit={handleAskOracle} className="flex gap-2">
                          <input
                            type="text"
                            value={userQuestion}
                            onChange={(e) => setUserQuestion(e.target.value)}
                            disabled={isAiLoading}
                            placeholder={`Ask the Oracle about this ${selectedItem.category}...`}
                            className="flex-grow bg-slate-900 border border-theme-border/60 rounded-xl px-3 py-1.5 text-xs text-theme-primary placeholder-slate-500 focus:outline-none focus:border-purple-500"
                          />
                          <button
                            type="submit"
                            disabled={isAiLoading || !userQuestion.trim()}
                            className="px-3.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-slate-950 font-bold rounded-xl text-xs transition-all flex items-center justify-center cursor-pointer"
                          >
                            {isAiLoading ? <LoadingSpinner /> : 'Ask'}
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>

              </div>

            </div>

            {/* Modal Footer actions */}
            <div className="p-4 border-t border-theme-border/50 bg-theme-main/40 flex items-center justify-between text-xs text-theme-secondary">
              <span>Custody Ledger ID: <strong className="font-mono">{selectedItem.id}</strong></span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`Inspect the sacred ${selectedItem.title} (${selectedItem.yorubaTitle}) in the OoduaVerse Repository!`);
                  toast.success('Repatriation archive file link copied!', 'Index Copied');
                }}
                className="text-xs text-amber-500 hover:underline flex items-center gap-1 cursor-pointer font-semibold"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186l5.574-2.888m0 5.776l-5.574-2.888m0 0a2.25 2.25 0 102.186 0m2.186 2.186a2.25 2.25 0 102.186 0m-2.186-2.186a2.25 2.25 0 102.186 0" />
                </svg>
                Share Record
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default DigitalArchive;
