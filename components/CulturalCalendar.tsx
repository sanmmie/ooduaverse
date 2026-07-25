import React, { useState, useEffect } from 'react';
import { useToast } from './Toast';

interface CalendarEvent {
  id: string;
  name: string;
  yorubaName: string;
  category: 'festival' | 'harvest' | 'commemoration' | 'spiritual';
  month: number; // 1 to 12
  monthYoruba: string;
  dayRange: string;
  epicenter: string;
  deity?: string;
  summary: string;
  significance: string;
  tradition: string;
}

const YORUBA_MONTHS = [
  { num: 1, name: 'Ṣẹ́rẹ́', english: 'January', meaning: 'The clearing of fields and preparation' },
  { num: 2, name: 'Èrèlé', english: 'February', meaning: 'Dry season, light harvest' },
  { num: 3, name: 'Ẹrẹ̀nà', english: 'March', meaning: 'The onset of the early rain' },
  { num: 4, name: 'Igbe', english: 'April', meaning: 'Sowing seeds in the moist soil' },
  { num: 5, name: 'Èbìbí', english: 'May', meaning: 'Growing season of crops' },
  { num: 6, name: 'Òkúdu', english: 'June', meaning: 'The dense rainy season' },
  { num: 7, name: 'Agẹmọ', english: 'July', meaning: 'Weeding and tending the crops' },
  { num: 8, name: 'Ògún', english: 'August', meaning: 'Harvest of first crops & honoring tools' },
  { num: 9, name: 'Owewe', english: 'September', meaning: 'Abundance of mature crops' },
  { num: 10, name: 'Ọ̀wàrà', english: 'October', meaning: 'The transition to dry breeze' },
  { num: 11, name: 'Bélú', english: 'November', meaning: 'Ancestral memories and storage' },
  { num: 12, name: 'Ọ̀pẹ̀', english: 'December', meaning: 'Gratitude, palms, and end of year cycle' }
];

const CULTURAL_EVENTS: CalendarEvent[] = [
  {
    id: 'oduduwa',
    name: 'Odùduwà Remembrance Day',
    yorubaName: 'Ìrántí Progenitor Odùduwà',
    category: 'commemoration',
    month: 1,
    monthYoruba: 'Ṣẹ́rẹ́',
    dayRange: 'January 10 - 12',
    epicenter: 'Ile-Ife, Osun State',
    summary: 'A sacred national commemoration honoring Odùduwà, the mystical progenitor and ancestor of the Yorùbá race.',
    significance: 'Regional unification, deep introspection on lineage history, and reaffirming the spiritual centrality of Ile-Ife.',
    tradition: 'Traditional drumming (Gbèdu), historic storytelling by the palace griots (Arokin), and prayers for the global diaspora.'
  },
  {
    id: 'eyo',
    name: 'Ẹ̀yọ̀ Festival',
    yorubaName: 'Agorò Ẹ̀yọ̀',
    category: 'festival',
    month: 5,
    monthYoruba: 'Èbìbí',
    dayRange: 'Mid-May (Variable)',
    epicenter: 'Lagos Island (Isale Eko)',
    summary: 'A magnificent, historic carnival of Lagos celebrating the transition and memories of prominent departed elders.',
    significance: 'Ancestral reverence, city protection rites, and showcasing the classic royal pageantry of Lagos.',
    tradition: 'Thousands of dancers clad in pure white robes, wearing wide-brimmed hats (Aregba) and brandishing sacred staffs (Opambata).'
  },
  {
    id: 'ifa',
    name: 'Ifá Traditional Council & Oracle Congress',
    yorubaName: 'Àpéjọpọ̀ Ifá Àgbáyé',
    category: 'spiritual',
    month: 6,
    monthYoruba: 'Òkúdu',
    dayRange: 'June 4 - 8',
    epicenter: 'Ado-Ekiti & Ile-Ife',
    summary: 'The global gathering of Babalawos, Iyanifas, and traditional philosophers to consult the sacred Ifá corpus.',
    significance: 'Preservation of the UNESCO-inscribed oral literature of Ifá, forecasting collective wisdom, and communal guidance.',
    tradition: 'Chanting of sacred Odu, presentation of herbal wisdom, historical recitations, and international diaspora symposiums.'
  },
  {
    id: 'osun',
    name: 'Ọ̀ṣun-Òṣogbo Sacred Festival',
    yorubaName: 'Ọdún Ọ̀ṣun Òṣogbo',
    category: 'festival',
    month: 8,
    monthYoruba: 'Ògún',
    dayRange: 'August 14 - 25',
    epicenter: 'Osun Sacred Grove, Osogbo',
    deity: 'Ọ̀ṣun (Goddess of fertility, water, love, and sweet diplomacy)',
    summary: 'The legendary, two-week world heritage festival at the sacred forest riverbanks of Osun.',
    significance: 'Renewing the primordial treaty of peace and abundance between the founder of Osogbo and the river goddess Osun.',
    tradition: 'The procession of the sacred virgin calabash bearer (Arugba), cleansing of the palace, and spiritual bathing in the Osun river.'
  },
  {
    id: 'ogun',
    name: 'Ògún Festival of Iron & Technology',
    yorubaName: 'Ọdún Ìṣeṣe Ògún',
    category: 'festival',
    month: 8,
    monthYoruba: 'Ògún',
    dayRange: 'August 28 - 30',
    epicenter: 'Ondo Town & Ire-Ekiti',
    deity: 'Ògún (Deity of iron, blacksmithing, engineering, and pathfinding)',
    summary: 'A powerful, high-energy commemoration dedicated to technological tools, safety, and innovation pioneers.',
    significance: 'Honoring workers of metallic industries (drivers, smiths, computer engineers) and committing to constructive progress.',
    tradition: 'Parading sacred iron rods, symbolic oil and libation pourings, and heavy ancestral drumming on Gangan and Dundun.'
  },
  {
    id: 'shango',
    name: 'World Sàngó Festival',
    yorubaName: 'Ọdún Sàngó Àgbáyé',
    category: 'festival',
    month: 8,
    monthYoruba: 'Ògún',
    dayRange: 'August 18 - 27',
    epicenter: 'Oyo Palace, Oyo State',
    deity: 'Sàngó (Third Alaafin of Oyo, deity of justice, lightning, and electrical power)',
    summary: 'A breathtaking cultural showcase demonstrating the authority (Àṣẹ), cosmic lightning, and justice system of Oyo.',
    significance: 'Reconnecting with ancient sovereign legal codes, celebrating lightning/energy science, and monarchical pride.',
    tradition: 'Mesmerizing fire-breathing performances, royal Bata drumming, and spectacular dance routines by possessed initiates.'
  },
  {
    id: 'yam',
    name: 'New Yam Festival',
    yorubaName: 'Ọdún Ìjẹṣu',
    category: 'harvest',
    month: 9,
    monthYoruba: 'Owewe',
    dayRange: 'September 10 - 15',
    epicenter: 'Ekiti, Ondo, & Egba Regions',
    summary: 'The grand agricultural thanksgiving celebrating the first harvest of the king of crops: Yam (Iṣu).',
    significance: 'Acknowledge the bounty of the Mother Soil (Ilẹ̀), honoring local farmers, and prohibiting premature consumption.',
    tradition: 'Slicing the roasted yams, offering pure palm oil, preparing pounded yam (Iyan) for mass feasts, and wrestling competitions.'
  },
  {
    id: 'oya',
    name: 'Ọ̀ya-Osun Riverine Festival',
    yorubaName: 'Ọdún Ọ̀ya Ira',
    category: 'festival',
    month: 10,
    monthYoruba: 'Ọ̀wàrà',
    dayRange: 'October 12 - 14',
    epicenter: 'Ira, Kwara State',
    deity: 'Ọ̀ya (Goddess of the river Niger, winds, and fierce protection)',
    summary: 'Celebrating the legacy of Oya, the powerful female warrior queen and guardian of cosmic transformation.',
    significance: 'Honoring feminine strength, trade protection, wind ecology, and ancestral valor.',
    tradition: 'Procession of white and red flags, traditional female chants (Ẹ̀gè), and distribution of harvest crops.'
  },
  {
    id: 'egungun',
    name: 'Ìràwọ̀ World Ancestors Remembrance',
    yorubaName: 'Ìrántí Àwọn Baba Ńlá',
    category: 'commemoration',
    month: 11,
    monthYoruba: 'Bélú',
    dayRange: 'November 20 - 23',
    epicenter: 'Global Diaspora / Oyo State',
    summary: 'A reflective global period dedicated to meditating on lineage ancestry, genealogy, and family roots.',
    significance: 'Strengthening the bond between the living world (Aye) and the spiritual home of the elders (Orun).',
    tradition: 'Pouring clear water libations, drafting family trees, and private spiritual communion with lineage names.'
  }
];

const CulturalCalendar: React.FC = () => {
  const toast = useToast();
  
  // States
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1); // Default to current month
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [selectedEventId, setSelectedEventId] = useState<string | null>('osun'); // Default highlighted event
  const [journeyList, setJourneyList] = useState<string[]>(() => {
    const saved = localStorage.getItem('ooduaverse_calendar_journey');
    return saved ? JSON.parse(saved) : [];
  });
  const [isCalendarLoading, setIsCalendarLoading] = useState(false);

  // Trigger brief celestial alignment transition
  useEffect(() => {
    setIsCalendarLoading(true);
    const timer = setTimeout(() => {
      setIsCalendarLoading(false);
    }, 600);
    return () => clearTimeout(timer);
  }, [selectedMonth, filterCategory]);

  // Global search listener for calendar events
  useEffect(() => {
    const handleGlobalSelect = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail && customEvent.detail.type === 'calendar') {
        const eventId = customEvent.detail.id;
        const matched = CULTURAL_EVENTS.find(event => event.id === eventId);
        if (matched) {
          setSelectedMonth(matched.month);
          setSelectedEventId(matched.id);
          setFilterCategory('all');
          // Scroll smoothly to calendar
          setTimeout(() => {
            const el = document.getElementById('yoruba-cultural-calendar-section');
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }, 100);
        }
      }
    };
    window.addEventListener('ooduaverse-search-select', handleGlobalSelect);
    return () => window.removeEventListener('ooduaverse-search-select', handleGlobalSelect);
  }, []);

  const activeMonthInfo = YORUBA_MONTHS.find(m => m.num === selectedMonth);

  // Filter events
  const filteredEvents = CULTURAL_EVENTS.filter(event => {
    const matchesMonth = event.month === selectedMonth;
    const matchesCategory = filterCategory === 'all' || event.category === filterCategory;
    return matchesMonth && matchesCategory;
  });

  // All events across the year matching current category filter
  const allCategorizedEvents = CULTURAL_EVENTS.filter(event => {
    return filterCategory === 'all' || event.category === filterCategory;
  });

  // Selected event object details
  const activeEvent = CULTURAL_EVENTS.find(e => e.id === selectedEventId) || CULTURAL_EVENTS[0];

  const handleRegisterInterest = (event: CalendarEvent) => {
    let updated: string[];
    const isRegistered = journeyList.includes(event.id);

    if (isRegistered) {
      updated = journeyList.filter(id => id !== event.id);
      toast.info(`You have cancelled your virtual attendance for ${event.name}.`, 'Ìfagbádò (Cancelled)');
    } else {
      updated = [...journeyList, event.id];
      toast.blessing(`Àṣẹ! You are now registered to attend "${event.yorubaName}"! Added to your spiritual ledger.`, 'Ìforúkọsílẹ̀ (Attending)');
    }
    
    setJourneyList(updated);
    localStorage.setItem('ooduaverse_calendar_journey', JSON.stringify(updated));
  };

  const getCategoryBadgeColor = (cat: string) => {
    switch (cat) {
      case 'festival': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'harvest': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'commemoration': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'spiritual': return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div id="yoruba-cultural-calendar-section" className="w-full bg-theme-card border border-theme-border rounded-2xl p-6 sm:p-8 shadow-xl transition-all duration-300 relative overflow-hidden">
      {/* Aesthetic Border Accent */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 via-amber-500 to-rose-500 opacity-60"></div>

      {/* Header and Filter Action Area */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 mb-8 border-b border-theme-border/50 pb-6 relative z-10">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-purple-500/10 border border-purple-500/20 text-purple-400 text-[10px] font-bold rounded uppercase tracking-widest font-mono">
              DeltaOS Temporal Module
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-purple-500 animate-pulse"></span>
          </div>
          <h2 className="text-3xl font-bold font-display text-theme-primary leading-tight tracking-tight">
            Yorùbá Cultural Calendar <span className="font-sans font-normal text-theme-secondary text-2xl">• Kàlẹ́ńdà Àṣà</span>
          </h2>
          <p className="text-sm text-theme-secondary max-w-2xl">
            Explore and synchronise with sacred annual rhythms, technological milestones, and cosmic alignment festivals of Yoruba civilisations.
          </p>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Cycles' },
            { id: 'festival', label: 'Festivals' },
            { id: 'harvest', label: 'Harvest/Agricultural' },
            { id: 'commemoration', label: 'Commemorations' },
            { id: 'spiritual', label: 'Spiritual / Divination' }
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => setFilterCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all duration-300 cursor-pointer ${
                filterCategory === cat.id
                  ? 'bg-theme-accent text-slate-950 border-transparent shadow-md font-bold'
                  : 'bg-theme-main border-theme-border text-theme-secondary hover:text-theme-primary hover:border-theme-accent/30'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Layout containing: Month Carousel (Left), Monthly Events (Middle), Details / Interactive Area (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
        
        {/* COL 1: Month Selector (lg:span-3) */}
        <div className="lg:col-span-3 space-y-4">
          <h3 className="text-xs uppercase font-mono tracking-wider text-amber-500 font-bold mb-2 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5m-9-6h.008v.008H12v-.008zM12 15h.008v.008H12V15zm0 2.25h.008v.008H12v-.008zM9.75 15h.008v.008H9.75V15zm0 2.25h.008v.008H9.75v-.008zM7.5 15h.008v.008H7.5V15zm0 2.25h.008v.008H7.5v-.008zm6.75-4.5h.008v.008h-.008v-.008zm0 2.25h.008v.008h-.008V15zm0 2.25h.008v.008h-.008v-.008zm2.25-4.5h.008v.008H16.5v-.008zm0 2.25h.008v.008H16.5V15z" />
            </svg>
            Select Moon Cycle (Months)
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-1 gap-2 max-h-[420px] overflow-y-auto pr-1">
            {YORUBA_MONTHS.map(m => {
              const hasEventsInFilter = CULTURAL_EVENTS.some(e => e.month === m.num && (filterCategory === 'all' || e.category === filterCategory));
              const isCurrent = m.num === selectedMonth;
              const isActualCalendarMonth = m.num === (new Date().getMonth() + 1);
              
              return (
                <button
                  key={m.num}
                  onClick={() => {
                    setSelectedMonth(m.num);
                    // Automatically highlight first event of selected month
                    const eventsForMonth = CULTURAL_EVENTS.filter(e => e.month === m.num && (filterCategory === 'all' || e.category === filterCategory));
                    if (eventsForMonth.length > 0) {
                      setSelectedEventId(eventsForMonth[0].id);
                    }
                  }}
                  className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition-all duration-300 relative group cursor-pointer ${
                    isCurrent
                      ? 'bg-theme-main border-amber-500/40 text-theme-primary'
                      : 'bg-theme-main/30 border-theme-border text-theme-secondary hover:border-theme-border/80 hover:bg-theme-main/50'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-mono font-bold text-slate-500">{String(m.num).padStart(2, '0')}</span>
                    {isActualCalendarMonth && (
                      <span className="text-[9px] px-1.5 py-0.5 bg-amber-500/20 text-amber-500 rounded font-bold font-mono">
                        Now
                      </span>
                    )}
                    {hasEventsInFilter && !isActualCalendarMonth && (
                      <span className="h-1.5 w-1.5 rounded-full bg-purple-500"></span>
                    )}
                  </div>
                  <span className={`text-sm font-bold font-display ${isCurrent ? 'text-amber-500' : 'text-theme-primary group-hover:text-amber-400'}`}>
                    {m.name}
                  </span>
                  <span className="text-[10px] text-theme-secondary italic">{m.english}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* COL 2: Monthly Events list matching selection (lg:span-4) */}
        <div className="lg:col-span-4 space-y-4 flex flex-col">
          <div className="bg-theme-main/40 p-4 rounded-xl border border-theme-border flex flex-col gap-1.5">
            <span className="text-[10px] uppercase font-mono tracking-widest text-theme-secondary">Current Selection Summary</span>
            <h4 className="text-lg font-bold text-theme-primary font-display flex items-baseline gap-2">
              {activeMonthInfo?.name} <span className="text-xs font-sans font-normal text-theme-secondary">({activeMonthInfo?.english})</span>
            </h4>
            <p className="text-xs text-theme-secondary leading-relaxed italic border-l-2 border-amber-500/50 pl-2">
              "{activeMonthInfo?.meaning}"
            </p>
          </div>

          <div className="flex-1 space-y-3 min-h-[250px]">
            <h3 className="text-xs uppercase font-mono tracking-wider text-theme-secondary font-bold flex items-center gap-1.5">
              <span>Events in This Cycle ({filteredEvents.length})</span>
            </h3>

            {isCalendarLoading ? (
              <div className="space-y-3 animate-pulse">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div
                    key={`skeleton-event-${i}`}
                    className="p-4 rounded-xl border border-theme-border/50 bg-theme-main/10 text-left relative overflow-hidden"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="h-4 bg-theme-main/60 rounded-full w-16"></div>
                        <div className="h-3 bg-theme-main/60 rounded w-12"></div>
                      </div>
                      <div className="h-5 bg-theme-main/60 rounded w-3/4"></div>
                      <div className="space-y-1">
                        <div className="h-3 bg-theme-main/40 rounded w-full"></div>
                        <div className="h-3 bg-theme-main/40 rounded w-5/6"></div>
                      </div>
                      <div className="h-3 bg-theme-main/50 rounded w-1/3 pt-1"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center border border-dashed border-theme-border rounded-xl p-8 text-center h-[250px] bg-theme-main/10">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-10 h-10 text-slate-600 mb-2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
                <p className="text-sm font-medium text-theme-secondary">No events matching filters in {activeMonthInfo?.english}.</p>
                <button
                  onClick={() => setFilterCategory('all')}
                  className="mt-3 text-xs font-semibold text-amber-500 hover:underline cursor-pointer"
                >
                  Clear Category Filter
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredEvents.map(event => {
                  const isSelected = selectedEventId === event.id;
                  const hasJoined = journeyList.includes(event.id);
                  return (
                    <div
                      key={event.id}
                      onClick={() => setSelectedEventId(event.id)}
                      className={`p-4 rounded-xl border transition-all duration-300 cursor-pointer text-left relative overflow-hidden group ${
                        isSelected 
                          ? 'bg-theme-main border-amber-500/60 shadow-lg' 
                          : 'bg-theme-main/20 border-theme-border/60 hover:border-theme-border hover:bg-theme-main/40'
                      }`}
                    >
                      {hasJoined && (
                        <div className="absolute top-0 right-0 p-1.5 bg-purple-500 text-slate-950 rounded-bl-lg font-bold text-[8px] font-mono tracking-widest uppercase">
                          Registered
                        </div>
                      )}
                      
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className={`text-[9px] px-2 py-0.5 rounded-full border ${getCategoryBadgeColor(event.category)}`}>
                            {event.category}
                          </span>
                          <span className="text-[10px] text-theme-secondary font-mono">{event.dayRange}</span>
                        </div>

                        <h4 className={`text-base font-bold transition-colors ${isSelected ? 'text-amber-500' : 'text-theme-primary group-hover:text-amber-400'}`}>
                          {event.name}
                        </h4>
                        
                        <p className="text-xs text-theme-secondary line-clamp-2">
                          {event.summary}
                        </p>
                        
                        <div className="text-[10px] flex items-center gap-1.5 text-slate-500 pt-1.5 border-t border-theme-border/20">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3 h-3 text-amber-500/70">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.792 4.5 10.5a7.5 7.5 0 1115 0z" />
                          </svg>
                          <span>{event.epicenter}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Stats Banner / Info */}
          <div className="border border-theme-border/50 bg-theme-main/10 rounded-xl p-3 flex items-center justify-between text-xs text-theme-secondary">
            <span>Starred Commemorations:</span>
            <span className="font-mono font-bold bg-theme-main px-2.5 py-1 border border-theme-border rounded-lg text-theme-primary">
              {journeyList.length} Registered
            </span>
          </div>
        </div>

        {/* COL 3: Detailed Event Highlight Card (lg:span-5) */}
        <div className="lg:col-span-5">
          {isCalendarLoading ? (
            <div className="bg-theme-main rounded-xl border border-theme-border p-6 shadow-xl relative overflow-hidden flex flex-col justify-between h-full space-y-6 animate-pulse">
              <div className="space-y-4">
                {/* Event Header Status */}
                <div className="flex flex-wrap items-center gap-2 justify-between">
                  <div className="h-6 bg-theme-main/60 rounded-lg w-1/3"></div>
                  <div className="h-4 bg-theme-main/60 rounded w-1/4"></div>
                </div>

                {/* Title & Yoruba Name */}
                <div className="space-y-2 pt-2">
                  <div className="h-8 bg-theme-main/60 rounded-lg w-3/4"></div>
                  <div className="h-4 bg-theme-main/60 rounded-md w-1/2"></div>
                </div>

                {/* Presiding Force placeholder */}
                <div className="h-10 bg-theme-main/40 rounded-xl w-full"></div>

                {/* Description sections */}
                <div className="space-y-4 pt-4 border-t border-theme-border/50">
                  <div className="space-y-2">
                    <div className="h-3 bg-theme-main/60 rounded w-1/4"></div>
                    <div className="h-3.5 bg-theme-main/40 rounded w-full"></div>
                    <div className="h-3.5 bg-theme-main/40 rounded w-5/6"></div>
                  </div>

                  <div className="space-y-2">
                    <div className="h-3 bg-theme-main/60 rounded w-1/3"></div>
                    <div className="h-3.5 bg-theme-main/45 rounded w-full"></div>
                    <div className="h-3.5 bg-theme-main/45 rounded w-11/12"></div>
                  </div>

                  <div className="space-y-2">
                    <div className="h-3 bg-theme-main/60 rounded w-1/4"></div>
                    <div className="h-3 bg-theme-main/40 rounded w-4/5"></div>
                  </div>
                </div>
              </div>

              {/* Action Area */}
              <div className="pt-6 border-t border-theme-border/50 flex gap-3">
                <div className="h-11 bg-theme-main/60 rounded-xl flex-1"></div>
                <div className="h-11 bg-theme-main/60 rounded-xl w-12"></div>
              </div>
            </div>
          ) : activeEvent ? (
            <div className="bg-theme-main rounded-xl border border-theme-border p-6 shadow-xl relative overflow-hidden flex flex-col justify-between h-full space-y-6">
              
              {/* Pattern graphic */}
              <div className="absolute top-0 right-0 p-4 opacity-5 text-purple-500 pointer-events-none">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={0.5} stroke="currentColor" className="w-64 h-64">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-.778.099-1.533.284-2.253" />
                </svg>
              </div>

              <div className="space-y-4">
                {/* Event Header Status */}
                <div className="flex flex-wrap items-center gap-2 justify-between">
                  <span className={`text-[10px] uppercase font-mono tracking-wider font-bold px-3 py-1 rounded-lg border ${getCategoryBadgeColor(activeEvent.category)}`}>
                    {activeEvent.category} • {activeEvent.monthYoruba} ({activeEvent.dayRange})
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-theme-secondary">
                    <span className="font-mono text-amber-500 font-bold">Epicenter:</span>
                    <span>{activeEvent.epicenter}</span>
                  </div>
                </div>

                {/* Title & Yoruba Name */}
                <div className="space-y-1">
                  <h3 className="text-2xl sm:text-3xl font-bold font-display text-theme-primary leading-tight">
                    {activeEvent.name}
                  </h3>
                  <p className="text-sm font-semibold text-amber-500 font-mono italic">
                    {activeEvent.yorubaName}
                  </p>
                </div>

                {activeEvent.deity && (
                  <div className="p-3 bg-amber-500/[0.03] border border-amber-500/20 rounded-xl flex items-center gap-2.5 text-xs">
                    <span className="font-bold text-amber-500 uppercase font-mono">Presiding Force:</span>
                    <span className="text-theme-primary font-medium">{activeEvent.deity}</span>
                  </div>
                )}

                {/* Description sections */}
                <div className="space-y-4 pt-4 border-t border-theme-border/50">
                  <div className="space-y-1">
                    <h5 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">Summary & Overview</h5>
                    <p className="text-sm text-theme-secondary leading-relaxed">
                      {activeEvent.summary}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <h5 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">Philosophical Significance</h5>
                    <p className="text-sm text-theme-primary font-medium leading-relaxed">
                      {activeEvent.significance}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <h5 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider font-mono">Key Rituals & Traditions</h5>
                    <p className="text-xs text-theme-secondary leading-relaxed">
                      {activeEvent.tradition}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Area */}
              <div className="pt-6 border-t border-theme-border/50 flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => handleRegisterInterest(activeEvent)}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold text-sm transition-all duration-300 cursor-pointer ${
                    journeyList.includes(activeEvent.id)
                      ? 'bg-purple-600 text-white hover:bg-purple-500 font-bold shadow-lg shadow-purple-500/10'
                      : 'bg-theme-accent text-slate-950 hover:bg-theme-accent/80 font-bold'
                  }`}
                >
                  {journeyList.includes(activeEvent.id) ? (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                      <span>Registered (Cancel)</span>
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Add to My Journey Ledger</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => {
                    const shareText = `Explore the ${activeEvent.name} (${activeEvent.yorubaName}) celebrating at ${activeEvent.epicenter} via OoduaVerse!`;
                    navigator.clipboard.writeText(shareText);
                    toast.success('Event itinerary details copied to clipboard!', 'Àṣà Shared');
                  }}
                  className="px-4 py-3 bg-theme-main hover:bg-theme-card text-theme-secondary hover:text-theme-primary border border-theme-border hover:border-theme-accent/30 rounded-xl text-sm font-semibold transition-all duration-300 cursor-pointer"
                  title="Share Event Information"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186l5.574-2.888m0 5.776l-5.574-2.888m0 0a2.25 2.25 0 102.186 0m2.186 2.186a2.25 2.25 0 102.186 0m-2.186-2.186a2.25 2.25 0 102.186 0" />
                  </svg>
                </button>
              </div>

            </div>
          ) : (
            <div className="flex flex-col items-center justify-center border border-dashed border-theme-border rounded-xl p-8 text-center h-full min-h-[300px] bg-theme-main/10">
              <p className="text-sm text-theme-secondary">Select an event to view full spiritual and cultural significance.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default CulturalCalendar;
