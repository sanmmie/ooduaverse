import React, { useState, useEffect, useRef } from 'react';
import { Section } from '../types';
import { useToast } from './Toast';
import { VoiceSearchButton } from './VoiceSearchButton';
import { useLanguage } from './LanguageContext';

interface SearchResultItem {
  id: string; // unique identifier
  title: string;
  yorubaTitle?: string;
  yorubaName?: string;
  category: 'vocabulary' | 'landmark' | 'article' | 'calendar' | 'archive';
  subtext: string;
  targetSection: Section;
  meta?: any; // any auxiliary data
}

const SEARCH_DATABASE: SearchResultItem[] = [
  // --- VOCABULARY ---
  {
    id: 'vocab-aarọ',
    title: 'Ẹ kú àárọ̀',
    yorubaTitle: 'Good morning',
    category: 'vocabulary',
    subtext: 'A respectful greeting used specifically in the morning showing cultural reverence.',
    targetSection: Section.LANGUAGE,
    meta: { word: 'Ẹ kú àárọ̀' }
  },
  {
    id: 'vocab-aṣe',
    title: 'Aṣẹ',
    yorubaTitle: 'So be it / Spiritual Authority / Power',
    category: 'vocabulary',
    subtext: 'The Yoruba philosophical concept of spiritual energy, authority, and creative power.',
    targetSection: Section.LANGUAGE,
    meta: { word: 'Aṣẹ' }
  },
  {
    id: 'vocab-iwapele',
    title: 'Ìwà pẹ̀lẹ́',
    yorubaTitle: 'Gentle character / Good character',
    category: 'vocabulary',
    subtext: 'A cornerstone of Yoruba moral philosophy, emphasizing patience, respect, and gentleness.',
    targetSection: Section.LANGUAGE,
    meta: { word: 'Ìwà pẹ̀lẹ́' }
  },
  {
    id: 'vocab-ori',
    title: 'Orí',
    yorubaTitle: 'Spiritual head / Destiny / Essence',
    category: 'vocabulary',
    subtext: 'One\'s personal divinity, inner consciousness, and predestined spiritual blueprint.',
    targetSection: Section.LANGUAGE,
    meta: { word: 'Orí' }
  },
  {
    id: 'vocab-omoluabi',
    title: 'Ọmọluàbí',
    yorubaTitle: 'A person of impeccable integrity and character',
    category: 'vocabulary',
    subtext: 'An ideal Yoruba citizen who is well-mannered, honest, respectful, and values communal harmony.',
    targetSection: Section.LANGUAGE,
    meta: { word: 'Ọmọluàbí' }
  },
  {
    id: 'vocab-ọsan',
    title: 'Ẹ kú ọ̀sán',
    yorubaTitle: 'Good afternoon',
    category: 'vocabulary',
    subtext: 'Greeting for the middle of the day, typically between noon and late afternoon.',
    targetSection: Section.LANGUAGE,
    meta: { word: 'Ẹ kú ọ̀sán' }
  },
  {
    id: 'vocab-irọlẹ',
    title: 'Ẹ kú ìrọ̀lẹ́',
    yorubaTitle: 'Good evening',
    category: 'vocabulary',
    subtext: 'Greeting for late afternoon and sunset. Expresses warmth and community care.',
    targetSection: Section.LANGUAGE,
    meta: { word: 'Ẹ kú ìrọ̀lẹ́' }
  },
  {
    id: 'vocab-alaafia',
    title: 'Aláàáfíà',
    yorubaTitle: 'Peace / Absolute Well-being',
    category: 'vocabulary',
    subtext: 'Denotes state of perfect harmony, sound health, and inner calmness.',
    targetSection: Section.LANGUAGE,
    meta: { word: 'Aláàáfíà' }
  },
  {
    id: 'vocab-odabọ',
    title: 'Ó dà bọ̀',
    yorubaTitle: 'Goodbye / Until we meet again',
    category: 'vocabulary',
    subtext: 'Literally means \'it becomes return,\' suggesting expectation of reunion.',
    targetSection: Section.LANGUAGE,
    meta: { word: 'Ó dà bọ̀' }
  },
  {
    id: 'vocab-iba',
    title: 'Ìbà',
    yorubaTitle: 'Homage / Reverential respect',
    category: 'vocabulary',
    subtext: 'An essential ritual opening, acknowledging ancestors and elders.',
    targetSection: Section.LANGUAGE,
    meta: { word: 'Ìbà' }
  },
  {
    id: 'vocab-iya',
    title: 'Ìyá',
    yorubaTitle: 'Mother / Matriarch',
    category: 'vocabulary',
    subtext: 'Cosmological respect; mothers are viewed as physical portals of creation.',
    targetSection: Section.LANGUAGE,
    meta: { word: 'Ìyá' }
  },
  {
    id: 'vocab-baba',
    title: 'Baba',
    yorubaTitle: 'Father / Patriarch / Elder',
    category: 'vocabulary',
    subtext: 'Deep respect for male elders, mentors, or spiritual leaders.',
    targetSection: Section.LANGUAGE,
    meta: { word: 'Baba' }
  },
  {
    id: 'vocab-ayọ',
    title: 'Ayọ̀',
    yorubaTitle: 'Joy / Gladness',
    category: 'vocabulary',
    subtext: 'State of communal and individual happiness that flows from harmony.',
    targetSection: Section.LANGUAGE,
    meta: { word: 'Ayọ̀' }
  },

  // --- LANDMARKS ---
  {
    id: 'ile-ife',
    title: 'Ilé-Ifẹ̀',
    yorubaTitle: 'Cradle of Yoruba Civilization',
    category: 'landmark',
    subtext: 'Osun State, Nigeria • Spiritual headquarters and descent point of Odùduwà.',
    targetSection: Section.CULTURE
  },
  {
    id: 'osun-osogbo',
    title: 'Ọ̀ṣun-Ọṣogbo Sacred Grove',
    yorubaTitle: 'UNESCO World Heritage Forest',
    category: 'landmark',
    subtext: 'Osogbo, Osun State • The last of the Yoruba sacred forests and river of goddess Osun.',
    targetSection: Section.CULTURE
  },
  {
    id: 'old-oyo',
    title: 'Old Ọ̀yọ́ Ruins (Ọ̀yọ́-Ilé)',
    yorubaTitle: 'Imperial Capital of Oyo Empire',
    category: 'landmark',
    subtext: 'Oyo State / Kwara Border • Sovereign administrative logic and thunder-aligned justice.',
    targetSection: Section.CULTURE
  },
  {
    id: 'olumo-rock',
    title: 'Olúmo Rock',
    yorubaTitle: 'Mountain Fortress of Abeokuta',
    category: 'landmark',
    subtext: 'Abeokuta, Ogun State • Granitic outcropping and sanctuary during inter-tribal wars.',
    targetSection: Section.CULTURE
  },
  {
    id: 'idanre-hills',
    title: 'Idanre Hills (Òkè Idanre)',
    yorubaTitle: 'Sacred Hill Settlement',
    category: 'landmark',
    subtext: 'Idanre, Ondo State • Steep dome hills housing a medieval mountain city of 682 steps.',
    targetSection: Section.CULTURE
  },
  {
    id: 'casa-branca',
    title: 'Terreiro Casa Branca (Ilê Axé Iyá Nassô Oká)',
    yorubaTitle: 'Afro-Brazilian Candomblé Temple',
    category: 'landmark',
    subtext: 'Salvador da Bahia, Brazil • Oldest Candomblé temple maintaining uninterrupted Yoruba liturgies.',
    targetSection: Section.CULTURE
  },
  {
    id: 'regla-temple',
    title: 'Guanabacoa & Regla Shrines',
    yorubaTitle: 'Cuban Santería (Regla de Ocha) Epicenter',
    category: 'landmark',
    subtext: 'Havana, Cuba • Preserved the Lucumí dialect and sacred Batá drum vaults.',
    targetSection: Section.CULTURE
  },
  {
    id: 'oyotunji-village',
    title: 'Oyotunji African Village',
    yorubaTitle: 'Sovereign Yoruba Village in USA',
    category: 'landmark',
    subtext: 'Sheldon, South Carolina, USA • Intentional cultural enclave founded by Oba Adefunmi I.',
    targetSection: Section.CULTURE
  },

  // --- ARTICLES ---
  {
    id: 'article-art',
    title: 'Art & Sculpture Archives',
    yorubaTitle: 'Àwọn Ohun Ìṣẹ̀ǹbáyé',
    category: 'article',
    subtext: 'Deep historical exploration of classic Yoruba copper alloy, wood carvings, and terra-cotta.',
    targetSection: Section.CULTURE
  },
  {
    id: 'article-music',
    title: 'Music & Rhythm Archives',
    yorubaTitle: 'Orin àti Ìlù',
    category: 'article',
    subtext: 'Journey through the sacred Bata, Dundun, and Gangan drum dynamics and praise poetry (Oríkì).',
    targetSection: Section.CULTURE
  },
  {
    id: 'article-folklore',
    title: 'Folklore & Orature Archives',
    yorubaTitle: 'Àlọ́ àti Ìtàn',
    category: 'article',
    subtext: 'Collection of philosophical allegories, animal fables, and ancestral lineage tales.',
    targetSection: Section.CULTURE
  },

  // --- DIGITAL ARCHIVES ---
  {
    id: 'archive-ori-olokun',
    title: 'Bronze Head of Ife (Ori Olokun)',
    yorubaTitle: 'Orí Olókun',
    category: 'archive',
    subtext: '12th-14th Century CE • Classic naturalistic casting representing a sovereign Oni.',
    targetSection: Section.CULTURE
  },
  {
    id: 'archive-beaded-crown',
    title: 'Sacred Beaded Crown (Ade Nla)',
    yorubaTitle: 'Adé Ńlá (Ade Oba)',
    category: 'archive',
    subtext: 'Glass seed beads and dense veil shielding the sovereign’s ancestral gaze.',
    targetSection: Section.CULTURE
  },
  {
    id: 'archive-bata-drum',
    title: 'Sango Bata Drum Set',
    yorubaTitle: 'Ìlù Batá Sàngó',
    category: 'archive',
    subtext: 'Hardwood and treated goat skin non-verbal tone language transmitter.',
    targetSection: Section.CULTURE
  },
  {
    id: 'archive-ivory-mask',
    title: 'Ivory Pendant Mask of Queen Idia',
    yorubaTitle: 'Iboji Iyoba Idia',
    category: 'archive',
    subtext: '16th Century CE • Exquisite maternal portrait carving signifying deep diplomacy.',
    targetSection: Section.CULTURE
  },
  {
    id: 'archive-treaty-kiriji',
    title: 'Treaty of Peace (Kiriji War)',
    yorubaTitle: 'Ìwé Àdéhùn Àlàáfíà (Kiriji)',
    category: 'archive',
    subtext: '1886 • Parchment treaty ending the historic long-drawn civil wars.',
    targetSection: Section.CULTURE
  },
  {
    id: 'archive-grammar-ms',
    title: 'Yoruba Grammar Manuscripts',
    yorubaTitle: 'Àkọsílẹ̀ Èdè Yorùbá fún Gbogbo Ènìyàn',
    category: 'archive',
    subtext: '1843-1852 • Hand-written codex establishing standardized Yoruba orthography.',
    targetSection: Section.CULTURE
  },
  {
    id: 'archive-candomble-ledger',
    title: 'Casa Branca Sisterhood Ledger',
    yorubaTitle: 'Ìwé Ẹgbẹ́ Ìyá Nassô',
    category: 'archive',
    subtext: '1830s • Documenting Yoruba liturgy reconstruction in Bahia, Brazil.',
    targetSection: Section.CULTURE
  },
  {
    id: 'archive-bible-translation',
    title: 'First Yoruba Complete Bible',
    yorubaTitle: 'Bíbélì Mímọ́ Àkọ́kọ́',
    category: 'archive',
    subtext: '1884 • Monumental translation preserving traditional poetic linguistic metaphors.',
    targetSection: Section.CULTURE
  },

  // --- CULTURAL CALENDAR ---
  {
    id: 'calendar-oduduwa',
    title: 'Odùduwà Remembrance Day',
    yorubaName: 'Ìrántí Progenitor Odùduwà',
    category: 'calendar',
    subtext: 'January 10-12 • Ile-Ife • Traditional drumming (Gbèdu) and ancestor storytelling.',
    targetSection: Section.DASHBOARD
  },
  {
    id: 'calendar-eyo',
    title: 'Ẹ̀yọ̀ Festival',
    yorubaName: 'Agorò Ẹ̀yọ̀',
    category: 'calendar',
    subtext: 'Mid-May • Lagos Island • Majestic white-clad processional pageantry.',
    targetSection: Section.DASHBOARD
  },
  {
    id: 'calendar-ifa',
    title: 'Ifá Traditional Council & Oracle Congress',
    yorubaName: 'Àpéjọpọ̀ Ifá Àgbáyé',
    category: 'calendar',
    subtext: 'June 4-8 • Ado-Ekiti • UNESCO-inscribed oral literature & Odu recitation.',
    targetSection: Section.DASHBOARD
  },
  {
    id: 'calendar-osun',
    title: 'Ọ̀ṣun-Òṣogbo Sacred Festival',
    yorubaName: 'Ọdún Ọ̀ṣun Òṣogbo',
    category: 'calendar',
    subtext: 'August 14-25 • Osun Sacred Grove • Sacred virgin calabash bearer (Arugba) procession.',
    targetSection: Section.DASHBOARD
  },
  {
    id: 'calendar-ogun',
    title: 'Ògún Festival of Iron & Technology',
    yorubaName: 'Ọdún Ìṣeṣe Ògún',
    category: 'calendar',
    subtext: 'August 28-30 • Ondo Town • Dedication to safety, tool craftsmanship, and innovation.',
    targetSection: Section.DASHBOARD
  },
  {
    id: 'calendar-shango',
    title: 'World Sàngó Festival',
    yorubaName: 'Ọdún Sàngó Àgbáyé',
    category: 'calendar',
    subtext: 'August 18-27 • Oyo Palace • Fire-breathing routines and royal Bata drumming.',
    targetSection: Section.DASHBOARD
  },
  {
    id: 'calendar-yam',
    title: 'New Yam Festival',
    yorubaName: 'Ọdún Ìjẹṣu',
    category: 'calendar',
    subtext: 'September 10-15 • Ekiti/Ondo • Agricultural thanksgiving for the king of crops.',
    targetSection: Section.DASHBOARD
  },
  {
    id: 'calendar-oya',
    title: 'Ọ̀ya-Osun Riverine Festival',
    yorubaName: 'Ọdún Ọ̀ya Ira',
    category: 'calendar',
    subtext: 'October 12-14 • Ira, Kwara State • Honoring feminine power and wind ecology.',
    targetSection: Section.DASHBOARD
  },
  {
    id: 'calendar-egungun',
    title: 'Ìràwọ̀ World Ancestors Remembrance',
    yorubaName: 'Ìrántí Àwọn Baba Ńlá',
    category: 'calendar',
    subtext: 'November 20-23 • Global Diaspora • Lineage ancestry, family trees, and libations.',
    targetSection: Section.DASHBOARD
  }
];

interface HeaderSearchProps {
  setActiveSection: (section: Section) => void;
}

const HeaderSearch: React.FC<HeaderSearchProps> = ({ setActiveSection }) => {
  const toast = useToast();
  const { lang, toggleLang, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  // Filter search database
  const filteredResults = query.trim() === '' 
    ? [] 
    : SEARCH_DATABASE.filter(item => {
        const q = query.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          (item.yorubaTitle && item.yorubaTitle.toLowerCase().includes(q)) ||
          item.subtext.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }).slice(0, 8); // limit to 8 quick results

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (item: SearchResultItem) => {
    // Navigate section first
    setActiveSection(item.targetSection);
    
    // Create and dispatch the custom event
    const eventDetail = item.category === 'vocabulary' 
      ? { type: 'vocabulary', word: item.meta?.word }
      : item.category === 'landmark'
      ? { type: 'landmark', id: item.id }
      : item.category === 'article'
      ? { type: 'article', id: item.id }
      : item.category === 'archive'
      ? { type: 'archive', id: item.id }
      : { type: 'calendar', id: item.id.replace('calendar-', '') }; // Event ID

    // Dispatch custom select event for components to listen
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('ooduaverse-search-select', { detail: eventDetail }));
    }, 50);

    // Show toast feedback
    toast.success(`Navigating to ${item.title}...`, 'Àṣàyàn (Selected)');

    // Clear and close
    setQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || filteredResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => (prev + 1) % filteredResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => (prev - 1 + filteredResults.length) % filteredResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < filteredResults.length) {
        handleSelect(filteredResults[activeIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const getCategoryEmoji = (category: string) => {
    switch (category) {
      case 'vocabulary': return '📖';
      case 'landmark': return '🗺️';
      case 'article': return '📜';
      case 'calendar': return '📅';
      case 'archive': return '🏛️';
      default: return '🔍';
    }
  };

  const getCategoryLabel = (category: string) => {
    return t(`search.category.${category}`, category);
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-xs sm:max-w-md" id="header-global-search">
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-theme-secondary">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.637 10.637z" />
          </svg>
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={t('search.placeholder', 'Search vocabulary, shrines, archives...')}
          className="w-full pl-9 pr-32 py-2 bg-theme-card/60 hover:bg-theme-card border border-theme-border rounded-xl text-sm text-theme-primary placeholder-theme-secondary/70 focus:outline-none focus:ring-1 focus:ring-amber-500/50 focus:border-amber-500/60 transition-all duration-300"
        />
        <div className="absolute inset-y-0 right-0 pr-2 flex items-center gap-1.5">
          {/* Quick NG / YO Translation Switcher Pill */}
          <button
            type="button"
            onClick={toggleLang}
            className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold transition-all duration-300 flex items-center gap-1 border cursor-pointer ${
              lang === 'YO'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm'
                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
            }`}
            title={lang === 'YO' ? 'Language: Yorùbá (Default). Click to switch to English (NG)' : 'Language: English (NG). Click to switch to Yorùbá (YO)'}
          >
            <span>{lang === 'YO' ? '🟢 YO' : '🇳🇬 NG'}</span>
          </button>

          {query && (
            <button
              onClick={() => {
                setQuery('');
                setActiveIndex(-1);
              }}
              className="text-theme-secondary hover:text-theme-primary p-1 rounded-lg"
              title="Clear search"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
          <VoiceSearchButton
            onResult={(spokenText) => {
              setQuery(spokenText);
              setIsOpen(true);
              setActiveIndex(-1);
            }}
            size="sm"
          />
        </div>
      </div>

      {/* Search results dropdown panel */}
      {isOpen && query.trim() !== '' && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-theme-sidebar border border-theme-border rounded-xl shadow-2xl overflow-hidden z-50 backdrop-blur-xl animate-fade-in max-h-96 overflow-y-auto">
          {filteredResults.length === 0 ? (
            <div className="p-4 text-center text-xs text-theme-secondary italic">
              {t('search.no_results', 'No results found for')} "{query}"
            </div>
          ) : (
            <div className="divide-y divide-theme-border/30">
              <div className="p-2 text-[10px] font-bold text-amber-500 uppercase tracking-widest font-mono bg-theme-main/20 flex items-center justify-between">
                <span>{t('search.title', 'Ooduaverse Knowledge Index')}</span>
                <span className="text-[9px] text-emerald-400">[{lang === 'YO' ? 'Èdè Yorùbá (YO)' : 'English (NG)'}]</span>
              </div>
              {filteredResults.map((item, idx) => {
                const isFocused = idx === activeIndex;
                const displayTitle = lang === 'YO' && item.yorubaName ? item.yorubaName : item.title;
                const secondaryTitle = lang === 'YO' ? item.title : item.yorubaTitle;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`p-3 cursor-pointer text-left transition-all duration-200 flex items-start gap-3 relative ${
                      isFocused 
                        ? 'bg-theme-card border-l-2 border-amber-500' 
                        : 'hover:bg-theme-card/40'
                    }`}
                  >
                    <span className="text-lg pt-0.5" role="img" aria-label={item.category}>
                      {getCategoryEmoji(item.category)}
                    </span>
                    <div className="space-y-0.5 flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-theme-primary truncate">
                          {displayTitle}
                        </h4>
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded-full border border-theme-border bg-theme-main/50 text-theme-secondary uppercase shrink-0">
                          {getCategoryLabel(item.category)}
                        </span>
                      </div>
                      {secondaryTitle && (
                        <p className="text-xs font-semibold text-amber-500/80 italic font-mono">
                          {secondaryTitle}
                        </p>
                      )}
                      <p className="text-xs text-theme-secondary line-clamp-1">
                        {item.subtext}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default HeaderSearch;
