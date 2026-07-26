import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useToast } from './Toast';
import { CityStateOjaOba, CityStateLandmark } from '../types';
import { YORUBA_CITY_STATE_MARKETS, saveCuratedCityState } from '../services/ojaObaService';

interface CityStateCuratorWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCityStateSaved?: (updatedCityState: CityStateOjaOba) => void;
  initialCityStateId?: string;
}

const PRESET_BANNERS = [
  { label: 'Talking Drums & Royal Percussion', url: '/src/assets/images/talking_drum_gangan_1784470098156.jpg' },
  { label: 'Ori Olokun Bronze Masterpiece', url: '/src/assets/images/ori_olokun_bronze_1783900878520.jpg' },
  { label: 'Adire Eleko Indigo Handcraft', url: '/src/assets/images/adire_eleko_fabric_1784470086700.jpg' },
  { label: 'Opon Ifa Sacred Carved Wood', url: '/src/assets/images/opon_ifa_board_1783900890681.jpg' },
  { label: 'Osun Osogbo Sacred Grove', url: '/src/assets/images/osun_osogbo_grove_1784470035871.jpg' }
];

const PRESET_COLORS = [
  { name: 'Imperial Gold & Terracotta', hex: '#f59e0b', class: 'bg-amber-500' },
  { name: 'Osun Indigo Blue', hex: '#3b82f6', class: 'bg-blue-500' },
  { name: 'Ogun Bronze & Steel', hex: '#64748b', class: 'bg-slate-500' },
  { name: 'Royal Emerald & Palm', hex: '#10b981', class: 'bg-emerald-500' },
  { name: 'Sango Crimson Flame', hex: '#ef4444', class: 'bg-red-500' },
  { name: 'Sovereign Purple & Coral', hex: '#8b5cf6', class: 'bg-purple-500' }
];

const DEFAULT_LANDMARK_TEMPLATES: CityStateLandmark[] = [
  {
    id: 'lm-1',
    name: 'Ọjà-Ọba Royal Palace Gate & Shrine',
    yorubaName: 'Ẹ̀bádè Àfin àti Ọjà-Ọba',
    category: 'Palace',
    description: 'Sovereign seat of royal administration, ancestral shrines, and merchant guild assembly.'
  },
  {
    id: 'lm-2',
    name: 'Ancestral Sacred Grove & Springs',
    yorubaName: 'Igbó Awo àti Odò Òrìṣà',
    category: 'Sacred Grove',
    description: 'Protected ancestral woodland for spiritual libations and festival processions.'
  },
  {
    id: 'lm-3',
    name: 'Artisan Textile & Bronze Guild Pavilion',
    yorubaName: 'Ìbùdó Àwọn Oníṣọ̀ọ̀nà',
    category: 'Craft Village',
    description: 'Central courtyard dedicated to master dyer vats, brass foundries, and loom weaving.'
  }
];

export const CityStateCuratorWizardModal: React.FC<CityStateCuratorWizardModalProps> = ({
  isOpen,
  onClose,
  onCityStateSaved,
  initialCityStateId
}) => {
  const toast = useToast();
  const [step, setStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Form State
  const [id, setId] = useState<string>('custom-city-' + Date.now().toString(36));
  const [name, setName] = useState<string>('');
  const [yorubaName, setYorubaName] = useState<string>('');
  const [leaderTitle, setLeaderTitle] = useState<string>('');
  const [patronOba, setPatronOba] = useState<string>('');
  const [marketDayName, setMarketDayName] = useState<string>('');
  const [specialtiesInput, setSpecialtiesInput] = useState<string>('');
  const [locationCoordinates, setLocationCoordinates] = useState<string>('7.3775° N, 3.9059° E');
  const [bannerImage, setBannerImage] = useState<string>(PRESET_BANNERS[0].url);
  const [primaryColorHex, setPrimaryColorHex] = useState<string>('#f59e0b');
  const [curatorName, setCuratorName] = useState<string>('High Curator Adebowale');
  const [curatorTitle, setCuratorTitle] = useState<string>('Sovereign Cultural Minister');
  const [mottoYoruba, setMottoYoruba] = useState<string>('Ọgbọ́n àti Ọrọ̀ - Wisdom and Sovereign Wealth');
  const [landmarks, setLandmarks] = useState<CityStateLandmark[]>(DEFAULT_LANDMARK_TEMPLATES);

  // New Landmark input
  const [newLmName, setNewLmName] = useState<string>('');
  const [newLmYoruba, setNewLmYoruba] = useState<string>('');
  const [newLmCategory, setNewLmCategory] = useState<CityStateLandmark['category']>('Palace');
  const [newLmDesc, setNewLmDesc] = useState<string>('');

  // Load existing city state as template if initialCityStateId is supplied
  useEffect(() => {
    if (initialCityStateId) {
      const existing = YORUBA_CITY_STATE_MARKETS.find(m => m.id === initialCityStateId);
      if (existing) {
        setId(existing.id);
        setName(existing.name);
        setYorubaName(existing.yorubaName);
        setLeaderTitle(existing.leaderTitle);
        setPatronOba(existing.patronOba);
        setMarketDayName(existing.marketDayName);
        setSpecialtiesInput(existing.specialties.join(', '));
        setLocationCoordinates(existing.locationCoordinates);
        setBannerImage(existing.bannerImage);
        setPrimaryColorHex(existing.primaryColorHex || '#f59e0b');
        setCuratorName(existing.curatorName || 'High Curator Adebowale');
        setCuratorTitle(existing.curatorTitle || 'Sovereign Cultural Minister');
        setMottoYoruba(existing.mottoYoruba || 'Ọgbọ́n àti Ọrọ̀ - Sovereign Unity');
        if (existing.customLandmarks && existing.customLandmarks.length > 0) {
          setLandmarks(existing.customLandmarks);
        }
      }
    }
  }, [initialCityStateId, isOpen]);

  if (!isOpen) return null;

  const handleSelectTemplate = (templateId: string) => {
    const existing = YORUBA_CITY_STATE_MARKETS.find(m => m.id === templateId);
    if (existing) {
      setId('curated-' + existing.id);
      setName(existing.name + ' (Curated Sovereign)');
      setYorubaName(existing.yorubaName);
      setLeaderTitle(existing.leaderTitle);
      setPatronOba(existing.patronOba);
      setMarketDayName(existing.marketDayName);
      setSpecialtiesInput(existing.specialties.join(', '));
      setLocationCoordinates(existing.locationCoordinates);
      setBannerImage(existing.bannerImage);
      toast.info(`Loaded ${existing.name} configuration into curator wizard.`);
    }
  };

  const handleAddLandmark = () => {
    if (!newLmName.trim()) {
      toast.error('Please specify the name of the historical landmark.');
      return;
    }
    const newLm: CityStateLandmark = {
      id: 'lm-' + Date.now().toString(36),
      name: newLmName.trim(),
      yorubaName: newLmYoruba.trim() || newLmName.trim(),
      category: newLmCategory,
      description: newLmDesc.trim() || 'Historic site registered in city-state archives.'
    };
    setLandmarks([...landmarks, newLm]);
    setNewLmName('');
    setNewLmYoruba('');
    setNewLmDesc('');
    toast.success(`Added landmark: "${newLm.name}"`);
  };

  const handleRemoveLandmark = (lmId: string) => {
    setLandmarks(landmarks.filter(l => l.id !== lmId));
  };

  const handlePublishCityState = async () => {
    if (!name.trim()) {
      toast.error('City-State name is required.');
      setStep(1);
      return;
    }

    setIsSubmitting(true);
    const specialtiesArray = specialtiesInput
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    const updatedCityState: CityStateOjaOba = {
      id: id || 'custom-city-' + Date.now().toString(36),
      name: name.trim(),
      yorubaName: yorubaName.trim() || name.trim(),
      leaderTitle: leaderTitle.trim() || 'Iyálọ́jà-Gbogbo & Guild Assembly',
      patronOba: patronOba.trim() || 'Sovereign Royal House',
      marketDayName: marketDayName.trim() || 'Ọjọ́ Ọjà Sovereign Cycle',
      specialties: specialtiesArray.length > 0 ? specialtiesArray : ['Traditional Crafts', 'Aso-Oke Weaving', 'Spices'],
      locationCoordinates: locationCoordinates.trim() || '7.3775° N, 3.9059° E',
      bannerImage,
      activeVendorsCount: 12,
      totalTradeVolumeOCoin: 5000.00,
      primaryColorHex,
      curatorName,
      curatorTitle,
      mottoYoruba,
      customLandmarks: landmarks,
      isCustomCurated: true
    };

    try {
      await saveCuratedCityState(updatedCityState);
      toast.success(`🏛️ Sovereign Market "${updatedCityState.name}" initialized and published to OoduaVerse!`);
      if (onCityStateSaved) {
        onCityStateSaved(updatedCityState);
      }
      onClose();
    } catch (err) {
      console.error(err);
      toast.error('Failed to publish city-state initialization.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-4xl bg-slate-900 border-2 border-amber-500/40 rounded-3xl shadow-2xl text-slate-100 overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Top Header Banner */}
        <div className="relative p-6 bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-600 text-slate-950 flex items-center justify-between shrink-0 shadow-md">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 bg-slate-950/20 text-slate-950 text-[11px] font-mono font-extrabold uppercase tracking-widest rounded-full border border-slate-950/30">
                🏛️ City-State Curator Suite
              </span>
              <span className="text-xs font-mono font-bold bg-slate-950 text-amber-400 px-2 py-0.5 rounded-lg">
                Step {step} of 4
              </span>
            </div>
            <h2 className="text-2xl font-black font-display tracking-tight text-slate-950">
              Ọjà-Ọba Market Onboarding & Visual Branding
            </h2>
            <p className="text-xs text-slate-900 font-medium max-w-2xl">
              Initialize your sovereign Yoruba City-State, register historical landmarks, and configure trade visual identities across the OoduaVerse ecosystem.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2.5 bg-slate-950/20 hover:bg-slate-950 text-slate-950 hover:text-amber-400 rounded-full transition-all cursor-pointer shrink-0 font-bold"
          >
            ✕
          </button>
        </div>

        {/* Wizard Stepper Progress Bar */}
        <div className="bg-slate-950 border-b border-amber-500/20 px-6 py-3 flex items-center justify-between text-xs font-mono font-bold shrink-0 overflow-x-auto gap-2">
          <button
            onClick={() => setStep(1)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              step === 1 ? 'bg-amber-500 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-amber-300'
            }`}
          >
            <span>1. Market Identity</span>
          </button>
          <span className="text-slate-700">➔</span>

          <button
            onClick={() => setStep(2)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              step === 2 ? 'bg-amber-500 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-amber-300'
            }`}
          >
            <span>2. Historical Landmarks</span>
          </button>
          <span className="text-slate-700">➔</span>

          <button
            onClick={() => setStep(3)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              step === 3 ? 'bg-amber-500 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-amber-300'
            }`}
          >
            <span>3. Visual Branding</span>
          </button>
          <span className="text-slate-700">➔</span>

          <button
            onClick={() => setStep(4)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              step === 4 ? 'bg-amber-500 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-amber-300'
            }`}
          >
            <span>4. Review & Publish</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* STEP 1: MARKET & SOVEREIGN IDENTITY */}
          {step === 1 && (
            <div className="space-y-6">
              {/* Preset Template Quick-Selector */}
              <div className="p-4 bg-slate-950/80 border border-amber-500/20 rounded-2xl space-y-2">
                <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest block">
                  💡 Fast-Start: Select Existing City-State Template to Customize
                </span>
                <div className="flex flex-wrap gap-2 pt-1">
                  {YORUBA_CITY_STATE_MARKETS.map(m => (
                    <button
                      key={m.id}
                      onClick={() => handleSelectTemplate(m.id)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-amber-500/20 text-slate-200 hover:text-amber-300 border border-slate-700 rounded-lg text-xs font-medium transition-all cursor-pointer"
                    >
                      🏛️ {m.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                    City-State Market Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Ọjà-Ọba Ìbàdàn & Imperial Ọ̀yọ́"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm focus:border-amber-400 focus:outline-none text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                    Yorùbá Diacritical Name (Orúkọ Yorùbá)
                  </label>
                  <input
                    type="text"
                    value={yorubaName}
                    onChange={e => setYorubaName(e.target.value)}
                    placeholder="e.g. Ọjà-Ọba Ìbàdàn àti Ọ̀yọ́-Álé"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm focus:border-amber-400 focus:outline-none text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                    Patron Sovereign Oba / Royal House
                  </label>
                  <input
                    type="text"
                    value={patronOba}
                    onChange={e => setPatronOba(e.target.value)}
                    placeholder="e.g. Olúbàdàn of Ibadanland & Alaafin of Oyo"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm focus:border-amber-400 focus:outline-none text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                    Leader Title / Guild Matriarch
                  </label>
                  <input
                    type="text"
                    value={leaderTitle}
                    onChange={e => setLeaderTitle(e.target.value)}
                    placeholder="e.g. Iyálọ́jà-Gbogbo & Ìyálóde of Ibadanland"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm focus:border-amber-400 focus:outline-none text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                    Traditional Market Day Schedule (Ọjọ́ Ọjà)
                  </label>
                  <input
                    type="text"
                    value={marketDayName}
                    onChange={e => setMarketDayName(e.target.value)}
                    placeholder="e.g. Ọjọ́ Ọjà Ìbàdàn (5-Day Cycle - Ọjọ́ Ṣàngó)"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm focus:border-amber-400 focus:outline-none text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                    Geographic Coordinates / Spatial Anchor
                  </label>
                  <input
                    type="text"
                    value={locationCoordinates}
                    onChange={e => setLocationCoordinates(e.target.value)}
                    placeholder="e.g. 7.3775° N, 3.9059° E"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm focus:border-amber-400 focus:outline-none text-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                  Commodity Specialties & Artisan Guild Focus (comma-separated)
                </label>
                <input
                  type="text"
                  value={specialtiesInput}
                  onChange={e => setSpecialtiesInput(e.target.value)}
                  placeholder="Talking Drums & Gángan, Imperial Leatherwork, Blacksmithing, Bodija Grains"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm focus:border-amber-400 focus:outline-none text-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                    Curator Full Name
                  </label>
                  <input
                    type="text"
                    value={curatorName}
                    onChange={e => setCuratorName(e.target.value)}
                    placeholder="High Curator Adebowale"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm focus:border-amber-400 focus:outline-none text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                    Curator Title / Role
                  </label>
                  <input
                    type="text"
                    value={curatorTitle}
                    onChange={e => setCuratorTitle(e.target.value)}
                    placeholder="Sovereign Cultural Minister"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm focus:border-amber-400 focus:outline-none text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: HISTORICAL LANDMARKS & CULTURAL ANCHORS */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl space-y-1">
                <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <span>🗿 Historical Landmarks & Cultural Anchors</span>
                </h3>
                <p className="text-xs text-slate-300">
                  Register sacred groves, palace plazas, monument pillars, and craft compounds associated with this city-state. These serve as spatial anchors on the interactive Yoruba Map.
                </p>
              </div>

              {/* Current Registered Landmarks List */}
              <div className="space-y-3">
                <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                  Registered Landmarks ({landmarks.length})
                </span>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {landmarks.map(lm => (
                    <div
                      key={lm.id}
                      className="p-3.5 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col justify-between gap-2 relative group hover:border-amber-500/40 transition-all"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-[10px] font-mono font-bold rounded-md">
                            {lm.category}
                          </span>
                          <button
                            onClick={() => handleRemoveLandmark(lm.id)}
                            className="text-slate-500 hover:text-red-400 text-xs transition-all cursor-pointer"
                            title="Remove Landmark"
                          >
                            ✕
                          </button>
                        </div>

                        <h4 className="text-sm font-bold text-white leading-tight">{lm.name}</h4>
                        <span className="text-xs font-mono text-amber-300/80 block">{lm.yorubaName}</span>
                        <p className="text-xs text-slate-400 leading-snug">{lm.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add Landmark Form */}
              <div className="p-4 bg-slate-950/90 border border-slate-800 rounded-2xl space-y-3">
                <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                  ➕ Add New Historical Landmark / Cultural Anchor
                </span>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-slate-400">Landmark Name *</label>
                    <input
                      type="text"
                      value={newLmName}
                      onChange={e => setNewLmName(e.target.value)}
                      placeholder="e.g. Mapo Hall & Hilltop Plaza"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-slate-400">Yorùbá Name</label>
                    <input
                      type="text"
                      value={newLmYoruba}
                      onChange={e => setNewLmYoruba(e.target.value)}
                      placeholder="e.g. Ilé Mapo ní Ìbàdàn"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-slate-400">Category</label>
                    <select
                      value={newLmCategory}
                      onChange={e => setNewLmCategory(e.target.value as CityStateLandmark['category'])}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white cursor-pointer"
                    >
                      <option value="Palace">Palace & Sovereign Seat</option>
                      <option value="Sacred Grove">Sacred Grove & River</option>
                      <option value="Market Square">Market Square & Exchange</option>
                      <option value="Monuments">Monuments & Hilltop</option>
                      <option value="Craft Village">Craft Village & Loom Pavilion</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-mono text-slate-400">Historical & Cultural Description</label>
                  <textarea
                    rows={2}
                    value={newLmDesc}
                    onChange={e => setNewLmDesc(e.target.value)}
                    placeholder="Describe the cultural importance, rituals, or architectural heritage of this landmark..."
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white resize-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAddLandmark}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md flex items-center gap-1 cursor-pointer"
                >
                  <span>➕ Add Landmark to Archive</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: VISUAL BRANDING & AESTHETIC ATMOSPHERE */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl space-y-1">
                <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <span>🎨 City-State Visual Identity & Sovereign Branding</span>
                </h3>
                <p className="text-xs text-slate-300">
                  Select the primary heraldic color palette, background banner artwork, and Yorùbá sovereign motto that will frame your market across the OoduaVerse interface.
                </p>
              </div>

              {/* Primary Color Palette */}
              <div className="space-y-3">
                <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                  1. Sovereign Primary Heraldic Color Accent
                </span>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {PRESET_COLORS.map(c => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setPrimaryColorHex(c.hex)}
                      className={`p-3 rounded-2xl border flex items-center gap-3 transition-all cursor-pointer ${
                        primaryColorHex === c.hex
                          ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-500/50'
                          : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-full shadow-md ${c.class}`} />
                      <div className="text-left">
                        <span className="text-xs font-bold text-white block">{c.name}</span>
                        <span className="text-[10px] font-mono text-slate-400">{c.hex}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Banner Preset Selector */}
              <div className="space-y-3">
                <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                  2. Background Artwork Banner
                </span>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {PRESET_BANNERS.map(b => (
                    <div
                      key={b.url}
                      onClick={() => setBannerImage(b.url)}
                      className={`relative h-28 rounded-2xl overflow-hidden border-2 cursor-pointer transition-all ${
                        bannerImage === b.url
                          ? 'border-amber-400 ring-2 ring-amber-500/50 scale-[1.01]'
                          : 'border-slate-800 hover:border-slate-600 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img src={b.url} alt={b.label} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent p-3 flex flex-col justify-end">
                        <span className="text-xs font-bold text-white leading-tight">{b.label}</span>
                        {bannerImage === b.url && (
                          <span className="absolute top-2 right-2 px-2 py-0.5 bg-amber-500 text-slate-950 text-[10px] font-bold rounded-md">
                            Selected
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5 pt-1">
                  <label className="text-[11px] font-mono text-slate-400 block">Or upload custom banner image file:</label>
                  <label className="flex items-center justify-center gap-2 p-3 bg-slate-950 border border-dashed border-slate-700 hover:border-amber-400 rounded-xl text-xs text-amber-300 font-mono cursor-pointer transition-colors">
                    <span>📁 Select Image File</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            if (typeof reader.result === 'string') {
                              setBannerImage(reader.result);
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Sovereign Motto */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider block">
                  3. City-State Sovereign Motto (Yorùbá Proverb / Chant)
                </label>
                <input
                  type="text"
                  value={mottoYoruba}
                  onChange={e => setMottoYoruba(e.target.value)}
                  placeholder="e.g. Ìbàdàn Májèsín - Ilé Olúyọ̀lé àti Ajẹ́"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm focus:border-amber-400 focus:outline-none text-white"
                />
              </div>
            </div>
          )}

          {/* STEP 4: REVIEW & PUBLISH */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl space-y-1">
                <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <span>📜 Review Sovereign Market Configuration</span>
                </h3>
                <p className="text-xs text-slate-300">
                  Confirm your city-state initialization details before publishing to the OoduaVerse live decentralized ledger and map.
                </p>
              </div>

              {/* Live Preview Card */}
              <div className="relative rounded-3xl overflow-hidden border-2 border-amber-500/50 bg-slate-950 shadow-2xl space-y-4">
                <div className="relative h-44 overflow-hidden">
                  <img src={bannerImage} alt={name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />

                  <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between">
                    <div>
                      <span className="px-2.5 py-0.5 bg-amber-500 text-slate-950 text-[10px] font-mono font-black uppercase rounded-md tracking-wider">
                        Sovereign City-State
                      </span>
                      <h3 className="text-2xl font-black font-display text-white">{name || 'Unnamed City-State'}</h3>
                      <p className="text-xs font-mono text-amber-300">{yorubaName}</p>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] font-mono text-slate-400 block">PATRON OBA</span>
                      <span className="text-xs font-bold text-amber-400">{patronOba || 'Royal House'}</span>
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-4 pt-0">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 bg-slate-900 border border-slate-800 rounded-2xl text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-slate-400 block">GUILD MATRIARCH</span>
                      <span className="font-bold text-white">{leaderTitle || 'Iyalode'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">MARKET DAY</span>
                      <span className="font-bold text-white">{marketDayName || '5-Day Cycle'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">COORDINATES</span>
                      <span className="font-bold text-white">{locationCoordinates}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">CURATOR</span>
                      <span className="font-bold text-amber-400">{curatorName}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-xs font-mono font-bold text-amber-400 uppercase">Registered Historical Landmarks ({landmarks.length})</span>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {landmarks.map(lm => (
                        <span key={lm.id} className="px-2.5 py-1 bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-lg font-medium">
                          📍 {lm.name} ({lm.category})
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-xs font-mono font-bold text-amber-400 uppercase">Sovereign Motto</span>
                    <p className="text-xs italic text-slate-300 bg-slate-900/60 p-2.5 border border-slate-800 rounded-xl">
                      "{mottoYoruba}"
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="p-6 bg-slate-950 border-t border-amber-500/20 flex items-center justify-between shrink-0">
          {step > 1 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold rounded-xl text-xs transition-all cursor-pointer border border-slate-700"
            >
              ⬅ Previous Step
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-400 font-bold rounded-xl text-xs transition-all cursor-pointer"
            >
              Cancel
            </button>

            {step < 4 ? (
              <button
                onClick={() => setStep(step + 1)}
                className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-xl text-xs transition-all shadow-lg cursor-pointer"
              >
                Next Step ➔
              </button>
            ) : (
              <button
                onClick={handlePublishCityState}
                disabled={isSubmitting}
                className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-xl hover:scale-105 cursor-pointer disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmitting ? (
                  <span>Publishing to Ledger...</span>
                ) : (
                  <>
                    <span>🏛️ Publish Sovereign Ọjà-Ọba</span>
                    <span>✓</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
