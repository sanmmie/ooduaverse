import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { CityStateOjaOba, OjaVendorStall } from '../types';
import { 
  YORUBA_CITY_STATE_MARKETS, 
  getAllCityStates,
  getOjaVendors, 
  addOnboardVendor, 
  removeVendorStall 
} from '../services/ojaObaService';
import { useToast } from './Toast';
import { LoadingSpinner, WalletIcon } from './icons/Icons';
import { DbWallet, simulateLedgerTransaction } from '../services/authMockService';
import { CityStateCuratorWizardModal } from './CityStateCuratorWizardModal';

interface OjaObaCityStateModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCityStateId?: string;
  activeWallet?: DbWallet;
  onTransactionSuccess?: () => void;
}

const CATEGORIES = [
  'Textiles & Aso-Oke',
  'Sacred & Bronze Art',
  'Spices & Commodities',
  'Beads & Jewelry',
  'Leatherwork & Carvings',
  'Musical Instruments',
  'Herbs & Remedies'
] as const;

const PRESET_IMAGES = [
  { label: 'Talking Drum (Gángan)', url: '/src/assets/images/talking_drum_gangan_1784470098156.jpg' },
  { label: 'Ori Olokun Bronze', url: '/src/assets/images/ori_olokun_bronze_1783900878520.jpg' },
  { label: 'Adire Eleko Fabric', url: '/src/assets/images/adire_eleko_fabric_1784470086700.jpg' },
  { label: 'Ọpọ́n Ifá Oracle Board', url: '/src/assets/images/opon_ifa_board_1783900890681.jpg' },
  { label: 'Ọ̀ṣun Grove Sacred Art', url: '/src/assets/images/osun_osogbo_grove_1784470035871.jpg' },
];

export const OjaObaCityStateModal: React.FC<OjaObaCityStateModalProps> = ({
  isOpen,
  onClose,
  initialCityStateId,
  activeWallet,
  onTransactionSuccess
}) => {
  const toast = useToast();
  
  const [cityStatesList, setCityStatesList] = useState<CityStateOjaOba[]>(YORUBA_CITY_STATE_MARKETS);
  const [selectedCityId, setSelectedCityId] = useState<string>(initialCityStateId || 'central-oyo');
  const [activeTab, setActiveTab] = useState<'stalls' | 'onboard' | 'analytics'>('stalls');
  const [vendors, setVendors] = useState<OjaVendorStall[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [isBuyingId, setIsBuyingId] = useState<string | null>(null);

  // Curator Wizard state
  const [isCuratorWizardOpen, setIsCuratorWizardOpen] = useState<boolean>(false);

  // Onboarding Form State
  const [formVendorName, setFormVendorName] = useState('');
  const [formGuildName, setFormGuildName] = useState('');
  const [formStallTitle, setFormStallTitle] = useState('');
  const [formCategory, setFormCategory] = useState<OjaVendorStall['itemCategory']>('Textiles & Aso-Oke');
  const [formCommodity, setFormCommodity] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formPriceOCoin, setFormPriceOCoin] = useState('75.00');
  const [formImageUrl, setFormImageUrl] = useState('/src/assets/images/adire_eleko_fabric_1784470086700.jpg');
  const [formIsVerified, setFormIsVerified] = useState(true);
  const [formMarketSchedule, setFormMarketSchedule] = useState('');
  const [formContactInfo, setFormContactInfo] = useState('');
  const [isSubmittingOnboard, setIsSubmittingOnboard] = useState(false);

  useEffect(() => {
    if (initialCityStateId) {
      setSelectedCityId(initialCityStateId);
    }
  }, [initialCityStateId]);

  useEffect(() => {
    if (isOpen) {
      loadCityStates();
      loadVendors();
    }
  }, [isOpen, selectedCityId]);

  const loadCityStates = async () => {
    try {
      const all = await getAllCityStates();
      setCityStatesList(all);
    } catch (e) {
      console.error(e);
    }
  };

  const loadVendors = async () => {
    setIsLoading(true);
    try {
      const data = await getOjaVendors();
      setVendors(data);
    } catch (err) {
      toast.error('Failed to load Oja-Oba vendors.', 'Market Error');
    } finally {
      setIsLoading(false);
    }
  };

  const currentMarket: CityStateOjaOba = 
    cityStatesList.find(m => m.id === selectedCityId) || YORUBA_CITY_STATE_MARKETS[0];

  const cityVendors = vendors.filter(v => v.cityStateId === selectedCityId);

  const filteredVendors = cityVendors.filter(v => {
    const matchesCategory = categoryFilter === 'All' || v.itemCategory === categoryFilter;
    const matchesSearch = searchFilter === '' || 
      v.stallTitle.toLowerCase().includes(searchFilter.toLowerCase()) ||
      v.vendorName.toLowerCase().includes(searchFilter.toLowerCase()) ||
      v.guildName.toLowerCase().includes(searchFilter.toLowerCase()) ||
      v.commodityName.toLowerCase().includes(searchFilter.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formStallTitle.trim() || !formVendorName.trim()) {
      toast.error('Please enter a stall title and vendor name.', 'Form Validation');
      return;
    }

    setIsSubmittingOnboard(true);
    try {
      const priceNum = parseFloat(formPriceOCoin) || 50;
      const newVendor: OjaVendorStall = {
        id: `vendor-${selectedCityId}-${Date.now()}`,
        cityStateId: selectedCityId,
        cityName: currentMarket.name,
        vendorName: formVendorName.trim(),
        guildName: formGuildName.trim() || `${currentMarket.name} Artisan Guild`,
        stallTitle: formStallTitle.trim(),
        itemCategory: formCategory,
        commodityName: formCommodity.trim() || formStallTitle.trim(),
        description: formDescription.trim() || 'Authentic handcrafted Yoruba commodity.',
        priceInOCoin: priceNum,
        priceInNgn: Math.round(priceNum * 385.50),
        imageUrl: formImageUrl || PRESET_IMAGES[0].url,
        isVerifiedArtisan: formIsVerified,
        marketDaySchedule: formMarketSchedule.trim() || currentMarket.marketDayName,
        contactInfo: formContactInfo.trim() || `Stall at ${currentMarket.name}`,
        createdTimestamp: new Date().toISOString()
      };

      const updated = await addOnboardVendor(newVendor);
      setVendors(updated);

      toast.success(
        `Merchant "${newVendor.vendorName}" successfully onboarded into ${currentMarket.name}!`,
        'Ọjà-Ọba Onboarding Complete'
      );

      // Reset form
      setFormStallTitle('');
      setFormVendorName('');
      setFormGuildName('');
      setFormCommodity('');
      setFormDescription('');
      setFormContactInfo('');
      setActiveTab('stalls');
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to onboard vendor stall.', 'Onboarding Error');
    } finally {
      setIsSubmittingOnboard(false);
    }
  };

  const handleRemoveVendor = async (vendorId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove stall "${name}" from ${currentMarket.name}?`)) return;
    try {
      const updated = await removeVendorStall(vendorId);
      setVendors(updated);
      toast.success(`Removed vendor stall from ${currentMarket.name}.`, 'Stall De-listed');
    } catch (e) {
      toast.error('Failed to delete vendor stall.', 'Action Error');
    }
  };

  const handleBuyCommodity = async (vendor: OjaVendorStall) => {
    if (!activeWallet) {
      toast.error('Please connect your OoduaVerse wallet to purchase commodities.', 'Wallet Disconnected');
      return;
    }

    const currentBalance = parseFloat(activeWallet.balance) || 0;
    if (currentBalance < vendor.priceInOCoin) {
      toast.error(
        `Insufficient wallet balance. Needed: ${vendor.priceInOCoin} o-coin, Current: ${currentBalance} o-coin.`,
        'Insufficient Balance'
      );
      return;
    }

    setIsBuyingId(vendor.id);
    toast.info(`Acquiring "${vendor.stallTitle}" from ${vendor.vendorName} at ${currentMarket.name}...`, 'Simulating Ledger Trade');

    setTimeout(async () => {
      try {
        await simulateLedgerTransaction({
          walletId: activeWallet.id,
          type: 'DEBIT',
          amount: vendor.priceInOCoin.toFixed(2),
          reference: `oja-ref-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          description: `Ọjà-Ọba Purchase: ${vendor.stallTitle} (${currentMarket.name})`
        });

        toast.success(
          `Acquired "${vendor.stallTitle}"! ${vendor.priceInOCoin} o-coin transferred to ${vendor.guildName}.`,
          'Trade Settled'
        );

        if (onTransactionSuccess) {
          onTransactionSuccess();
        }
      } catch (err: any) {
        toast.error(err.message || 'Transaction failed.', 'Ledger Error');
      } finally {
        setIsBuyingId(null);
      }
    }, 1200);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="🏛️ Ọjà-Ọba Sovereign City-State Exchange">
      <div className="space-y-4 py-1 text-theme-primary max-h-[80vh] overflow-y-auto pr-1">
        
        {/* City-State Selector & Header Card */}
        <div className="p-4 bg-theme-card/90 border border-theme-border rounded-2xl space-y-3 shadow-md relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-theme-border/60 pb-3">
            <div>
              <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-widest block">
                Select Yorùbá City-State Market
              </span>
              <div className="flex items-center gap-2 mt-1">
                <select
                  value={selectedCityId}
                  onChange={(e) => setSelectedCityId(e.target.value)}
                  className="bg-theme-main border-2 border-theme-accent text-theme-primary font-bold text-sm rounded-xl px-3 py-1.5 focus:outline-none cursor-pointer"
                >
                  {cityStatesList.map(market => (
                    <option key={market.id} value={market.id}>
                      {market.name} {market.isCustomCurated ? '★ (Curated)' : ''}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setIsCuratorWizardOpen(true)}
                  className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black rounded-xl text-xs transition-all shadow-md flex items-center gap-1 cursor-pointer shrink-0"
                  title="Initialize or customize a City-State Oja-Oba Market"
                >
                  <span>🏛️ Curator Wizard</span>
                </button>
              </div>
            </div>

            <div className="text-right sm:text-right text-xs">
              <span className="font-bold text-theme-accent block font-serif text-sm">
                {currentMarket.yorubaName}
              </span>
              <span className="text-theme-secondary text-[11px] block mt-0.5">
                👑 {currentMarket.patronOba}
              </span>
              {currentMarket.curatorName && (
                <span className="text-[10px] text-amber-400 font-mono block">
                  Curator: {currentMarket.curatorName}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs pt-1">
            <div className="p-2 bg-theme-main/60 rounded-xl border border-theme-border/50">
              <span className="text-[10px] font-mono text-theme-secondary block uppercase">Market Leadership</span>
              <span className="font-bold text-amber-300 text-[11px] truncate block">
                {currentMarket.leaderTitle}
              </span>
            </div>

            <div className="p-2 bg-theme-main/60 rounded-xl border border-theme-border/50">
              <span className="text-[10px] font-mono text-theme-secondary block uppercase">Traditional Cycle (Ọjọ́ Ọjà)</span>
              <span className="font-bold text-emerald-300 text-[11px] truncate block">
                🗓️ {currentMarket.marketDayName}
              </span>
            </div>

            <div className="p-2 bg-theme-main/60 rounded-xl border border-theme-border/50">
              <span className="text-[10px] font-mono text-theme-secondary block uppercase">Specialties</span>
              <span className="font-bold text-sky-300 text-[11px] truncate block">
                {currentMarket.specialties.slice(0, 2).join(', ')}
              </span>
            </div>
          </div>
        </div>

        {/* Modal Nav Tabs */}
        <div className="flex border-b border-theme-border/60">
          <button
            onClick={() => setActiveTab('stalls')}
            className={`flex-1 py-2 text-xs font-bold transition-all cursor-pointer border-b-2 ${
              activeTab === 'stalls'
                ? 'border-theme-accent text-theme-primary'
                : 'border-transparent text-theme-secondary hover:text-theme-primary'
            }`}
          >
            🛍️ Market Stalls ({cityVendors.length})
          </button>
          <button
            onClick={() => setActiveTab('onboard')}
            className={`flex-1 py-2 text-xs font-bold transition-all cursor-pointer border-b-2 flex items-center justify-center gap-1 ${
              activeTab === 'onboard'
                ? 'border-theme-accent text-theme-primary'
                : 'border-transparent text-theme-secondary hover:text-theme-primary'
            }`}
          >
            <span>➕ Onboard Merchant</span>
            <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-300 rounded-md text-[9px] font-mono uppercase">
              Dashboard
            </span>
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex-1 py-2 text-xs font-bold transition-all cursor-pointer border-b-2 ${
              activeTab === 'analytics'
                ? 'border-theme-accent text-theme-primary'
                : 'border-transparent text-theme-secondary hover:text-theme-primary'
            }`}
          >
            📊 City-State Trade Rules
          </button>
        </div>

        {/* TAB 1: MARKET STALLS & GOODS */}
        {activeTab === 'stalls' && (
          <div className="space-y-3 animate-fade-in">
            {/* Search and Category Filters */}
            <div className="flex flex-col sm:flex-row items-center gap-2">
              <input
                type="text"
                placeholder={`Search stalls in ${currentMarket.name}...`}
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="flex-1 bg-theme-main border border-theme-border rounded-xl px-3 py-1.5 text-xs text-theme-primary focus:outline-none focus:border-theme-accent w-full"
              />

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-theme-main border border-theme-border text-xs text-theme-primary rounded-xl px-2.5 py-1.5 focus:outline-none cursor-pointer w-full sm:w-auto"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Vendor List */}
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-10 space-y-2">
                <LoadingSpinner />
                <p className="text-xs text-theme-secondary animate-pulse">Syncing Ọjà-Ọba Firestore records...</p>
              </div>
            ) : filteredVendors.length === 0 ? (
              <div className="p-8 text-center bg-theme-main/30 border border-theme-border/60 rounded-2xl space-y-2">
                <p className="text-sm font-bold text-theme-primary">No merchant stalls found in {currentMarket.name}.</p>
                <p className="text-xs text-theme-secondary">
                  Be the first merchant to onboard your guild or craft stall into this city-state!
                </p>
                <button
                  onClick={() => setActiveTab('onboard')}
                  className="mt-2 px-4 py-2 bg-theme-accent text-slate-950 font-bold text-xs rounded-xl hover:bg-amber-300 transition-all cursor-pointer"
                >
                  ➕ Onboard Vendor Now
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredVendors.map((vendor) => (
                  <div
                    key={vendor.id}
                    className="bg-theme-card/80 border border-theme-border rounded-2xl p-3 flex flex-col justify-between hover:border-theme-accent/70 transition-all shadow-sm space-y-2"
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={vendor.imageUrl}
                        alt={vendor.stallTitle}
                        className="w-16 h-16 object-cover rounded-xl border border-theme-border shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-mono text-amber-400 uppercase font-bold truncate">
                            {vendor.itemCategory}
                          </span>
                          {vendor.isVerifiedArtisan && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-md shrink-0">
                              ✓ Guild Certified
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-xs text-theme-primary truncate mt-0.5">
                          {vendor.stallTitle}
                        </h4>
                        <p className="text-[11px] text-theme-secondary truncate">
                          🏛️ {vendor.guildName} ({vendor.vendorName})
                        </p>
                        <p className="text-[10px] text-theme-secondary/80 line-clamp-2 mt-1">
                          {vendor.commodityName}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-theme-border/50 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-mono font-extrabold text-theme-accent block">
                          {vendor.priceInOCoin.toFixed(2)} o-coin
                        </span>
                        <span className="text-[10px] text-theme-secondary block">
                          ≈ ₦{vendor.priceInNgn.toLocaleString()} NGN
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleRemoveVendor(vendor.id, vendor.stallTitle)}
                          className="px-2 py-1 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-500/30 text-rose-300 text-[10px] font-bold rounded-lg transition-all cursor-pointer"
                          title="De-list Vendor Stall"
                        >
                          Delete
                        </button>

                        <button
                          onClick={() => handleBuyCommodity(vendor)}
                          disabled={isBuyingId === vendor.id}
                          className="px-3 py-1.5 bg-theme-accent hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-xs transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          {isBuyingId === vendor.id ? (
                            <>
                              <LoadingSpinner />
                              <span>Buying...</span>
                            </>
                          ) : (
                            <>
                              <span>Acquire</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ONBOARD VENDOR DASHBOARD */}
        {activeTab === 'onboard' && (
          <form onSubmit={handleOnboardSubmit} className="space-y-3 animate-fade-in p-4 bg-theme-main/50 border border-theme-border rounded-2xl">
            <div className="border-b border-theme-border pb-2">
              <h3 className="text-xs font-bold font-mono text-amber-400 uppercase tracking-wider">
                🏛️ Merchant Onboarding Portal — {currentMarket.name}
              </h3>
              <p className="text-xs text-theme-secondary mt-0.5">
                Register a new artisan stall or commercial guild into {currentMarket.name}. All onboarded listings sync live to Firestore and the OoduaVerse market network.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-theme-primary mb-1">
                  Stall Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Royal Etu Aso-Oke Ensemble"
                  value={formStallTitle}
                  onChange={(e) => setFormStallTitle(e.target.value)}
                  className="w-full bg-theme-card border border-theme-border rounded-xl px-3 py-1.5 text-xs text-theme-primary focus:outline-none focus:border-theme-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-theme-primary mb-1">
                  Vendor / Merchant Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alhaja Simbiat Majekodunmi"
                  value={formVendorName}
                  onChange={(e) => setFormVendorName(e.target.value)}
                  className="w-full bg-theme-card border border-theme-border rounded-xl px-3 py-1.5 text-xs text-theme-primary focus:outline-none focus:border-theme-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-theme-primary mb-1">
                  Artisan Guild Affiliation
                </label>
                <input
                  type="text"
                  placeholder={`e.g. ${currentMarket.name} Master Weavers`}
                  value={formGuildName}
                  onChange={(e) => setFormGuildName(e.target.value)}
                  className="w-full bg-theme-card border border-theme-border rounded-xl px-3 py-1.5 text-xs text-theme-primary focus:outline-none focus:border-theme-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-theme-primary mb-1">
                  Commodity Category
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as any)}
                  className="w-full bg-theme-card border border-theme-border rounded-xl px-3 py-1.5 text-xs text-theme-primary focus:outline-none focus:border-theme-accent cursor-pointer"
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-theme-primary mb-1">
                  Price in o-coin (Native Cowries) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={formPriceOCoin}
                  onChange={(e) => setFormPriceOCoin(e.target.value)}
                  className="w-full bg-theme-card border border-theme-border rounded-xl px-3 py-1.5 text-xs text-theme-primary focus:outline-none focus:border-theme-accent"
                />
                <span className="text-[10px] text-theme-secondary mt-0.5 block">
                  ≈ ₦{Math.round((parseFloat(formPriceOCoin) || 0) * 385.50).toLocaleString()} NGN
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-theme-primary mb-1">
                  Market Day Schedule (Ọjọ́ Ọjà)
                </label>
                <input
                  type="text"
                  placeholder={currentMarket.marketDayName}
                  value={formMarketSchedule}
                  onChange={(e) => setFormMarketSchedule(e.target.value)}
                  className="w-full bg-theme-card border border-theme-border rounded-xl px-3 py-1.5 text-xs text-theme-primary focus:outline-none focus:border-theme-accent"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-theme-primary mb-1">
                Commodity Description
              </label>
              <textarea
                rows={2}
                placeholder="Describe the materials, provenance, cultural lineage, and production craftsmanship..."
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="w-full bg-theme-card border border-theme-border rounded-xl p-2.5 text-xs text-theme-primary focus:outline-none focus:border-theme-accent"
              />
            </div>

            {/* Thumbnail Preset Picker */}
            <div>
              <label className="block text-[11px] font-bold text-theme-primary mb-1">
                Product Image / Artifact Thumbnail
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PRESET_IMAGES.map((preset, idx) => (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => setFormImageUrl(preset.url)}
                    className={`p-1.5 border rounded-xl flex items-center gap-2 text-left cursor-pointer transition-all ${
                      formImageUrl === preset.url
                        ? 'border-theme-accent bg-theme-accent/20'
                        : 'border-theme-border/60 bg-theme-card hover:border-theme-accent/50'
                    }`}
                  >
                    <img src={preset.url} alt={preset.label} className="w-8 h-8 rounded-lg object-cover" />
                    <span className="text-[10px] font-bold text-theme-primary truncate">{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="formIsVerified"
                checked={formIsVerified}
                onChange={(e) => setFormIsVerified(e.target.checked)}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
              <label htmlFor="formIsVerified" className="text-xs text-theme-primary cursor-pointer font-medium">
                Verify Guild Certification (Certified Yoruba Artisan / Royal Patronage)
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmittingOnboard}
              className="w-full py-3 bg-theme-accent hover:bg-amber-300 text-slate-950 font-extrabold rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50 mt-2"
            >
              {isSubmittingOnboard ? (
                <>
                  <LoadingSpinner />
                  <span>Onboarding Vendor to Firestore...</span>
                </>
              ) : (
                <>
                  <span>🏛️ Complete Onboarding to {currentMarket.name}</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* TAB 3: MARKET RULES & ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="space-y-3 animate-fade-in text-xs">
            <div className="p-4 bg-theme-card/80 border border-theme-border rounded-2xl space-y-3">
              <h3 className="font-bold text-xs text-amber-400 font-mono uppercase tracking-wider">
                📜 Traditional Market Governance & Covenant (Ọjà-Ọba {currentMarket.name})
              </h3>
              <p className="text-theme-secondary leading-relaxed">
                In Yorùbá cosmology, Ọjà-Ọba (The Sovereign Royal Market) sits adjacent to the Palace (Ààfin) as the economic and civic heartbeat of the city-state. Under the patronage of {currentMarket.patronOba} and presided over by {currentMarket.leaderTitle}, all merchants abide by traditional trade integrity rules:
              </p>

              <div className="space-y-2 pt-1">
                <div className="p-2.5 bg-theme-main/60 border border-theme-border/50 rounded-xl">
                  <span className="font-bold text-theme-accent block">1. Ọjọ́ Ọjà Traditional Market Cycle</span>
                  <p className="text-theme-secondary text-[11px] mt-0.5">
                    Trading cycles align with sacred 4-day, 5-day, and 9-day calendars (Ọjọ́ Awo, Ọjọ́ Ogun, Ọjọ́ Ṣàngó, Ọjọ́ Ọ̀ṣun). The next grand market assembly for {currentMarket.name} is scheduled on {currentMarket.marketDayName}.
                  </p>
                </div>

                <div className="p-2.5 bg-theme-main/60 border border-theme-border/50 rounded-xl">
                  <span className="font-bold text-theme-accent block">2. Guild Quality & Craft Certification</span>
                  <p className="text-theme-secondary text-[11px] mt-0.5">
                    Only verified master weavers, bronze founders, herbalists, and leatherworkers carry the <strong className="text-emerald-400">Guild Certified</strong> seal. Counterfeits are prohibited by the council of Iyálọ́jà.
                  </p>
                </div>

                <div className="p-2.5 bg-theme-main/60 border border-theme-border/50 rounded-xl">
                  <span className="font-bold text-theme-accent block">3. Oodua Coin & Cowrie Token Ledger</span>
                  <p className="text-theme-secondary text-[11px] mt-0.5">
                    Transactions are settled directly via native o-coins or NGN, recorded on the cryptographic ledger hash chain.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="p-3 bg-theme-main/80 border border-theme-border rounded-xl">
                <span className="text-[10px] text-theme-secondary font-mono uppercase block">Active Merchants</span>
                <span className="text-base font-extrabold text-theme-primary font-mono">{cityVendors.length}</span>
              </div>
              <div className="p-3 bg-theme-main/80 border border-theme-border rounded-xl">
                <span className="text-[10px] text-theme-secondary font-mono uppercase block">City-State Volume</span>
                <span className="text-base font-extrabold text-amber-300 font-mono">{currentMarket.totalTradeVolumeOCoin.toLocaleString()} o-coin</span>
              </div>
              <div className="p-3 bg-theme-main/80 border border-theme-border rounded-xl">
                <span className="text-[10px] text-theme-secondary font-mono uppercase block">Certified Guilds</span>
                <span className="text-base font-extrabold text-emerald-400 font-mono">100% Verified</span>
              </div>
              <div className="p-3 bg-theme-main/80 border border-theme-border rounded-xl">
                <span className="text-[10px] text-theme-secondary font-mono uppercase block">Database Status</span>
                <span className="text-base font-extrabold text-sky-400 font-mono">Firestore Live</span>
              </div>
            </div>
          </div>
        )}

      </div>

      <CityStateCuratorWizardModal
        isOpen={isCuratorWizardOpen}
        onClose={() => setIsCuratorWizardOpen(false)}
        initialCityStateId={selectedCityId}
        onCityStateSaved={(updatedCityState) => {
          loadCityStates();
          setSelectedCityId(updatedCityState.id);
        }}
      />
    </Modal>
  );
};

export default OjaObaCityStateModal;
