import React from 'react';

export interface CulturalMotif {
  id: string;
  name: string;
  meaning: string;
  description: string;
  colorClass: string;
  bgColor: string;
  render: (className?: string) => React.ReactNode;
}

export const CULTURAL_MOTIFS: CulturalMotif[] = [
  {
    id: 'olokun',
    name: 'Ori Olokun',
    meaning: 'Wisdom & Wealth',
    description: 'The ancient bronze head of Olokun, representing supreme oceanic wisdom, royalty, and historical greatness.',
    colorClass: 'text-amber-400',
    bgColor: 'bg-amber-950/40 border-amber-500/30',
    render: (className = 'w-10 h-10') => (
      <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Background Circle */}
        <circle cx="50" cy="50" r="45" fill="#1e1b4b" stroke="#eab308" strokeWidth="2" />
        {/* Crown/Hair Top */}
        <path d="M40 25 C45 15, 55 15, 60 25 L65 35 L35 35 Z" fill="#eab308" />
        <circle cx="50" cy="18" r="4" fill="#fbbf24" />
        {/* Face Structure */}
        <path d="M35 35 C35 35, 32 60, 50 78 C68 60, 65 35, 65 35 Z" fill="#b45309" stroke="#eab308" strokeWidth="2" />
        {/* Olokun striations (Yoruba vertical lines) */}
        <line x1="42" y1="38" x2="42" y2="65" stroke="#78350f" strokeWidth="1" />
        <line x1="46" y1="38" x2="46" y2="70" stroke="#78350f" strokeWidth="1" />
        <line x1="50" y1="38" x2="50" y2="72" stroke="#78350f" strokeWidth="1" />
        <line x1="54" y1="38" x2="54" y2="70" stroke="#78350f" strokeWidth="1" />
        <line x1="58" y1="38" x2="58" y2="65" stroke="#78350f" strokeWidth="1" />
        {/* Eyes */}
        <ellipse cx="44" cy="48" rx="4" ry="2.5" fill="#fef08a" stroke="#78350f" strokeWidth="1.5" />
        <ellipse cx="56" cy="48" rx="4" ry="2.5" fill="#fef08a" stroke="#78350f" strokeWidth="1.5" />
        <circle cx="44" cy="48" r="1.5" fill="#1e1b4b" />
        <circle cx="56" cy="48" r="1.5" fill="#1e1b4b" />
        {/* Nose */}
        <path d="M50 46 L47 58 L53 58 Z" fill="#78350f" />
        {/* Lips */}
        <path d="M44 64 Q50 68, 56 64 Q50 60, 44 64 Z" fill="#9a3412" stroke="#eab308" strokeWidth="1" />
        {/* Ears */}
        <path d="M35 45 C32 45, 32 55, 35 55 Z" fill="#78350f" stroke="#eab308" strokeWidth="1" />
        <path d="M65 45 C68 45, 68 55, 65 55 Z" fill="#78350f" stroke="#eab308" strokeWidth="1" />
      </svg>
    )
  },
  {
    id: 'shango',
    name: 'Ọ̀ṣẹ́ Sàngó',
    meaning: 'Justice & Power',
    description: 'The double-headed axe of Shango, representing electricity, active fire, divine justice, and protection.',
    colorClass: 'text-red-500',
    bgColor: 'bg-red-950/40 border-red-500/30',
    render: (className = 'w-10 h-10') => (
      <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Background Circle */}
        <circle cx="50" cy="50" r="45" fill="#450a0a" stroke="#ef4444" strokeWidth="2" />
        {/* Handle */}
        <rect x="47" y="15" width="6" height="70" rx="3" fill="#b45309" stroke="#f87171" strokeWidth="1" />
        {/* Shango Double Blades */}
        <path d="M47 35 C35 32, 20 20, 22 45 C23 60, 38 48, 47 45 Z" fill="#ef4444" stroke="#f87171" strokeWidth="2" />
        <path d="M53 35 C65 32, 80 20, 78 45 C77 60, 62 48, 53 45 Z" fill="#ef4444" stroke="#f87171" strokeWidth="2" />
        {/* Handle wrap details */}
        <line x1="47" y1="55" x2="53" y2="55" stroke="#fef08a" strokeWidth="2" />
        <line x1="47" y1="65" x2="53" y2="65" stroke="#fef08a" strokeWidth="2" />
        <line x1="47" y1="75" x2="53" y2="75" stroke="#fef08a" strokeWidth="2" />
        {/* Lightning Spark Emblem */}
        <path d="M50 22 L46 32 L51 32 L47 42 L55 30 L50 30 Z" fill="#fef08a" />
      </svg>
    )
  },
  {
    id: 'gangan',
    name: 'Ìlù Gángan',
    meaning: 'Expression & Voice',
    description: 'The Talking Drum, representing communication, deep oral poetry, and community rhythm.',
    colorClass: 'text-emerald-400',
    bgColor: 'bg-emerald-950/40 border-emerald-500/30',
    render: (className = 'w-10 h-10') => (
      <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Background Circle */}
        <circle cx="50" cy="50" r="45" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
        {/* Gangan Body */}
        <path d="M30 30 C42 34, 42 66, 30 70 L70 70 C58 66, 58 34, 70 30 Z" fill="#d97706" stroke="#34d399" strokeWidth="2" />
        {/* Top and Bottom drum heads */}
        <ellipse cx="50" cy="30" rx="20" ry="5" fill="#fef08a" stroke="#34d399" strokeWidth="1.5" />
        <ellipse cx="50" cy="70" rx="20" ry="5" fill="#fef08a" stroke="#34d399" strokeWidth="1.5" />
        {/* Leather tension cords */}
        <line x1="32" y1="33" x2="32" y2="67" stroke="#fbbf24" strokeWidth="1.5" />
        <line x1="38" y1="34" x2="44" y2="66" stroke="#fbbf24" strokeWidth="1.5" />
        <line x1="44" y1="34" x2="52" y2="66" stroke="#fbbf24" strokeWidth="1.5" />
        <line x1="50" y1="35" x2="50" y2="65" stroke="#fbbf24" strokeWidth="1.5" />
        <line x1="56" y1="34" x2="48" y2="66" stroke="#fbbf24" strokeWidth="1.5" />
        <line x1="62" y1="34" x2="56" y2="66" stroke="#fbbf24" strokeWidth="1.5" />
        <line x1="68" y1="33" x2="68" y2="67" stroke="#fbbf24" strokeWidth="1.5" />
        {/* Curved Drum Stick (Konga/Gangan Beater) */}
        <path d="M22 65 C20 45, 35 35, 45 38" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" fill="none" />
        <circle cx="45" cy="38" r="4" fill="#b45309" />
      </svg>
    )
  },
  {
    id: 'adire',
    name: 'Adire Pattern',
    meaning: 'Heritage & Elegance',
    description: 'Traditional Yoruba indigo-dyed textile motifs representing prosperity, artisanal craftsmanship, and aesthetic depth.',
    colorClass: 'text-blue-400',
    bgColor: 'bg-blue-950/40 border-blue-500/30',
    render: (className = 'w-10 h-10') => (
      <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Background Circle */}
        <circle cx="50" cy="50" r="45" fill="#172554" stroke="#3b82f6" strokeWidth="2" />
        {/* Intersecting circular and diagonal lines (classic Adire stencil) */}
        <circle cx="50" cy="50" r="28" stroke="#60a5fa" strokeWidth="1.5" strokeDasharray="3 3" />
        <circle cx="50" cy="50" r="18" stroke="#93c5fd" strokeWidth="2" />
        {/* Diagonal Cross */}
        <line x1="20" y1="20" x2="80" y2="80" stroke="#3b82f6" strokeWidth="1.5" />
        <line x1="80" y1="20" x2="20" y2="80" stroke="#3b82f6" strokeWidth="1.5" />
        {/* Diamond points */}
        <path d="M50 15 L58 35 L50 45 L42 35 Z" fill="#60a5fa" opacity="0.8" />
        <path d="M50 85 L58 65 L50 55 L42 65 Z" fill="#60a5fa" opacity="0.8" />
        <path d="M15 50 L35 58 L45 50 L35 42 Z" fill="#60a5fa" opacity="0.8" />
        <path d="M85 50 L65 58 L55 50 L65 42 Z" fill="#60a5fa" opacity="0.8" />
        {/* Center dot */}
        <circle cx="50" cy="50" r="5" fill="#fbbf24" />
      </svg>
    )
  },
  {
    id: 'eyo',
    name: 'Ẹ̀yọ̀ Ade',
    meaning: 'Honor & Lineage',
    description: 'The iconic tall white hat of the Eyo masquerade, representing ancestral guardianship and clean spirits.',
    colorClass: 'text-indigo-400',
    bgColor: 'bg-indigo-950/40 border-indigo-500/30',
    render: (className = 'w-10 h-10') => (
      <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Background Circle */}
        <circle cx="50" cy="50" r="45" fill="#1e1b4b" stroke="#6366f1" strokeWidth="2" />
        {/* White Eyo Drape */}
        <path d="M30 75 C30 55, 35 45, 50 45 C65 45, 70 55, 70 75 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
        {/* Eyo Tall Hat (Ade) */}
        <path d="M32 46 L50 12 L68 46 Z" fill="#ffffff" stroke="#6366f1" strokeWidth="2.5" />
        {/* Hat ribbons (Agbàtè) */}
        <rect x="36" y="38" width="28" height="6" fill="#dc2626" />
        <rect x="42" y="30" width="16" height="5" fill="#fbbf24" />
        {/* Eyo Staff outline crossing in background (Opambata) */}
        <line x1="22" y1="80" x2="78" y2="24" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
        <line x1="25" y1="77" x2="75" y2="27" stroke="#d97706" strokeWidth="1" />
        {/* Masquerade dark eye mesh */}
        <ellipse cx="44" cy="56" rx="3" ry="1.5" fill="#0f172a" />
        <ellipse cx="56" cy="56" rx="3" ry="1.5" fill="#0f172a" />
      </svg>
    )
  },
  {
    id: 'igbase',
    name: 'Igbaṣẹ',
    meaning: 'Command & Universe',
    description: 'The sacred, carved calabash representing order, absolute command (Àṣẹ), and cosmic completeness.',
    colorClass: 'text-orange-400',
    bgColor: 'bg-orange-950/40 border-orange-500/30',
    render: (className = 'w-10 h-10') => (
      <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Background Circle */}
        <circle cx="50" cy="50" r="45" fill="#431407" stroke="#f97316" strokeWidth="2" />
        {/* Lower Gourd Body */}
        <circle cx="50" cy="62" r="22" fill="#ea580c" stroke="#fdba74" strokeWidth="2" />
        {/* Upper Gourd Body */}
        <circle cx="50" cy="38" r="15" fill="#ea580c" stroke="#fdba74" strokeWidth="2" />
        {/* Gourd neck connecting ring */}
        <rect x="45" y="46" width="10" height="5" rx="2.5" fill="#fbbf24" />
        {/* Artistic traditional carving motifs on gourd */}
        <circle cx="50" cy="62" r="10" stroke="#fef08a" strokeWidth="1.5" strokeDasharray="2 2" fill="none" />
        <line x1="50" y1="18" x2="50" y2="23" stroke="#fef08a" strokeWidth="2" />
        {/* Spiral energy lines emitting from calabash */}
        <path d="M50 62 A12 12 0 0 1 62 62" stroke="#fed7aa" strokeWidth="1" strokeLinecap="round" fill="none" />
        <path d="M50 62 A12 12 0 0 0 38 62" stroke="#fed7aa" strokeWidth="1" strokeLinecap="round" fill="none" />
      </svg>
    )
  }
];

export const getAvatarById = (id: string) => {
  return CULTURAL_MOTIFS.find(m => m.id === id) || CULTURAL_MOTIFS[0];
};
