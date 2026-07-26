import { CityStateOjaOba, OjaVendorStall } from '../types';
import { 
  fetchOjaVendorsFromFirestore, 
  saveOjaVendorToFirestore, 
  deleteOjaVendorFromFirestore,
  fetchCityStatesFromFirestore,
  saveCityStateToFirestore
} from './firebaseService';

export const YORUBA_CITY_STATE_MARKETS: CityStateOjaOba[] = [
  {
    id: 'central-oyo',
    name: 'Ọjà-Ọba Ìbàdàn & Imperial Ọ̀yọ́',
    yorubaName: 'Ọjà-Ọba Ìbàdàn àti Ọ̀yọ́-Álé',
    leaderTitle: 'Iyálọ́jà-Gbogbo & Ìyálóde of Ibadanland',
    patronOba: 'Olúbàdàn of Ibadanland & Alaafin of Oyo',
    marketDayName: 'Ọjọ́ Ọjà Ìbàdàn (5-Day Cycle - Ọjọ́ Ṣàngó)',
    specialties: ['Talking Drums & Gángan Sets', 'Imperial Leatherwork', 'Blacksmithing & Steel Blades', 'Bodija Grains & Yams'],
    locationCoordinates: '7.3775° N, 3.9059° E',
    bannerImage: '/src/assets/images/talking_drum_gangan_1784470098156.jpg',
    activeVendorsCount: 18,
    totalTradeVolumeOCoin: 14250.00
  },
  {
    id: 'osun-ijesha',
    name: 'Ọjà-Ọba Ilé-Ifẹ̀ & Ọṣogbo',
    yorubaName: 'Ọjà-Ọba Ilé-Ifẹ̀ àti Ọ̀ṣun',
    leaderTitle: 'Iyálọ́jà-Ọṣun & Guild Masters of Ife',
    patronOba: 'Ooni of Ife & Ataoja of Osogbo',
    marketDayName: 'Ọjọ́ Ọjà Ifẹ̀ (4-Day Cycle - Ọjọ́ Awo)',
    specialties: ['Bronze & Terracotta Sacred Replicas', 'Segi Glass Beads', 'Osogbo Indigo Batiks', 'Brass Bells & Shrine Ornaments'],
    locationCoordinates: '7.4833° N, 4.5167° E',
    bannerImage: '/src/assets/images/ori_olokun_bronze_1783900878520.jpg',
    activeVendorsCount: 22,
    totalTradeVolumeOCoin: 18900.50
  },
  {
    id: 'egba-ijebu',
    name: 'Ọjà-Ọba Abẹ́òkúta & Ìjẹ̀bú-Òde',
    yorubaName: 'Ọjà-Ọba Ẹ̀gbá àti Ìjẹ̀bú',
    leaderTitle: 'Ìyálóde of Egbaland & Iyálọ́jà of Ijebu',
    patronOba: 'Alake of Egbaland & Awujale of Ijebuland',
    marketDayName: 'Ọjọ́ Ọjà Itoku (5-Day Cycle - Ọjọ́ Ọ̀ṣun)',
    specialties: ['Adire Eleko Hand-waxed Fabrics', 'Ijebu Gold Bangles & Coral Beads', 'Olumo Rock Soapstone Carvings', 'Aro Indigo Dyes'],
    locationCoordinates: '7.1557° N, 3.3411° E',
    bannerImage: '/src/assets/images/adire_eleko_fabric_1784470086700.jpg',
    activeVendorsCount: 25,
    totalTradeVolumeOCoin: 21400.00
  },
  {
    id: 'eko-badagry',
    name: 'Ọjà-Ọba Isale Eko & Bàdágry Maritime Depot',
    yorubaName: 'Ọjà-Ọba Èkó àti Bàdágry',
    leaderTitle: 'Iyálọ́jà-Gbogbo of Lagos & Akran Guilds',
    patronOba: 'Oba of Lagos (Eleko) & Akran of Badagry',
    marketDayName: 'Ọjọ́ Ọjà Èkó (Daily Maritime & 9-Day Grand Fair)',
    specialties: ['Cowrie Shell Strands & Currency Tokens', 'Transatlantic Maritime Spices', 'Eyo Ceremonial Staves', 'Coastal Shell Ornaments'],
    locationCoordinates: '6.4550° N, 3.3941° E',
    bannerImage: '/src/assets/images/adire_eleko_fabric_1784470086700.jpg',
    activeVendorsCount: 30,
    totalTradeVolumeOCoin: 35800.75
  },
  {
    id: 'ekiti',
    name: 'Ọjà-Ọba Ado-Èkìtì & Rolling Hills Guild',
    yorubaName: 'Ọjà-Ọba Ado-Èkìtì',
    leaderTitle: 'Ìyálóde of Ado-Ekiti',
    patronOba: 'Ewi of Ado-Ekiti & Ogoga of Ikere',
    marketDayName: 'Ọjọ́ Ọjà Èkìtì (5-Day Cycle - Ọjọ́ Ògún)',
    specialties: ['Hand-spun Aso-Oke Stripes', 'Iyán Pounded Yam Mortars & Pestles', 'Palm Wine Gourds', 'Ikole Raffia Weavings'],
    locationCoordinates: '7.6211° N, 5.2214° E',
    bannerImage: '/src/assets/images/opon_ifa_board_1783900890681.jpg',
    activeVendorsCount: 14,
    totalTradeVolumeOCoin: 9800.25
  },
  {
    id: 'ondo-owo',
    name: 'Ọjà-Ọba Akúrẹ́, Òwọ̀ & Ọ̀ndọ́ City',
    yorubaName: 'Ọjà-Ọba Akúrẹ́ àti Òwọ̀',
    leaderTitle: 'Iyálọ́jà of Ondo & Royal Guild Masters of Owo',
    patronOba: 'Olowo of Owo, Deji of Akure & Osemawe of Ondo',
    marketDayName: 'Ọjọ́ Ọjà Òwọ̀ (9-Day Traditional Cycle)',
    specialties: ['Royal Palace Wood Carvings', 'Cocoa Beans & Oils', 'Ivory & Hardwood Ritual Masks', 'Brass Crowns & Scepters'],
    locationCoordinates: '7.2571° N, 5.2058° E',
    bannerImage: '/src/assets/images/ori_olokun_bronze_1783900878520.jpg',
    activeVendorsCount: 16,
    totalTradeVolumeOCoin: 12600.00
  },
  {
    id: 'oke-ogun',
    name: 'Ọjà-Ọba Ìsẹ́yìn & Ṣàkí Weavers Exchange',
    yorubaName: 'Ọjà-Ọba Ìsẹ́yìn àti Ṣàkí',
    leaderTitle: 'Master Weaver Iyalode of Iseyin',
    patronOba: 'Aseyin of Iseyin & Okere of Saki',
    marketDayName: 'Ọjọ́ Ọjà Ìsẹ́yìn (5-Day Loom Fair)',
    specialties: ['100% Cotton Aso-Oke (Etu, Sanyan, Alaari)', 'Hand-engraved Calabash Vessels', 'Medicinal Root Formulas', 'Shea Butter Cubes'],
    locationCoordinates: '7.9667° N, 3.6000° E',
    bannerImage: '/src/assets/images/adire_eleko_fabric_1784470086700.jpg',
    activeVendorsCount: 20,
    totalTradeVolumeOCoin: 16400.00
  },
  {
    id: 'kwara-okun',
    name: 'Ọjà-Ọba Ìlorin Pottery & Offa Exchange',
    yorubaName: 'Ọjà-Ọba Ìlorin àti Òkún',
    leaderTitle: 'Iyálọ́jà of Ilorin & Okun Clan Matriarchs',
    patronOba: 'Emir of Ilorin, Olofa of Offa & Obaro of Kabba',
    marketDayName: 'Ọjọ́ Ọjà Ìlorin (4-Day Cycle)',
    specialties: ['Ilorin Burnished Black Pottery', 'Esie Soapstone Replicas', 'Leather Saddles & Harnesses', 'Okun Woven Wall Hangings'],
    locationCoordinates: '8.4966° N, 4.5421° E',
    bannerImage: '/src/assets/images/opon_ifa_board_1783900890681.jpg',
    activeVendorsCount: 12,
    totalTradeVolumeOCoin: 8500.00
  }
];

export const INITIAL_OJA_VENDORS: OjaVendorStall[] = [
  // Central Oyo / Ibadan
  {
    id: 'vendor-ibadan-1',
    cityStateId: 'central-oyo',
    cityName: 'Ìbàdàn',
    vendorName: 'Mamma Abeni Olugbode',
    guildName: 'Ibadan Master Drum Guild',
    stallTitle: 'Gángan Talking Drum Ceremonial Trio',
    itemCategory: 'Musical Instruments',
    commodityName: 'Hand-carved Mahogany Gángan Talking Drum set tuned to Yoruba tonal pitches.',
    description: 'Authentic goat-skin drum crafted by 4th generation Ibadan royal percussionists.',
    priceInOCoin: 180.00,
    priceInNgn: 69390,
    imageUrl: '/src/assets/images/talking_drum_gangan_1784470098156.jpg',
    isVerifiedArtisan: true,
    marketDaySchedule: 'Ọjọ́ Ṣàngó (Every 5th day)',
    contactInfo: 'Stall #14, Ọjà-Ọba Central Gate, Ibadan',
    createdTimestamp: '2026-06-15T10:00:00Z'
  },
  {
    id: 'vendor-ibadan-2',
    cityStateId: 'central-oyo',
    cityName: 'Ọ̀yọ́ Town',
    vendorName: 'Baba Kazeem Adeyemi',
    guildName: 'Oyo Imperial Leathercraft Guild',
    stallTitle: 'Royal Alaafin Embossed Leather Scabbard & Pouch',
    itemCategory: 'Leatherwork & Carvings',
    commodityName: 'Hand-dyed goat leather ceremonial pouch with brass buckles.',
    description: 'Sovereign leather ornament preserved according to 18th-century Old Oyo royal specifications.',
    priceInOCoin: 95.50,
    priceInNgn: 36815,
    imageUrl: '/src/assets/images/opon_ifa_board_1783900890681.jpg',
    isVerifiedArtisan: true,
    marketDaySchedule: 'Ọjọ́ Ṣàngó',
    contactInfo: 'Oyo Palace Market Avenue',
    createdTimestamp: '2026-06-18T12:30:00Z'
  },

  // Osun & Ijesha / Ife / Osogbo
  {
    id: 'vendor-ife-1',
    cityStateId: 'osun-ijesha',
    cityName: 'Ilé-Ifẹ̀',
    vendorName: 'Chief Oladipo Ademiluyi',
    guildName: 'Ife Bronze Founders Guild',
    stallTitle: 'Ori Olokun Bronze Head Replica',
    itemCategory: 'Sacred & Bronze Art',
    commodityName: 'Lost-wax cast bronze head inspired by 12th Century Ooni Olokun masterpiece.',
    description: 'Cast in heavy copper-brass alloy by certified lineage artists of Ife kingdom.',
    priceInOCoin: 350.00,
    priceInNgn: 134925,
    imageUrl: '/src/assets/images/ori_olokun_bronze_1783900878520.jpg',
    isVerifiedArtisan: true,
    marketDaySchedule: 'Ọjọ́ Awo (Every 4th day)',
    contactInfo: 'Enuwa Palace Market, Ile-Ife',
    createdTimestamp: '2026-05-20T09:15:00Z'
  },
  {
    id: 'vendor-osogbo-1',
    cityStateId: 'osun-ijesha',
    cityName: 'Ọṣogbo',
    vendorName: 'Iyalode Nike Davies-Okundaye Guild',
    guildName: 'Osogbo Indigo & Batik Guild',
    stallTitle: 'Osun Sacred River Goddess Silk Tapestry',
    itemCategory: 'Textiles & Aso-Oke',
    commodityName: 'Hand-dyed indigo silk featuring traditional Osun fertility motifs.',
    description: 'Dye extracted naturally from Indigofera tinctoria plants along River Osun.',
    priceInOCoin: 140.00,
    priceInNgn: 53970,
    imageUrl: '/src/assets/images/osun_osogbo_grove_1784470035871.jpg',
    isVerifiedArtisan: true,
    marketDaySchedule: 'Ọjọ́ Ọ̀ṣun',
    contactInfo: 'Osogbo Artists Compound',
    createdTimestamp: '2026-06-01T14:00:00Z'
  },

  // Egba & Ijebu / Abeokuta / Ijebu-Ode
  {
    id: 'vendor-egba-1',
    cityStateId: 'egba-ijebu',
    cityName: 'Abẹ́òkúta',
    vendorName: 'Mamma Alhaja Simbiat Majekodunmi',
    guildName: 'Itoku Adire Textile Dyers Association',
    stallTitle: 'Adire Eleko Starch-Resist Cotton Fabric (5 Yards)',
    itemCategory: 'Textiles & Aso-Oke',
    commodityName: 'Authentic cassava starch hand-drawn resist dyed in deep indigo pits.',
    description: 'Features iconic "Ibadapa" and "Olokun" geometric patterns of Egbaland.',
    priceInOCoin: 85.00,
    priceInNgn: 32767,
    imageUrl: '/src/assets/images/adire_eleko_fabric_1784470086700.jpg',
    isVerifiedArtisan: true,
    marketDaySchedule: 'Ọjọ́ Ọjà Itoku (5-Day Cycle)',
    contactInfo: 'Stall #42, Itoku Adire Market, Abeokuta',
    createdTimestamp: '2026-06-10T11:20:00Z'
  },
  {
    id: 'vendor-ijebu-1',
    cityStateId: 'egba-ijebu',
    cityName: 'Ìjẹ̀bú-Òde',
    vendorName: 'Otunba Gboyega Kuku',
    guildName: 'Ijebu Royal Gold & Coral Guild',
    stallTitle: 'Ojude Oba Crown Coral & Gold Bangle Set',
    itemCategory: 'Beads & Jewelry',
    commodityName: 'Polished Mediterranean red coral beads linked with 18k filigree gold.',
    description: 'Handcrafted for Ojude Oba horse riders and Ijebu nobility.',
    priceInOCoin: 420.00,
    priceInNgn: 161910,
    imageUrl: '/src/assets/images/ori_olokun_bronze_1783900878520.jpg',
    isVerifiedArtisan: true,
    marketDaySchedule: 'Ọjọ́ Ọjà Ijebu',
    contactInfo: 'Awujale Way, Ijebu-Ode',
    createdTimestamp: '2026-06-22T16:00:00Z'
  },

  // Eko & Badagry / Isale Eko
  {
    id: 'vendor-eko-1',
    cityStateId: 'eko-badagry',
    cityName: 'Ìsàlẹ̀ Èkó',
    vendorName: 'Iyalode Folashade Tinubu-Ojo Guild',
    guildName: 'Isale Eko Cowrie Currency Guild',
    stallTitle: 'Royal Owo Eyo (Cowrie) Blessing Strand & Brass Pendant',
    itemCategory: 'Spices & Commodities',
    commodityName: '108 polished natural cowrie shells strung with brass fish amulet.',
    description: 'Sovereign Yoruba medium of wealth, divination, and aesthetic prestige.',
    priceInOCoin: 60.00,
    priceInNgn: 23130,
    imageUrl: '/src/assets/images/opon_ifa_board_1783900890681.jpg',
    isVerifiedArtisan: true,
    marketDaySchedule: 'Daily Maritime Exchange',
    contactInfo: 'Iga Idunganran Market Street, Isale Eko',
    createdTimestamp: '2026-07-01T08:00:00Z'
  },

  // Oke-Ogun / Iseyin
  {
    id: 'vendor-iseyin-1',
    cityStateId: 'oke-ogun',
    cityName: 'Ìsẹ́yìn',
    vendorName: 'Master Weaver Pa Babatunde Aso-Oke',
    guildName: 'Iseyin Heritage Loom Guild',
    stallTitle: 'Royal Etu (Dark Indigo Stripes) Complete Aso-Oke Ensemble',
    itemCategory: 'Textiles & Aso-Oke',
    commodityName: 'Hand-woven narrow loom 100% cotton Etu cloth with silver metallic threads.',
    description: 'Famous Iseyin textile worn for coronation, chieftaincy, and weddings.',
    priceInOCoin: 210.00,
    priceInNgn: 80955,
    imageUrl: '/src/assets/images/adire_eleko_fabric_1784470086700.jpg',
    isVerifiedArtisan: true,
    marketDaySchedule: 'Ọjọ́ Ọjà Ìsẹ́yìn (5-Day Cycle)',
    contactInfo: 'Oja Agbe Loom Compound, Iseyin',
    createdTimestamp: '2026-07-05T13:45:00Z'
  }
];

const LOCAL_STORAGE_KEY = 'ooduaverse_oja_oba_vendors_v1';

export async function getOjaVendors(): Promise<OjaVendorStall[]> {
  try {
    // 1. Try Firestore first
    const firestoreVendors = await fetchOjaVendorsFromFirestore();
    if (firestoreVendors && firestoreVendors.length > 0) {
      // Merge with defaults to ensure all city-states have initial rich coverage
      const existingIds = new Set(firestoreVendors.map(v => v.id));
      const missingDefaults = INITIAL_OJA_VENDORS.filter(v => !existingIds.has(v.id));
      const combined = [...firestoreVendors, ...missingDefaults];
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(combined));
      return combined;
    }
  } catch (err) {
    console.warn("Firestore fetch error for Oja vendors, using local fallback:", err);
  }

  // 2. Local storage fallback
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error("Error reading vendors from localStorage:", e);
  }

  // 3. Default list
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(INITIAL_OJA_VENDORS));
  return INITIAL_OJA_VENDORS;
}

export async function addOnboardVendor(vendor: OjaVendorStall): Promise<OjaVendorStall[]> {
  const current = await getOjaVendors();
  const updated = [vendor, ...current.filter(v => v.id !== vendor.id)];
  
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));

  try {
    await saveOjaVendorToFirestore(vendor);
  } catch (e) {
    console.warn("Failed to persist new vendor to Firestore:", e);
  }

  return updated;
}

export async function removeVendorStall(vendorId: string): Promise<OjaVendorStall[]> {
  const current = await getOjaVendors();
  const updated = current.filter(v => v.id !== vendorId);
  
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));

  try {
    await deleteOjaVendorFromFirestore(vendorId);
  } catch (e) {
    console.warn("Failed to delete vendor from Firestore:", e);
  }

  return updated;
}

export function getCityStateMarket(cityStateId: string): CityStateOjaOba {
  const found = YORUBA_CITY_STATE_MARKETS.find(m => m.id === cityStateId);
  if (found) return found;

  // Fallback map matching sub-regions or landmark state names
  return YORUBA_CITY_STATE_MARKETS[0];
}

const CITY_STATES_LOCAL_KEY = 'ooduaverse_city_states_curated_v1';

export async function getAllCityStates(): Promise<CityStateOjaOba[]> {
  let customFromFs: CityStateOjaOba[] | null = null;
  try {
    customFromFs = await fetchCityStatesFromFirestore();
  } catch (err) {
    console.warn("Firestore fetch error for city_states:", err);
  }

  let customFromLocal: CityStateOjaOba[] = [];
  try {
    const saved = localStorage.getItem(CITY_STATES_LOCAL_KEY);
    if (saved) {
      customFromLocal = JSON.parse(saved);
    }
  } catch (e) {
    console.error("Local storage error for city states:", e);
  }

  // Combine defaults with custom/overridden city states
  const mapById = new Map<string, CityStateOjaOba>();
  YORUBA_CITY_STATE_MARKETS.forEach(cs => mapById.set(cs.id, cs));
  if (customFromLocal && Array.isArray(customFromLocal)) {
    customFromLocal.forEach(cs => mapById.set(cs.id, cs));
  }
  if (customFromFs && Array.isArray(customFromFs)) {
    customFromFs.forEach(cs => mapById.set(cs.id, cs));
  }

  return Array.from(mapById.values());
}

export async function saveCuratedCityState(cityState: CityStateOjaOba): Promise<CityStateOjaOba[]> {
  // Save to localStorage
  let currentLocal: CityStateOjaOba[] = [];
  try {
    const saved = localStorage.getItem(CITY_STATES_LOCAL_KEY);
    if (saved) currentLocal = JSON.parse(saved);
  } catch (e) {
    console.error(e);
  }

  const updatedLocal = [cityState, ...currentLocal.filter(c => c.id !== cityState.id)];
  localStorage.setItem(CITY_STATES_LOCAL_KEY, JSON.stringify(updatedLocal));

  // Save to Firestore
  try {
    await saveCityStateToFirestore(cityState);
  } catch (err) {
    console.warn("Failed to persist city state to Firestore:", err);
  }

  return await getAllCityStates();
}
