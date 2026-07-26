import React, { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { generateTextToSpeech, decode, decodeAudioData, generateLandmarkProjection, searchLocationsWithMapsGrounding, MapsGroundingResult } from '../services/geminiService';
import { LoadingSpinner, SpeakerIcon, BrainIcon } from './icons/Icons';
import { useToast } from './Toast';
import { VoiceSearchButton } from './VoiceSearchButton';
import { OjaObaCityStateModal } from './OjaObaCityStateModal';
import { CityStateCuratorWizardModal } from './CityStateCuratorWizardModal';

export interface Landmark {
  id: string;
  name: string;
  yorubaName: string;
  phonetics: string;
  location: string;
  state: string;
  region: 'Heartland' | 'Diaspora';
  subRegionId: string;
  category: 'Sacred Origin' | 'Sacred Grove' | 'Royal Capital' | 'Historical Monument' | 'Hill Settlement' | 'Coastal & Heritage Port' | 'Cultural Citadel' | 'Diaspora Sacred Site' | 'Diaspora Settlement';
  coordinates: string;
  coords: { x: number; y: number }; // relative SVG coords (0 to 100)
  keyFeature: string;
  significance: string;
  description: string;
  spiritualResonance: string;
  imageUrl: string;
}

export interface YorubaSubRegion {
  id: string;
  name: string;
  yorubaName: string;
  capital: string;
  rulerTitle: string;
  states: string;
  pathD: string; // SVG polygon/path representation
  centerCoords: { x: number; y: number };
  description: string;
}

export const YORUBA_SUB_REGIONS: YorubaSubRegion[] = [
  {
    id: 'osun-ijesha',
    name: 'Osun Heartland & Ijeshaland',
    yorubaName: 'Ìpínlẹ̀ Ọ̀ṣun àti Ijesa',
    capital: 'Ilé-Ifẹ̀ / Ọṣogbo / Iléṣà',
    rulerTitle: 'Ooni of Ife / Ataoja of Osogbo / Owa Obokun of Ijeshaland',
    states: 'Osun State',
    pathD: 'M 45,35 L 65,35 L 68,58 L 50,55 Z',
    centerCoords: { x: 55, y: 46 },
    description: 'The spiritual heartland of Yorubaland housing the cradle of creation at Ile-Ife, sacred Osun groves, and the ancient warrior kingdom of Ijeshaland.'
  },
  {
    id: 'central-oyo',
    name: 'Central Oyo & Ibadan Citadel',
    yorubaName: 'Ọ̀yọ́ Àárín ggbùngbùn àti Ìbàdàn',
    capital: 'Ìbàdàn / Ọ̀yọ́ Town',
    rulerTitle: 'Alaafin of Oyo / Olubadan of Ibadanland / Soun of Ogbomoso',
    states: 'Oyo State',
    pathD: 'M 22,38 L 45,35 L 50,55 L 25,58 Z',
    centerCoords: { x: 35, y: 46 },
    description: 'The political, economic, and imperial powerhouse of Yorubaland, featuring Ibadan warrior citadels, Oyo imperial courts, and Ogbomoso fortresses.'
  },
  {
    id: 'oke-ogun',
    name: 'Oke-Ogun & Upper Oyo Frontier',
    yorubaName: 'Òkè-Ògùn àti Ọ̀yọ́-Ilé',
    capital: 'Ìsẹ́yìn / Ṣàkí',
    rulerTitle: 'Aseyin of Iseyin / Okere of Saki',
    states: 'Oyo State',
    pathD: 'M 15,15 L 45,15 L 45,35 L 22,38 Z',
    centerCoords: { x: 30, y: 26 },
    description: 'The scenic northern mountain frontier featuring ancient Aso-Oke textile looms, the Ado-Awaye suspended lake, and the ancient ruins of Old Oyo Empire.'
  },
  {
    id: 'egba-ijebu',
    name: 'Egba, Remo & Ijebu Belt',
    yorubaName: 'Ẹ̀gbá, Rẹ́mọ àti Ìjẹ̀bú',
    capital: 'Abeokuta / Ìjẹ̀bú-Òde / Ṣagamu',
    rulerTitle: 'Alake of Egbaland / Awujale of Ijebuland / Akarigbo of Remo',
    states: 'Ogun State',
    pathD: 'M 18,58 L 50,55 L 52,78 L 22,78 Z',
    centerCoords: { x: 35, y: 67 },
    description: 'Home of Olumo Rock, Sungbo\'s Eredo 160km ancient rampart, Adire dye guilds, Ojude Oba festivals, and rich mercantile traditions.'
  },
  {
    id: 'ekiti',
    name: 'Ekiti Kingdom & Rolling Hills',
    yorubaName: 'Ìpínlẹ̀ Èkìtì',
    capital: 'Ado-Èkìtì',
    rulerTitle: 'Ewi of Ado-Ekiti / Ogoga of Ikere / Elekole of Ikole',
    states: 'Ekiti State',
    pathD: 'M 65,35 L 85,38 L 82,58 L 68,58 Z',
    centerCoords: { x: 74, y: 47 },
    description: 'Land of intellectual prowess and lush mountain ridges, famous for Ikogosi warm & cold springs confluence and majestic granite inselbergs.'
  },
  {
    id: 'ondo-owo',
    name: 'Ondo, Idanre & Owo Highlands',
    yorubaName: 'Ọ̀ndọ́, Ìdánrè àti Òwọ̀',
    capital: 'Akúrẹ́ / Òwọ̀ / Ọ̀ndọ́ City',
    rulerTitle: 'Deji of Akure / Olowo of Owo / Osemawe of Ondo / Owa of Idanre',
    states: 'Ondo State',
    pathD: 'M 50,55 L 82,58 L 88,78 L 52,78 Z',
    centerCoords: { x: 68, y: 67 },
    description: 'Ancient rainforest kingdoms possessing medieval cliff cities (Idanre Hills), the largest royal palace in Yorubaland (Owo Aghofen), and classical terracotta arts.'
  },
  {
    id: 'eko-badagry',
    name: 'Eko & Badagry Coastal Belt',
    yorubaName: 'Èkó àti Bàdágry',
    capital: 'Ìsàlẹ̀ Èkó / Bàdágry',
    rulerTitle: 'Oba of Lagos (Eleko) / Akran of Badagry',
    states: 'Lagos State',
    pathD: 'M 12,78 L 55,78 L 55,90 L 12,88 Z',
    centerCoords: { x: 32, y: 84 },
    description: 'The vibrant maritime gateway of Yoruba civilization, blending royal island palaces (Iga Idunganran), Eyo masquerades, and historic transatlantic memory ports.'
  },
  {
    id: 'kwara-okun',
    name: 'Kwara & Okun Northern Yoruba',
    yorubaName: 'Kwara àti Òkún Yorùbá',
    capital: 'Ìlorin / Offa / Kabba',
    rulerTitle: 'Emir of Ilorin / Olofa of Offa / Obaro of Kabba',
    states: 'Kwara State & Kogi State',
    pathD: 'M 45,15 L 88,18 L 85,38 L 45,35 Z',
    centerCoords: { x: 65, y: 26 },
    description: 'The northernmost Yoruba frontier spanning the confluence state of Kogi and Kwara, featuring 800 stone statues at Esie and Moremi Ajasoro heritage.'
  }
];

const LANDMARKS: Landmark[] = [
  // --- Osun & Ijesha ---
  {
    id: 'ile-ife',
    name: 'Ìlẹ̀-Ifẹ̀ (Cradle of Yoruba)',
    yorubaName: 'Ilé-Ifẹ̀',
    phonetics: 'ee-lay ee-feh',
    location: 'Osun State, Nigeria',
    state: 'Osun',
    region: 'Heartland',
    subRegionId: 'osun-ijesha',
    category: 'Sacred Origin',
    coordinates: '7.4833° N, 4.5167° E',
    coords: { x: 50, y: 55 },
    keyFeature: 'Staff of Oranmiyan (Ọpọ Oranmiyan) & Palace of the Ooni',
    significance: 'Spiritual headquarters of all Yoruba people and cradle of global Yoruba civilization.',
    description: 'Believed to be the sacred origin point where the divine architect Odùduwà descended from the heavens on a chain to create land. Known internationally for its highly naturalistic, classical copper alloy and terra-cotta sculptures created between the 12th and 14th centuries.',
    spiritualResonance: 'Represents the divine breath of Olodumare (creation authority) and ancestral anchoring.',
    imageUrl: '/src/assets/images/ori_olokun_bronze_1783900878520.jpg'
  },
  {
    id: 'osun-osogbo',
    name: 'Ọ̀ṣun-Ọṣogbo Sacred Grove',
    yorubaName: 'Ọ̀ṣun-Ọṣogbo',
    phonetics: 'aw-shoon aw-shawg-bo',
    location: 'Osogbo, Osun State, Nigeria',
    state: 'Osun',
    region: 'Heartland',
    subRegionId: 'osun-ijesha',
    category: 'Sacred Grove',
    coordinates: '7.7667° N, 4.5667° E',
    coords: { x: 52, y: 40 },
    keyFeature: 'River Osun, Shrines, and Susanne Wenger Sacred Sculptures',
    significance: 'UNESCO World Heritage Site. The last of the Yoruba sacred forests and center of Osun goddess worship.',
    description: 'A massive, undisturbed rainforest on the outskirts of Osogbo. It hosts the river Osun, where the goddess of fertility, water, and sweet love is worshipped. The grove is packed with sanctuaries, shrines, sculptures, and art works representing Yoruba gods.',
    spiritualResonance: 'Water-based rejuvenation, fertility, artistic communion with Orishas, and environmental guardianship.',
    imageUrl: '/src/assets/images/osun_osogbo_grove_1784470035871.jpg'
  },
  {
    id: 'erin-ijesha',
    name: 'Erin-Ijesha (Olumirin) Waterfalls & Imesi-Ile',
    yorubaName: 'Ẹ̀rìn-Ijesa (Olúmirin)',
    phonetics: 'eh-reen ee-jeh-shah',
    location: 'Oriade / Ilesa, Osun State, Nigeria',
    state: 'Osun',
    region: 'Heartland',
    subRegionId: 'osun-ijesha',
    category: 'Hill Settlement',
    coordinates: '7.5667° N, 4.8833° E',
    coords: { x: 62, y: 48 },
    keyFeature: '7-tiered sacred cascade & Kiriji War Peace Treaty sanctuary',
    significance: 'Sacred 7-tier natural waterfall discovered in 1140 CE by Akinla, daughter of Oduduwa, and site of the 19th-century Kiriji War peace treaty.',
    description: 'An ancient natural wonder surrounded by lush mountain ridges. Each of the seven tiers presents a fresh ecosystem. Nearby Imesi-Ile housed the military strongholds during the 16-year Kiriji War which ended with a historic peace treaty in 1886.',
    spiritualResonance: 'Cascading vitality, Ijesha warrior resilience, and peace-making wisdom.',
    imageUrl: '/src/assets/images/idanre_hills_1784470066367.jpg'
  },

  // --- Central Oyo & Ibadan ---
  {
    id: 'ibadan-city',
    name: 'Ìbàdàn (The Warrior Citadel)',
    yorubaName: 'Ìbàdàn',
    phonetics: 'ee-bah-dan',
    location: 'Ibadan, Oyo State, Nigeria',
    state: 'Oyo',
    region: 'Heartland',
    subRegionId: 'central-oyo',
    category: 'Cultural Citadel',
    coordinates: '7.3775° N, 3.9470° E',
    coords: { x: 38, y: 52 },
    keyFeature: 'Bower Tower (Oke Aare), Mapo Hall, & Eleyele Lake',
    significance: 'Founded as a 19th-century military encampment, growing into the largest indigenous city in West Africa.',
    description: 'Emerging from the fallout of the Old Oyo Empire, Ibadan developed an meritocratic military republic where generals (Baloguns) were elevated by battlefield valor. Famous for its red-roofed sprawling landscape, intellectual hubs, and rich oral poetry.',
    spiritualResonance: 'Strategic military intelligence, republican governance, and sprawling urban vitality.',
    imageUrl: '/src/assets/images/bata_drum_sango_1784469931357.jpg'
  },
  {
    id: 'oyo-town',
    name: 'Modern Ọ̀yọ́ Town & Palace of the Alaafin',
    yorubaName: 'Ọ̀yọ́ Àjàká',
    phonetics: 'aw-yaw ah-jah-kah',
    location: 'Oyo Town, Oyo State, Nigeria',
    state: 'Oyo',
    region: 'Heartland',
    subRegionId: 'central-oyo',
    category: 'Royal Capital',
    coordinates: '7.8430° N, 3.9368° E',
    coords: { x: 37, y: 38 },
    keyFeature: 'Afin Alaafin (Royal Palace), Akesan Market, & Sango Shrines',
    significance: 'The seat of the Alaafin of Oyo, keeping the traditions and constitutional royal protocols of the Oyo Empire alive.',
    description: 'Established in the 1830s after the evacuation of Old Oyo. The city preserves the royal court, court bards (Akigbe), traditional leather crafting, and Sango worship ceremonies.',
    spiritualResonance: 'Royal constitutional order, thunder-aligned justice, and courtly elegance.',
    imageUrl: '/src/assets/images/ade_oba_crown_1783900902372.jpg'
  },
  {
    id: 'ogbomoso',
    name: 'Ogbómọ̀ṣọ́ (The Fortress of Warriors)',
    yorubaName: 'Ogbómọ̀ṣọ́',
    phonetics: 'awg-baw-maw-shaw',
    location: 'Ogbomoso, Oyo State, Nigeria',
    state: 'Oyo',
    region: 'Heartland',
    subRegionId: 'central-oyo',
    category: 'Historical Monument',
    coordinates: '8.1333° N, 4.2500° E',
    coords: { x: 44, y: 32 },
    keyFeature: 'Palace of the Soun of Ogbomoso & Historic Alagba Tortoise',
    significance: 'A formidable defensive fortress city that defended Yorubaland against northern invasions in the 18th and 19th centuries.',
    description: 'Founded by the legendary hunter Ogunlola. Ogbomoso became a haven for refugees during regional wars. It is famous for its fierce warrior kings, agricultural prowess, and the 300+ year old royal tortoise Alagba.',
    spiritualResonance: 'Impenetrable defense, hunter brotherhoods (Egbe Ode), and longevity.',
    imageUrl: '/src/assets/images/opon_ifa_board_1783900890681.jpg'
  },

  // --- Oke-Ogun ---
  {
    id: 'old-oyo',
    name: 'Old Ọ̀yọ́ Ruins (Ọ̀yọ́-Ilé)',
    yorubaName: 'Ọ̀yọ́-Ilé',
    phonetics: 'aw-yaw ee-lay',
    location: 'Oyo State / Kwara Border, Nigeria',
    state: 'Oyo',
    region: 'Heartland',
    subRegionId: 'oke-ogun',
    category: 'Royal Capital',
    coordinates: '8.9833° N, 4.3167° E',
    coords: { x: 40, y: 18 },
    keyFeature: 'Ancient defensive walls, deep trenches, and court ruins',
    significance: 'The political and military capital of the legendary Oyo Empire which unified West Africa.',
    description: 'The historic capital city of the Oyo Empire. At its peak, Oyo was a sophisticated empire featuring a robust cavalry, extensive trading connections, and a complex constitutional check-and-balance system run by the Alaafin and Oyomesi.',
    spiritualResonance: 'Sovereign administrative logic, Sango justice, and imperial legacy.',
    imageUrl: '/src/assets/images/bata_drum_sango_1784469931357.jpg'
  },
  {
    id: 'iseyin-ado-awaye',
    name: 'Ìsẹ́yìn & Ado-Awaye Suspended Lake',
    yorubaName: 'Ìsẹ́yìn àti Àdó-Àwàyè',
    phonetics: 'ee-seh-yeen ah-doh ah-wah-yeh',
    location: 'Oke-Ogun, Oyo State, Nigeria',
    state: 'Oyo',
    region: 'Heartland',
    subRegionId: 'oke-ogun',
    category: 'Hill Settlement',
    coordinates: '7.8333° N, 3.4333° E',
    coords: { x: 26, y: 32 },
    keyFeature: 'Iyake Lake (one of only two natural suspended lakes in the world) & Aso-Oke looms',
    significance: 'Global center of traditional Aso-Oke handloom weaving and home to the sacred suspended mountain lake of Iyake.',
    description: 'Ado-Awaye mountain features the rare Iyake Lake sitting atop a granite crest. Iseyin is world-renowned for master weavers who produce exquisite Sanyan, Alaari, and Etu Aso-Oke textiles for Yoruba royalty.',
    spiritualResonance: 'Elevated mountain mysteries, sacred waters, and master textile art.',
    imageUrl: '/src/assets/images/adire_fabric_textile_1783900863953.jpg'
  },

  // --- Egba, Remo & Ijebu ---
  {
    id: 'olumo-rock',
    name: 'Olúmo Rock & Abeokuta',
    yorubaName: 'Olúmo / Abẹ́òkúta',
    phonetics: 'oh-loo-maw / ah-beh-aw-koo-tah',
    location: 'Abeokuta, Ogun State, Nigeria',
    state: 'Ogun',
    region: 'Heartland',
    subRegionId: 'egba-ijebu',
    category: 'Historical Monument',
    coordinates: '7.1500° N, 3.3500° E',
    coords: { x: 25, y: 65 },
    keyFeature: 'Natural caves, ancient hidden rooms, and Itoku Adire market',
    significance: 'A natural mountain fortress that saved the Egba people from siege in the 19th century.',
    description: 'An iconic granitic outcropping that provided a perfect natural hideout and defensive vantage point during inter-tribal wars. Abeokuta means "Under the Rock." It houses ancient shrines and remains a symbol of victory and endurance.',
    spiritualResonance: 'Insurmountable resilience, earth-shielding shelter, and solid ancestral foundations.',
    imageUrl: '/src/assets/images/olumo_rock_1784470051507.jpg'
  },
  {
    id: 'ijebu-ode',
    name: 'Ìjẹ̀bú-Òde & Sungbo\'s Eredo',
    yorubaName: 'Ìjẹ̀bú-Òde / Ẹ̀rẹdọ Ṣúngbó',
    phonetics: 'ee-jeh-boo oh-day / eh-reh-daw shoon-gboh',
    location: 'Ijebu-Ode, Ogun State, Nigeria',
    state: 'Ogun',
    region: 'Heartland',
    subRegionId: 'egba-ijebu',
    category: 'Historical Monument',
    coordinates: '6.8197° N, 3.9173° E',
    coords: { x: 38, y: 72 },
    keyFeature: 'Sungbo\'s Eredo (160km ancient earthen rampart system larger than the Great Pyramid) & Ojude Oba festival',
    significance: 'Capital of the ancient Ijebu Kingdom and site of the largest single ancient monument in Africa.',
    description: 'Sungbo\'s Eredo is a colossal 160-kilometer ring of ramparts and ditches built over 1,000 years ago in honor of the wealthy noblewoman Bilikisu Sungbo (associated with the Queen of Sheba). Ijebu-Ode hosts the dazzling annual Ojude Oba equestrian festival.',
    spiritualResonance: 'Monumental architectural feat, noble commerce, and equestrian pageantry.',
    imageUrl: '/src/assets/images/adire_banner_pattern_1784470220430.jpg'
  },
  {
    id: 'sagamu-remo',
    name: 'Ṣagamu & Rẹ́mọ Kingdom',
    yorubaName: 'Ṣagamu / Rẹ́mọ',
    phonetics: 'shah-gah-moo / reh-maw',
    location: 'Sagamu, Ogun State, Nigeria',
    state: 'Ogun',
    region: 'Heartland',
    subRegionId: 'egba-ijebu',
    category: 'Cultural Citadel',
    coordinates: '6.8483° N, 3.6461° E',
    coords: { x: 32, y: 70 },
    keyFeature: 'Palace of the Akarigbo of Remo & Kolanut Trade Nexus',
    significance: 'The unified capital of the 33 towns of the Remo Kingdom, famous for its historic kolanut (Gbanja) commerce.',
    description: 'Sagamu was formed in the 19th century as a coalition of Remo towns under the leadership of the Akarigbo. It sits at a crucial trade intersection connecting Lagos to the hinterland.',
    spiritualResonance: 'Sacred hospitality through kolanut (Obi Abata), unity of clans, and commercial acumen.',
    imageUrl: '/src/assets/images/opon_ifa_board_1783900890681.jpg'
  },

  // --- Ondo, Idanre & Owo ---
  {
    id: 'idanre-hills',
    name: 'Idanre Hills (Òkè Idanre)',
    yorubaName: 'Òkè Idanre',
    phonetics: 'aw-keh ee-dan-ray',
    location: 'Idanre, Ondo State, Nigeria',
    state: 'Ondo',
    region: 'Heartland',
    subRegionId: 'ondo-owo',
    category: 'Hill Settlement',
    coordinates: '7.1083° N, 5.1056° E',
    coords: { x: 70, y: 68 },
    keyFeature: '682 ancient steps, Owa\'s Hill Palace, and Agbooogun footprint',
    significance: 'A spectacular landscape of steep dome hills housing a medieval mountain city inhabited for a millennium.',
    description: 'Idanre consists of majestic inselbergs encircling a hidden valley where the old community lived in safety. Features old royal courts, mystery footprints carved in rock, and ancient shrines integrated directly into the cliffs.',
    spiritualResonance: 'Cosmic closeness, high elevation meditation, and military fortress architecture.',
    imageUrl: '/src/assets/images/idanre_hills_1784470066367.jpg'
  },
  {
    id: 'owo-kingdom',
    name: 'Òwọ̀ Kingdom (Aghofen Palace)',
    yorubaName: 'Òwọ̀',
    phonetics: 'aw-wah',
    location: 'Owo, Ondo State, Nigeria',
    state: 'Ondo',
    region: 'Heartland',
    subRegionId: 'ondo-owo',
    category: 'Royal Capital',
    coordinates: '7.1962° N, 5.5868° E',
    coords: { x: 80, y: 64 },
    keyFeature: 'Aghofen Palace (largest palace in Africa with 100 courtyards) & classical Owo terracottas',
    significance: 'A major artistic bridge between Ife sculpture and Benin bronze traditions, housing the largest palace complex in Yorubaland.',
    description: 'Founded in the 10th century by Ojugbelu, son of Oduduwa. Owo developed world-class ivory carving, terracotta art, and bronze casting. Its royal palace contains 100 sprawling courtyards (Ugha).',
    spiritualResonance: 'High artistic synthesis, courtly protocol, and sprawling architectural majesty.',
    imageUrl: '/src/assets/images/ori_olokun_bronze_1783900878520.jpg'
  },
  {
    id: 'akure-ondo',
    name: 'Akúrẹ́ & Ọ̀ndọ́ City',
    yorubaName: 'Akúrẹ́ àti Ọ̀ndọ́',
    phonetics: 'ah-koo-reh / awn-daw',
    location: 'Akure / Ondo, Ondo State, Nigeria',
    state: 'Ondo',
    region: 'Heartland',
    subRegionId: 'ondo-owo',
    category: 'Cultural Citadel',
    coordinates: '7.2571° N, 5.2058° E',
    coords: { x: 62, y: 62 },
    keyFeature: 'Deji of Akure Palace, Osemawe of Ondo Court, & Iralepo Rock shelters',
    significance: 'Ancient eastern Yoruba power centers known for gold-mining heritage, cocoa trade, and Ekimogun cultural identity.',
    description: 'Akure was founded by Omoremi, grandson of Oduduwa. Ondo City was founded by Princess Pupupu, a twin daughter of Oduduwa, pioneering matrilineal royal dignity in Yoruba history.',
    spiritualResonance: 'Pioneering female leadership (Princess Pupupu), cocoa wealth, and rock sanctuary.',
    imageUrl: '/src/assets/images/ade_oba_crown_1783900902372.jpg'
  },

  // --- Ekiti ---
  {
    id: 'ado-ekiti',
    name: 'Ado-Èkìtì & Olosunta Rock',
    yorubaName: 'Ado-Èkìtì / Ìkẹ́rẹ́',
    phonetics: 'ah-doh eh-kee-tee',
    location: 'Ado-Ekiti, Ekiti State, Nigeria',
    state: 'Ekiti',
    region: 'Heartland',
    subRegionId: 'ekiti',
    category: 'Cultural Citadel',
    coordinates: '7.6211° N, 5.2215° E',
    coords: { x: 72, y: 46 },
    keyFeature: 'Palace of the Ewi of Ado & Olosunta Sacred Rock of Ikere',
    significance: 'The principal kingdom of Ekiti land nestled among ancient granitic inselbergs.',
    description: 'Founded by Prince Ewi Elemure, son of Oduduwa. Surrounded by dramatic rock formations, Ado-Ekiti is a center of Yoruba palm wine poetry, academic leadership, and yam festivals (Udi/Ijesu).',
    spiritualResonance: 'Intellectual distinction, mountain fortitude, and earth abundance.',
    imageUrl: '/src/assets/images/bata_drum_sango_1784469931357.jpg'
  },
  {
    id: 'ikogosi-efon',
    name: 'Ìkọ̀gosi Warm Springs & Ẹ̀fọ̀n-Àlààyè',
    yorubaName: 'Ìkọ̀gosi àti Ẹ̀fọ̀n-Àlààyè',
    phonetics: 'ee-kaw-gaw-see / eh-fawn ah-lah-yeh',
    location: 'Ikogosi / Efon, Ekiti State, Nigeria',
    state: 'Ekiti',
    region: 'Heartland',
    subRegionId: 'ekiti',
    category: 'Sacred Grove',
    coordinates: '7.6000° N, 4.9667° E',
    coords: { x: 78, y: 52 },
    keyFeature: 'Confluence of Warm (70°C) and Cold (15°C) springs running side by side without mixing',
    significance: 'A world geological phenomenon shrouded in sacred Yoruba lore of two co-wives transformed into thermal springs.',
    description: 'At Ikogosi, a thermal warm spring and a cold spring flow side-by-side from the same hill, meeting at a confluence while maintaining their distinct temperatures. Surrounded by dense rainforest dedicated to healing.',
    spiritualResonance: 'Harmonization of thermal opposites (Hot/Cold energy), healing waters, and spiritual equilibrium.',
    imageUrl: '/src/assets/images/osun_osogbo_grove_1784470035871.jpg'
  },

  // --- Kwara & Okun ---
  {
    id: 'ilorin-city',
    name: 'Ìlorin (Okuta Ilorin)',
    yorubaName: 'Ìlorin',
    phonetics: 'ee-law-reen',
    location: 'Ilorin, Kwara State, Nigeria',
    state: 'Kwara',
    region: 'Heartland',
    subRegionId: 'kwara-okun',
    category: 'Cultural Citadel',
    coordinates: '8.4799° N, 4.5418° E',
    coords: { x: 52, y: 22 },
    keyFeature: 'Okuta Ilorin (the historic stone used by founder Ojo Isekuse to sharpen iron weapons)',
    significance: 'The northern frontier metropolis of Yorubaland blending Yoruba language, Islamic scholarship, and Afonja military heritage.',
    description: 'Founded as a Yoruba hunter settlement centered around Okuta Ilorin ("Stone for sharpening iron"). It became a key geopolitical junction in the 19th century connecting northern trade routes to the southern coast.',
    spiritualResonance: 'Ogun iron sharpening, frontier diplomacy, and linguistic endurance.',
    imageUrl: '/src/assets/images/opon_ifa_board_1783900890681.jpg'
  },
  {
    id: 'offa-esie',
    name: 'Offa & Èsìẹ́ Stone Sculptures',
    yorubaName: 'Ọ̀ffà àti Èsìẹ́',
    phonetics: 'awf-fah / eh-see-eh',
    location: 'Offa / Irepodun, Kwara State, Nigeria',
    state: 'Kwara',
    region: 'Heartland',
    subRegionId: 'kwara-okun',
    category: 'Historical Monument',
    coordinates: '8.1489° N, 4.7214° E',
    coords: { x: 62, y: 26 },
    keyFeature: 'Esie Soapstone Museum (over 800 mysterious ancient carved stone statues)',
    significance: 'Home of Queen Moremi Ajasoro\'s birth lineage and the largest collection of soapstone carvings in Africa.',
    description: 'Esie houses over 800 soapstone figures depicting men, women, musicians, and warriors carved centuries ago. Offa is famous for its wrestling traditions (Ijakadi) and royal heroism.',
    spiritualResonance: 'Moremi\'s self-sacrificing courage, mysterious stone ancestors, and physical discipline.',
    imageUrl: '/src/assets/images/ori_olokun_bronze_1783900878520.jpg'
  },
  {
    id: 'kabba-okun',
    name: 'Kabba & Obangogo Hills (Òkún Yoruba)',
    yorubaName: 'Kàbbà (Òkún Yorùbá)',
    phonetics: 'kah-bbah / oh-koon',
    location: 'Kabba / Lokoja, Kogi State, Nigeria',
    state: 'Kogi',
    region: 'Heartland',
    subRegionId: 'kwara-okun',
    category: 'Hill Settlement',
    coordinates: '7.8281° N, 6.0750° E',
    coords: { x: 80, y: 28 },
    keyFeature: 'Obangogo Hills, Owe-Yoruba sacred groves, & Niger Confluence proximity',
    significance: 'The homeland of the Okun-Yoruba people, preserving archaic Yoruba dialects, stone monoliths, and hill fortresses.',
    description: 'Situated near the confluence of the Niger and Benue rivers. The Okun Yoruba speak distinct sub-dialects (Owe, Yagba, Ijumu, Gbede, Bunu) and maintain ancient hill shrines on the Obangogo inselbergs.',
    spiritualResonance: 'Archaic dialect preservation, river-confluence power, and ancient mountain shelters.',
    imageUrl: '/src/assets/images/idanre_hills_1784470066367.jpg'
  },

  // --- Eko & Badagry ---
  {
    id: 'isale-eko',
    name: 'Èkó / Lagos Island (Iga Idunganran)',
    yorubaName: 'Ìsàlẹ̀ Èkó',
    phonetics: 'ee-sah-leh eh-kaw',
    location: 'Lagos Island, Lagos State, Nigeria',
    state: 'Lagos',
    region: 'Heartland',
    subRegionId: 'eko-badagry',
    category: 'Coastal & Heritage Port',
    coordinates: '6.4549° N, 3.3887° E',
    coords: { x: 30, y: 84 },
    keyFeature: 'Iga Idunganran (Palace of the Oba of Lagos), Adamu Orisha (Eyo Festival), & Isale Eko shrines',
    significance: 'The royal maritime capital of Lagos, home to the Oba of Lagos and the world-famous white-robed Eyo Masquerades.',
    description: 'Isale Eko is the ancient heart of Lagos where royal lineages, guild houses, and sacred shrines have thrived for centuries. It hosts the breathtaking Eyo Masquerade procession which honors departing elders.',
    spiritualResonance: 'Ancestral white light, oceanic commerce (Olokun/Yemaya), and vibrant urban royalty.',
    imageUrl: '/src/assets/images/candomble_ledger_1784469997756.jpg'
  },
  {
    id: 'badagry-port',
    name: 'Bàdágry Heritage Port',
    yorubaName: 'Bàdágry (Àgbádárígì)',
    phonetics: 'bah-dah-gree',
    location: 'Badagry, Lagos State, Nigeria',
    state: 'Lagos',
    region: 'Heartland',
    subRegionId: 'eko-badagry',
    category: 'Coastal & Heritage Port',
    coordinates: '6.4167° N, 2.8833° E',
    coords: { x: 18, y: 86 },
    keyFeature: 'Point of No Return (Gberefu Island), Mobee Slave Relics Museum, & First Storey Building (1845)',
    significance: 'Sacred port of memory, reconciliation, and resilience marking the transatlantic passage and early literacy in Nigeria.',
    description: 'Founded in the 15th century as a coastal trade post. Badagry retains profound historical landmarks including the Slave Route to Gberefu Island, ancient well of attenuation, and the site where Samuel Ajayi Crowther translated the Bible into written Yoruba.',
    spiritualResonance: 'Transatlantic remembrance, healing of ancestral wounds, and linguistic renaissance.',
    imageUrl: '/src/assets/images/adire_fabric_textile_1783900863953.jpg'
  },

  // --- Diaspora ---
  {
    id: 'casa-branca',
    name: 'Terreiro Casa Branca',
    yorubaName: 'Ilê Axé Iyá Nassô Oká',
    phonetics: 'ee-lay ah-shay ee-yah nah-so aw-kah',
    location: 'Salvador da Bahia, Brazil',
    state: 'Bahia (Brazil)',
    region: 'Diaspora',
    subRegionId: 'diaspora-americas',
    category: 'Diaspora Sacred Site',
    coordinates: '12.9711° S, 38.5014° W',
    coords: { x: 50, y: 80 },
    keyFeature: 'Altar of the Orishas, sacred trees, and historic assembly hall',
    significance: 'The oldest Candomblé Ketu temple in Brazil, maintaining uninterrupted Yoruba liturgies.',
    description: 'Established in the early 19th century by liberated Afro-Brazilian Yoruba women. Casa Branca is a primary cradle where the ritual calendar, drums, dances, herbal healing secrets, and tonal Yoruba liturgical chants were preserved against colonial suppression.',
    spiritualResonance: 'Resurrection of Yoruba spiritual lineages across Atlantic deeps.',
    imageUrl: '/src/assets/images/candomble_ledger_1784469997756.jpg'
  },
  {
    id: 'regla-temple',
    name: 'Guanabacoa & Regla Shrines',
    yorubaName: 'Ilé Yemayá & Lucumí Centers',
    phonetics: 'ee-lay yeh-mah-yah',
    location: 'Havana, Cuba',
    state: 'Havana (Cuba)',
    region: 'Diaspora',
    subRegionId: 'diaspora-americas',
    category: 'Diaspora Sacred Site',
    coordinates: '23.1256° N, 82.3364° W',
    coords: { x: 30, y: 45 },
    keyFeature: 'Sacred Batá drum vaults and ancient Cabildo files',
    significance: 'The epicenters of Cuban Santería (Regla de Ocha) and Lucumí linguistic preservation.',
    description: 'In these historic port neighborhoods of Havana, enslaved and free Yoruba people organized mutual aid societies (Cabildos) under colonial rule. These structures allowed the Lucumí dialect (Yoruba) and Orisha systems to survive and flourish in Cuban society.',
    spiritualResonance: 'Oceanic deeps (Olokun/Yemaya) bridging continents through drumming logic.',
    imageUrl: '/src/assets/images/opon_ifa_board_1783900890681.jpg'
  },
  {
    id: 'oyotunji-village',
    name: 'Oyotunji African Village',
    yorubaName: 'Oyotunji',
    phonetics: 'aw-yaw-toon-jee',
    location: 'Sheldon, South Carolina, USA',
    state: 'South Carolina (USA)',
    region: 'Diaspora',
    subRegionId: 'diaspora-americas',
    category: 'Diaspora Settlement',
    coordinates: '32.6133° N, 80.7944° W',
    coords: { x: 22, y: 28 },
    keyFeature: 'Yoruba-styled palace, courtyard layout, and traditional shrines',
    significance: 'First intentional Yoruba sovereign settlement founded in North America (1970).',
    description: 'Founded by Oba Efuntola Oseijeman Adelabu Adefunmi I to establish an autonomous cultural enclave. It serves as a spiritual training ground and cultural pilgrimage site for African Americans looking to reclaim their Yoruba heritage and systems of governance.',
    spiritualResonance: 'Conscious cultural resurrection and sovereign self-determination.',
    imageUrl: '/src/assets/images/ade_oba_crown_1783900902372.jpg'
  }
];


const YorubaMap: React.FC = () => {
  const toast = useToast();
  const [selectedLandmark, setSelectedLandmark] = useState<Landmark>(LANDMARKS[0]);
  const [regionFilter, setRegionFilter] = useState<'All' | 'Heartland' | 'Diaspora'>('All');
  const [selectedSubRegionId, setSelectedSubRegionId] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mapType, setMapType] = useState<'Heartland' | 'Diaspora'>('Heartland');

  // Global search listener
  useEffect(() => {
    const handleGlobalSelect = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail && customEvent.detail.type === 'landmark') {
        const landmarkId = customEvent.detail.id;
        const matched = LANDMARKS.find(l => l.id === landmarkId);
        if (matched) {
          setSelectedLandmark(matched);
          setMapType(matched.region);
          setRegionFilter('All');
          setSelectedSubRegionId('all');
          setCategoryFilter('All');
          setSearchQuery('');
          setActiveTab('overview');
          setProjectionResult('');
        }
      }
    };
    window.addEventListener('ooduaverse-search-select', handleGlobalSelect);
    return () => window.removeEventListener('ooduaverse-search-select', handleGlobalSelect);
  }, []);

  // TTS Voice states
  const [isPronouncing, setIsPronouncing] = useState(false);

  // Gemini AI Projection states
  const [isProjecting, setIsProjecting] = useState(false);
  const [projectionResult, setProjectionResult] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'overview' | 'projection' | 'maps_grounding'>('overview');

  // Google Maps Grounding states
  const [mapsQuery, setMapsQuery] = useState<string>('');
  const [isSearchingMaps, setIsSearchingMaps] = useState<boolean>(false);
  const [mapsResult, setMapsResult] = useState<MapsGroundingResult | null>(null);

  // Oja-Oba City-State Modal state
  const [isOjaObaModalOpen, setIsOjaObaModalOpen] = useState<boolean>(false);
  const [isCuratorWizardOpen, setIsCuratorWizardOpen] = useState<boolean>(false);
  const [selectedOjaCityId, setSelectedOjaCityId] = useState<string>('central-oyo');

  // Full Screen Map modal state for touch / mobile / desktop
  const [isFullScreenMap, setIsFullScreenMap] = useState<boolean>(false);
  const [isMobileDossierOpen, setIsMobileDossierOpen] = useState<boolean>(false);

  const openOjaObaForCity = (subRegionId?: string) => {
    const cityId = subRegionId || selectedLandmark.subRegionId || 'central-oyo';
    setSelectedOjaCityId(cityId);
    setIsOjaObaModalOpen(true);
  };

  const openCuratorWizardForCity = (subRegionId?: string) => {
    const cityId = subRegionId || selectedLandmark.subRegionId || 'central-oyo';
    setSelectedOjaCityId(cityId);
    setIsCuratorWizardOpen(true);
  };

  const handleSearchMapsGrounding = async (queryToSearch?: string) => {
    const q = (queryToSearch || mapsQuery || selectedLandmark.name).trim();
    if (!q) return;
    setIsSearchingMaps(true);
    setMapsResult(null);
    try {
      const result = await searchLocationsWithMapsGrounding(q);
      setMapsResult(result);
    } catch (err) {
      toast.error('Failed to query live Google Maps spatial data.', 'Maps Grounding Error');
    } finally {
      setIsSearchingMaps(false);
    }
  };

  const svgRef = useRef<SVGSVGElement>(null);
  const zoomBehaviorRef = useRef<any>(null);
  const [hoveredLandmark, setHoveredLandmark] = useState<Landmark | null>(null);
  const [tooltipCoords, setTooltipCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const filteredLandmarks = LANDMARKS.filter(landmark => {
    const matchesRegion = regionFilter === 'All' || landmark.region === regionFilter;
    const matchesSubRegion = selectedSubRegionId === 'all' || landmark.subRegionId === selectedSubRegionId;
    const matchesCategory = categoryFilter === 'All' || landmark.category === categoryFilter;
    const matchesSearch = landmark.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          landmark.yorubaName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          landmark.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          landmark.state.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesRegion && matchesSubRegion && matchesCategory && matchesSearch;
  });

  const activeSubRegion = YORUBA_SUB_REGIONS.find(r => r.id === selectedSubRegionId);

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const mainGroup = svg.append('g').attr('class', 'map-content');

    const zoomBehavior = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 8])
      .translateExtent([[0, 0], [100, 100]])
      .on('zoom', (event) => {
        mainGroup.attr('transform', event.transform);
      });

    zoomBehaviorRef.current = zoomBehavior;
    svg.call(zoomBehavior);

    if (mapType === 'Heartland') {
      // 1. Draw Gulf of Guinea (Coastal line)
      mainGroup.append('path')
        .attr('d', 'M 5,85 Q 30,78 60,82 T 95,85 L 95,100 L 5,100 Z')
        .attr('fill', 'rgba(14, 165, 233, 0.08)')
        .attr('stroke', 'rgba(14, 165, 233, 0.25)')
        .attr('stroke-width', '0.5');

      // 2. Interactive Yoruba Sub-Region Polygons
      const regionsGroup = mainGroup.append('g').attr('class', 'sub-regions-layer');

      regionsGroup.selectAll('.sub-region-path')
        .data(YORUBA_SUB_REGIONS)
        .enter()
        .append('path')
        .attr('class', 'sub-region-path')
        .attr('d', r => r.pathD)
        .attr('fill', r => selectedSubRegionId === r.id ? 'rgba(234, 179, 8, 0.16)' : 'rgba(255, 255, 255, 0.025)')
        .attr('stroke', r => selectedSubRegionId === r.id ? '#eab308' : 'rgba(234, 179, 8, 0.25)')
        .attr('stroke-width', r => selectedSubRegionId === r.id ? '0.7' : '0.35')
        .attr('stroke-dasharray', r => selectedSubRegionId === r.id ? 'none' : '1.5 1')
        .style('cursor', 'pointer')
        .on('click', (event, r) => {
          setSelectedSubRegionId(r.id);
          const firstTown = LANDMARKS.find(l => l.subRegionId === r.id);
          if (firstTown) {
            handleSelectLandmark(firstTown);
          }
        })
        .on('mouseover', function(event, r) {
          d3.select(this)
            .attr('fill', 'rgba(234, 179, 8, 0.22)')
            .attr('stroke', '#eab308')
            .attr('stroke-width', '0.6');
        })
        .on('mouseleave', function(event, r) {
          const isSelected = selectedSubRegionId === r.id;
          d3.select(this)
            .attr('fill', isSelected ? 'rgba(234, 179, 8, 0.16)' : 'rgba(255, 255, 255, 0.025)')
            .attr('stroke', isSelected ? '#eab308' : 'rgba(234, 179, 8, 0.25)')
            .attr('stroke-width', isSelected ? '0.7' : '0.35');
        });

      // Sub-Region labels
      YORUBA_SUB_REGIONS.forEach(r => {
        regionsGroup.append('text')
          .attr('x', r.centerCoords.x)
          .attr('y', r.centerCoords.y)
          .attr('class', 'text-[2.2px] font-bold fill-slate-400/60 tracking-wider font-display select-none pointer-events-none')
          .attr('text-anchor', 'middle')
          .text(r.name.split(' ')[0].toUpperCase());
      });

      // 3. Ancient Rivers
      mainGroup.append('path')
        .attr('d', 'M 50,10 Q 55,25 65,40 T 78,80')
        .attr('fill', 'none')
        .attr('stroke', 'rgba(14, 165, 233, 0.22)')
        .attr('stroke-width', '0.6')
        .attr('stroke-dasharray', '2 2');

      mainGroup.append('path')
        .attr('d', 'M 30,50 Q 32,58 35,68 T 40,82')
        .attr('fill', 'none')
        .attr('stroke', 'rgba(14, 165, 233, 0.18)')
        .attr('stroke-width', '0.5');

    } else {
      // Diaspora Map
      const continents = [
        { d: 'M 5,10 Q 15,12 20,25 T 10,40 Z', fill: 'rgba(255,255,255,0.015)', stroke: 'rgba(255,255,255,0.05)' },
        { d: 'M 22,40 Q 28,42 32,45 T 26,48 Z', fill: 'rgba(255,255,255,0.02)', stroke: 'rgba(255,255,255,0.07)' },
        { d: 'M 15,55 Q 35,55 45,70 T 30,95 Z', fill: 'rgba(255,255,255,0.015)', stroke: 'rgba(255,255,255,0.05)' },
        { d: 'M 70,30 Q 85,25 95,40 T 78,85 Z', fill: 'rgba(255,255,255,0.015)', stroke: 'rgba(255,255,255,0.05)' }
      ];

      continents.forEach(c => {
        mainGroup.append('path')
          .attr('d', c.d)
          .attr('fill', c.fill)
          .attr('stroke', c.stroke)
          .attr('stroke-width', '0.3');
      });

      // 2. Nigeria Center Origin
      const originGroup = mainGroup.append('g').attr('class', 'origin-point');
      originGroup.append('circle')
        .attr('cx', 80)
        .attr('cy', 50)
        .attr('r', 1)
        .attr('fill', '#ef4444');

      originGroup.append('circle')
        .attr('cx', 80)
        .attr('cy', 50)
        .attr('r', 4)
        .attr('fill', 'none')
        .attr('stroke', '#ef4444')
        .attr('stroke-width', '0.25')
        .attr('class', 'animate-pulse')
        .style('transform-origin', '80px 50px');

      originGroup.append('text')
        .attr('x', 80)
        .attr('y', 46)
        .attr('text-anchor', 'middle')
        .attr('class', 'text-[2.2px] font-extrabold fill-yellow-500 tracking-widest font-display select-none pointer-events-none')
        .text('YORÙBÁLAND');

      // 3. Curved Spiritual Bridges (Arcs)
      const bridges = [
        { d: 'M 80,50 Q 50,45 22,28' }, // South Carolina
        { d: 'M 80,50 Q 55,50 30,45' }, // Havana Cuba
        { d: 'M 80,50 Q 65,65 50,80' }  // Bahia Brazil
      ];

      bridges.forEach(b => {
        mainGroup.append('path')
          .attr('d', b.d)
          .attr('fill', 'none')
          .attr('stroke', 'rgba(234, 179, 8, 0.4)')
          .attr('stroke-width', '0.35')
          .attr('stroke-dasharray', '2 1.5')
          .attr('class', 'spiritual-arc');
      });

      mainGroup.append('text')
        .attr('x', 48)
        .attr('y', 41)
        .attr('text-anchor', 'middle')
        .attr('class', 'text-[1.8px] fill-slate-500 font-medium select-none pointer-events-none')
        .attr('transform', 'rotate(-12, 48, 41)')
        .text('Bridge of the Orishas');
    }

    // 4. Draw Landmark Pins with D3 Data Binding
    const mapNodes = filteredLandmarks.filter(l => l.region === mapType);
    let visitedIds: string[] = [];
    try {
      const visitedSaved = localStorage.getItem('ooduaverse_visited_landmarks');
      visitedIds = visitedSaved ? JSON.parse(visitedSaved) : [];
    } catch (e) {
      console.error(e);
    }

    const pinGroups = mainGroup.selectAll('.landmark-pin')
      .data(mapNodes)
      .enter()
      .append('g')
      .attr('class', 'landmark-pin')
      .style('cursor', 'pointer')
      .on('click', (event, d: Landmark) => {
        handleSelectLandmark(d);
      })
      .on('mouseover', function(event, d: Landmark) {
        setHoveredLandmark(d);
        const bounds = svgRef.current?.getBoundingClientRect();
        if (bounds) {
          setTooltipCoords({
            x: event.clientX - bounds.left,
            y: event.clientY - bounds.top
          });
        }
        
        d3.select(this).select('.main-circle')
          .transition()
          .duration(200)
          .attr('r', 1.8)
          .attr('fill', '#ef4444');
          
        d3.select(this).select('.label-text')
          .transition()
          .duration(200)
          .style('fill', '#eab308')
          .style('font-weight', 'bold');
      })
      .on('mousemove', (event) => {
        const bounds = svgRef.current?.getBoundingClientRect();
        if (bounds) {
          setTooltipCoords({
            x: event.clientX - bounds.left,
            y: event.clientY - bounds.top
          });
        }
      })
      .on('mouseleave', function(event, d: Landmark) {
        setHoveredLandmark(null);
        
        const isActive = selectedLandmark?.id === d.id;
        d3.select(this).select('.main-circle')
          .transition()
          .duration(200)
          .attr('r', 1.2)
          .attr('fill', isActive ? '#ef4444' : '#eab308');
          
        d3.select(this).select('.label-text')
          .transition()
          .duration(200)
          .style('fill', isActive ? '#eab308' : 'rgba(255,255,255,0.7)');
      });

    // Outer pulsing circle
    pinGroups.append('circle')
      .attr('cx', d => d.coords.x)
      .attr('cy', d => d.coords.y)
      .attr('r', d => (selectedLandmark?.id === d.id ? 3.5 : 1.8))
      .attr('fill', 'none')
      .attr('stroke', '#eab308')
      .attr('stroke-width', '0.35')
      .attr('class', d => (selectedLandmark?.id === d.id ? 'animate-ping' : ''))
      .style('transform-origin', d => `${d.coords.x}px ${d.coords.y}px`);

    // Solid inner pin circle
    pinGroups.append('circle')
      .attr('class', 'main-circle')
      .attr('cx', d => d.coords.x)
      .attr('cy', d => d.coords.y)
      .attr('r', 1.2)
      .attr('fill', d => (selectedLandmark?.id === d.id ? '#ef4444' : visitedIds.includes(d.id) ? '#10b981' : '#eab308'))
      .style('transform-origin', d => `${d.coords.x}px ${d.coords.y}px`);

    // Tiny category icon shape for the active node
    pinGroups.filter(d => selectedLandmark?.id === d.id)
      .append('path')
      .attr('d', d => `M ${d.coords.x - 3} ${d.coords.y} L ${d.coords.x + 3} ${d.coords.y} M ${d.coords.x} ${d.coords.y - 3} L ${d.coords.x} ${d.coords.y + 3}`)
      .attr('stroke', '#eab308')
      .attr('stroke-width', '0.25')
      .attr('class', 'animate-spin')
      .style('transform-origin', d => `${d.coords.x}px ${d.coords.y}px`)
      .style('animation-duration', '8s');

    // Site text label
    pinGroups.append('text')
      .attr('class', 'label-text')
      .attr('x', d => d.coords.x)
      .attr('y', d => d.coords.y - 3.2)
      .attr('text-anchor', 'middle')
      .style('font-size', '2.2px')
      .style('font-family', 'Space Grotesk, sans-serif')
      .style('fill', d => (selectedLandmark?.id === d.id ? '#eab308' : visitedIds.includes(d.id) ? '#a7f3d0' : 'rgba(255,255,255,0.7)'))
      .style('font-weight', d => (selectedLandmark?.id === d.id || visitedIds.includes(d.id) ? 'bold' : 'normal'))
      .style('pointer-events', 'none')
      .style('user-select', 'none')
      .text(d => (visitedIds.includes(d.id) ? '✓ ' : '') + d.yorubaName);

    // Zoom programmatic camera translation to active landmark
    if (selectedLandmark && selectedLandmark.region === mapType) {
      const { x, y } = selectedLandmark.coords;
      const scale = 2.5;
      const tx = 50 - scale * x;
      const ty = 50 - scale * y;

      svg.transition()
        .duration(850)
        .ease(d3.easeCubicInOut)
        .call(
          zoomBehavior.transform,
          d3.zoomIdentity.translate(tx, ty).scale(scale)
        );
    } else {
      svg.transition()
        .duration(500)
        .call(zoomBehavior.transform, d3.zoomIdentity);
    }

  }, [mapType, selectedLandmark, filteredLandmarks, regionFilter, searchQuery, categoryFilter]);

  const handleZoomIn = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(350)
        .call(zoomBehaviorRef.current.scaleBy, 1.5);
    }
  };

  const handleZoomOut = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(350)
        .call(zoomBehaviorRef.current.scaleBy, 1 / 1.5);
    }
  };

  const handleZoomReset = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(600)
        .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
    }
  };

  const handlePronounce = async (word: string) => {
    if (isPronouncing) return;
    setIsPronouncing(true);
    try {
      const base64 = await generateTextToSpeech(word);
      const audioBytes = decode(base64);
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) throw new Error("AudioContext not supported");
      const ctx = new AudioCtx();
      const buffer = await decodeAudioData(audioBytes, ctx, 24000, 1);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      source.onended = () => {
        setIsPronouncing(false);
      };
    } catch (error) {
      console.error("Failed to pronounce:", error);
      setIsPronouncing(false);
    }
  };

  const handleAIProjection = async (landmark: Landmark) => {
    setIsProjecting(true);
    setProjectionResult('');
    setActiveTab('projection');
    try {
      const result = await generateLandmarkProjection(landmark.name, landmark.category);
      setProjectionResult(result);
    } catch (error) {
      console.error("Failed to fetch projection:", error);
      setProjectionResult("System error. DeltaOS neural relays are busy. Try again soon.");
    } finally {
      setIsProjecting(false);
    }
  };

  const handleSelectLandmark = (landmark: Landmark) => {
    setSelectedLandmark(landmark);
    setActiveTab('overview');
    setProjectionResult('');

    try {
      const saved = localStorage.getItem('ooduaverse_visited_landmarks');
      const visited: string[] = saved ? JSON.parse(saved) : [];
      if (!visited.includes(landmark.id)) {
        const updated = [...visited, landmark.id];
        localStorage.setItem('ooduaverse_visited_landmarks', JSON.stringify(updated));
        window.dispatchEvent(new Event('ooduaverse-points-updated'));
        toast.success(`You explored ${landmark.name}! Earned +50 Culture Points.`, 'Ìṣípayá (Exploration Earned)');
      }
    } catch (e) {
      console.error('Error tracking visited landmark:', e);
    }
  };

  return (
    <div className="bg-theme-card border border-theme-border rounded-2xl p-4 sm:p-6 shadow-2xl transition-all duration-300">
      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* Left Side: Dynamic Map & Filters */}
        <div className="flex-1 flex flex-col space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-theme-border pb-4">
            <div>
              <h3 className="text-2xl font-bold font-display text-theme-primary">Sacred Geographies</h3>
              <p className="text-xs text-theme-secondary">Navigate the ley-lines of Yoruba cultural memory across worlds.</p>
            </div>
            
            {/* View Switcher */}
            <div className="flex bg-theme-main/60 border border-theme-border p-1 rounded-xl">
              <button
                onClick={() => { setMapType('Heartland'); setRegionFilter('Heartland'); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-300 cursor-pointer ${
                  mapType === 'Heartland'
                    ? 'bg-theme-accent text-slate-950 shadow-md font-bold'
                    : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                Heartland (Nigeria)
              </button>
              <button
                onClick={() => { setMapType('Diaspora'); setRegionFilter('Diaspora'); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-300 cursor-pointer ${
                  mapType === 'Diaspora'
                    ? 'bg-theme-accent text-slate-950 shadow-md font-bold'
                    : 'text-theme-secondary hover:text-theme-primary'
                }`}
              >
                Diaspora Bridges
              </button>
            </div>
          </div>

          {/* Filtering row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search historical sites..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-theme-main/40 border border-theme-border rounded-xl pl-3 pr-20 py-2 text-sm text-theme-primary placeholder-theme-secondary focus:outline-none focus:border-theme-accent transition-colors duration-300"
              />
              <div className="absolute inset-y-0 right-0 pr-2 flex items-center">
                <VoiceSearchButton
                  onResult={(text) => setSearchQuery(text)}
                  size="sm"
                />
              </div>
            </div>
            
            <select
              value={regionFilter}
              onChange={(e) => {
                const val = e.target.value as any;
                setRegionFilter(val);
                if (val !== 'All') setMapType(val);
              }}
              className="bg-theme-main/40 border border-theme-border rounded-xl px-3 py-2 text-sm text-theme-primary focus:outline-none focus:border-theme-accent transition-colors duration-300"
            >
              <option value="All" className="bg-slate-900 text-white">All Regions</option>
              <option value="Heartland" className="bg-slate-900 text-white">Yorùbá Heartland</option>
              <option value="Diaspora" className="bg-slate-900 text-white">Atlantic Diaspora</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-theme-main/40 border border-theme-border rounded-xl px-3 py-2 text-sm text-theme-primary focus:outline-none focus:border-theme-accent transition-colors duration-300"
            >
              <option value="All" className="bg-slate-900 text-white">All Categories</option>
              <option value="Sacred Origin" className="bg-slate-900 text-white">Sacred Origin</option>
              <option value="Sacred Grove" className="bg-slate-900 text-white">Sacred Grove</option>
              <option value="Royal Capital" className="bg-slate-900 text-white">Royal Capital</option>
              <option value="Historical Monument" className="bg-slate-900 text-white">Historical Monument</option>
              <option value="Hill Settlement" className="bg-slate-900 text-white">Hill Settlement</option>
              <option value="Diaspora Sacred Site" className="bg-slate-900 text-white">Diaspora Sacred Site</option>
              <option value="Diaspora Settlement" className="bg-slate-900 text-white">Diaspora Settlement</option>
            </select>
          </div>

          {/* Sub-Regions Navigation Bar & Active Spotlight Banner */}
          {mapType === 'Heartland' && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <button
                  onClick={() => setSelectedSubRegionId('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                    selectedSubRegionId === 'all'
                      ? 'bg-theme-accent text-slate-950 font-bold shadow-md'
                      : 'bg-theme-main/40 text-theme-secondary hover:text-theme-primary border border-theme-border/60'
                  }`}
                >
                  All Sub-Regions (22 Towns)
                </button>
                {YORUBA_SUB_REGIONS.map(reg => (
                  <button
                    key={reg.id}
                    onClick={() => {
                      setSelectedSubRegionId(reg.id);
                      const matched = LANDMARKS.find(l => l.subRegionId === reg.id);
                      if (matched) setSelectedLandmark(matched);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                      selectedSubRegionId === reg.id
                        ? 'bg-theme-accent text-slate-950 font-bold shadow-md'
                        : 'bg-theme-main/40 text-theme-secondary hover:text-theme-primary border border-theme-border/60'
                    }`}
                  >
                    {reg.name}
                  </button>
                ))}
              </div>

              {/* Sub-Region Active Spotlight Banner */}
              {activeSubRegion && (
                <div className="p-3 bg-theme-accent/5 border border-theme-accent/20 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-fade-in">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-theme-accent text-sm">{activeSubRegion.name}</span>
                      <span className="text-[10px] px-2 py-0.5 bg-theme-accent/15 text-theme-accent rounded-full border border-theme-accent/30 font-medium">
                        {activeSubRegion.states}
                      </span>
                    </div>
                    <p className="text-theme-secondary text-[11px] mt-0.5 line-clamp-1">
                      Capital: <span className="text-theme-primary font-medium">{activeSubRegion.capital}</span> • Ruler: <span className="text-theme-primary font-medium">{activeSubRegion.rulerTitle}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openOjaObaForCity(activeSubRegion.id)}
                      className="px-3 py-1.5 bg-theme-accent hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <span>🏛️ Enter Ọjà-Ọba</span>
                    </button>

                    {/* Towns in this sub-region quick picker */}
                    <div className="flex flex-wrap gap-1">
                      {LANDMARKS.filter(l => l.subRegionId === activeSubRegion.id).map(town => (
                        <button
                          key={town.id}
                          onClick={() => handleSelectLandmark(town)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition-all duration-200 cursor-pointer ${
                            selectedLandmark.id === town.id
                              ? 'bg-red-500 text-white font-bold shadow-sm'
                              : 'bg-theme-card/80 text-theme-primary hover:bg-theme-accent/20 border border-theme-border'
                          }`}
                        >
                          📍 {town.yorubaName}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Interactive Vector Map Container */}
          <div className="relative h-[340px] xs:h-[400px] sm:h-[460px] md:h-[500px] lg:h-[560px] w-full bg-theme-main/40 border border-theme-border rounded-2xl overflow-hidden flex items-center justify-center p-2 group transition-all duration-300 shadow-inner select-none touch-none">
            
            {/* Grid Pattern Background */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

            {/* D3 Rendered Map SVG */}
            <svg
              ref={svgRef}
              viewBox="0 0 100 100"
              className="w-full h-full transition-all duration-500 text-theme-accent cursor-grab active:cursor-grabbing"
            />

            {/* Floating Zoom & Responsiveness Controls */}
            <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
              <button
                onClick={() => setIsFullScreenMap(true)}
                className="w-9 h-9 flex items-center justify-center bg-slate-900/90 hover:bg-theme-accent hover:text-slate-950 border border-theme-border/60 rounded-xl text-white font-bold text-xs transition-all duration-200 cursor-pointer backdrop-blur shadow-md"
                title="Expand Full Screen Map"
              >
                ⤢
              </button>
              <button
                onClick={handleZoomIn}
                className="w-9 h-9 flex items-center justify-center bg-slate-900/90 hover:bg-theme-accent hover:text-slate-950 border border-theme-border/60 rounded-xl text-white font-bold text-base transition-all duration-200 cursor-pointer backdrop-blur shadow-md"
                title="Zoom In"
              >
                +
              </button>
              <button
                onClick={handleZoomOut}
                className="w-9 h-9 flex items-center justify-center bg-slate-900/90 hover:bg-theme-accent hover:text-slate-950 border border-theme-border/60 rounded-xl text-white font-bold text-base transition-all duration-200 cursor-pointer backdrop-blur shadow-md"
                title="Zoom Out"
              >
                −
              </button>
              <button
                onClick={handleZoomReset}
                className="w-9 h-9 flex items-center justify-center bg-slate-900/90 hover:bg-theme-accent hover:text-slate-950 border border-theme-border/60 rounded-xl text-white text-xs font-semibold transition-all duration-200 cursor-pointer backdrop-blur shadow-md"
                title="Reset View"
              >
                ⟲
              </button>
            </div>

            {/* Dynamic Glassmorphic Tooltip (Clamped inside map view) */}
            {hoveredLandmark && (
              <div
                className="absolute z-20 pointer-events-none bg-slate-950/95 border border-yellow-500/40 rounded-xl p-3 shadow-2xl backdrop-blur-md max-w-[210px] transition-all duration-150 animate-fade-in"
                style={{
                  left: `${Math.min(Math.max(10, tooltipCoords.x - 100), 240)}px`,
                  top: `${Math.max(10, tooltipCoords.y - 65)}px`,
                }}
              >
                <div className="font-display font-bold text-xs text-yellow-400 mb-0.5 flex items-center gap-1">
                  <span>📍</span>
                  <span>{hoveredLandmark.yorubaName}</span>
                </div>
                <div className="text-[9px] text-slate-400 font-medium mb-1">
                  {hoveredLandmark.location} ({hoveredLandmark.state})
                </div>
                <p className="text-[10px] text-slate-300 leading-snug font-sans line-clamp-2">
                  {hoveredLandmark.significance}
                </p>
              </div>
            )}

            {/* Floating Map Legend (Collapsible / Responsive) */}
            <div className="absolute bottom-3 left-3 bg-theme-card/95 border border-theme-border py-1.5 px-2.5 rounded-xl text-[10px] space-y-1 backdrop-blur shadow-md pointer-events-none transition-all duration-300 z-10 hidden sm:block">
              <div className="font-semibold text-theme-primary border-b border-theme-border/50 pb-1 mb-1 font-display flex items-center gap-1">
                <span>🗺️</span>
                <span>Sacred Map Ley-Lines</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-theme-accent"></span>
                <span className="text-theme-secondary">Cultural Heritage Site</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                <span className="text-theme-secondary">Active Focus: {selectedLandmark.yorubaName}</span>
              </div>
            </div>

            {/* Mobile Quick Action Floating Inspector Sheet (lg:hidden) */}
            <div className="absolute bottom-3 right-3 left-3 lg:hidden bg-slate-950/90 border border-amber-500/40 rounded-xl p-2.5 shadow-2xl backdrop-blur-md z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 overflow-hidden">
                <img
                  src={selectedLandmark.imageUrl}
                  alt={selectedLandmark.name}
                  className="w-10 h-10 rounded-lg object-cover shrink-0 border border-amber-500/30"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white font-display truncate">
                    {selectedLandmark.name}
                  </div>
                  <div className="text-[10px] font-mono text-amber-400 truncate">
                    {selectedLandmark.yorubaName} ({selectedLandmark.location})
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  const dossierEl = document.getElementById('landmark-dossier-panel');
                  if (dossierEl) dossierEl.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-2.5 py-1.5 bg-amber-500 text-slate-950 font-bold font-mono rounded-lg text-[10px] shrink-0 uppercase tracking-wider hover:bg-amber-400 cursor-pointer shadow"
              >
                📖 Dossier ↓
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Landmark Cultural Dossier Panel */}
        <div id="landmark-dossier-panel" className="w-full lg:w-[380px] bg-theme-main/30 border border-theme-border rounded-2xl p-5 flex flex-col space-y-4 transition-all duration-300">
          
          {/* Main header info */}
          <div className="border-b border-theme-border pb-4 space-y-2">
            <span className="inline-block px-2.5 py-0.5 bg-theme-accent/10 border border-theme-accent/20 text-theme-accent rounded-full text-[10px] font-bold tracking-wider uppercase">
              {selectedLandmark.category}
            </span>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-2xl font-bold font-display text-theme-primary leading-tight">{selectedLandmark.name}</h4>
                <p className="text-xs text-theme-secondary italic">{selectedLandmark.location}</p>
              </div>
              
              {/* Pronunciation audio button */}
              <button
                onClick={() => handlePronounce(selectedLandmark.yorubaName)}
                disabled={isPronouncing}
                className={`p-2 bg-theme-card hover:bg-theme-accent hover:text-slate-950 border border-theme-border hover:border-transparent text-theme-accent rounded-xl transition-all duration-300 cursor-pointer ${isPronouncing ? 'animate-pulse' : ''}`}
                title="Pronounce Yoruba Name"
              >
                <SpeakerIcon />
              </button>
            </div>
            
            <div className="flex items-center gap-1.5 text-xs text-theme-secondary/80">
              <span className="font-mono text-[10px] bg-theme-card px-1.5 py-0.5 border border-theme-border rounded">Phonetics:</span>
              <span className="italic font-medium text-theme-primary">{selectedLandmark.phonetics}</span>
            </div>
          </div>

          {/* Dossier Tabs */}
          <div className="flex border-b border-theme-border/60">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex-1 pb-2 text-[11px] font-semibold tracking-wide transition-all duration-200 cursor-pointer ${
                activeTab === 'overview'
                  ? 'border-b-2 border-theme-accent text-theme-primary'
                  : 'text-theme-secondary hover:text-theme-primary'
              }`}
            >
              Preserved
            </button>
            <button
              onClick={() => {
                if (!projectionResult && !isProjecting) {
                  handleAIProjection(selectedLandmark);
                } else {
                  setActiveTab('projection');
                }
              }}
              className={`flex-1 pb-2 text-[11px] font-semibold tracking-wide transition-all duration-200 flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'projection'
                  ? 'border-b-2 border-theme-accent text-theme-primary'
                  : 'text-theme-secondary hover:text-theme-primary'
              }`}
            >
              <BrainIcon />
              <span>DeltaOS</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('maps_grounding');
                if (!mapsResult && !isSearchingMaps) {
                  setMapsQuery(selectedLandmark.name);
                  handleSearchMapsGrounding(selectedLandmark.name);
                }
              }}
              className={`flex-1 pb-2 text-[11px] font-semibold tracking-wide transition-all duration-200 flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'maps_grounding'
                  ? 'border-b-2 border-theme-accent text-theme-primary'
                  : 'text-theme-secondary hover:text-theme-primary'
              }`}
            >
              <span>🗺️ Maps Live</span>
            </button>
          </div>

          {/* Tab Content Display */}
          <div className="flex-1 min-h-[220px] overflow-y-auto pr-1">
            {activeTab === 'overview' ? (
              <div className="space-y-4 animate-fade-in text-sm">
                
                {/* Visual Image Card with customizable referer and seed */}
                <div className="relative rounded-xl overflow-hidden border border-theme-border h-36 shadow-md">
                  <img
                    src={selectedLandmark.imageUrl}
                    alt={selectedLandmark.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-2.5">
                    <span className="text-[10px] font-mono text-white/70">Coords: {selectedLandmark.coordinates}</span>
                  </div>
                </div>

                {/* Descriptions */}
                <div className="space-y-3">
                  <div>
                    <h5 className="text-[11px] font-mono font-bold tracking-widest text-theme-accent uppercase mb-1">Cultural Narrative</h5>
                    <p className="text-theme-primary/90 leading-relaxed text-xs sm:text-sm">{selectedLandmark.description}</p>
                  </div>
                  <div>
                    <h5 className="text-[11px] font-mono font-bold tracking-widest text-theme-accent uppercase mb-1">Ancestral Resonance</h5>
                    <p className="text-theme-secondary leading-relaxed text-xs sm:text-sm">{selectedLandmark.spiritualResonance}</p>
                  </div>
                  <div className="p-2.5 bg-theme-card/60 border border-theme-border/80 rounded-lg space-y-1">
                    <span className="text-[10px] font-bold text-theme-primary uppercase">Primary Artifact/Feature</span>
                    <p className="text-xs text-theme-secondary">{selectedLandmark.keyFeature}</p>
                  </div>

                  {/* Ọjà-Ọba Sovereign Trade Center Card */}
                  <div className="p-3 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent border border-amber-500/30 rounded-xl space-y-2 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="text-base">🏛️</span>
                        <div>
                          <span className="text-[10px] font-mono text-amber-400 font-bold uppercase block">
                            City-State Ọjà-Ọba
                          </span>
                          <span className="text-xs font-bold text-theme-primary">
                            {selectedLandmark.state} Sovereign Market
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-theme-secondary">
                      Trade commodities, artisan crafts, and onboard local guild vendors for {selectedLandmark.name}.
                    </p>

                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        onClick={() => openOjaObaForCity(selectedLandmark.subRegionId)}
                        className="flex-1 py-2 bg-theme-accent hover:bg-amber-300 text-slate-950 font-extrabold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>🛍️ Enter Ọjà-Ọba</span>
                      </button>
                      <button
                        onClick={() => openCuratorWizardForCity(selectedLandmark.subRegionId)}
                        className="py-2 px-2.5 bg-slate-900/90 hover:bg-slate-950 border border-amber-500/50 text-amber-400 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
                        title="Curator Onboarding Wizard"
                      >
                        <span>🏛️ Curate</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : activeTab === 'projection' ? (
              <div className="space-y-4 animate-fade-in">
                {isProjecting ? (
                  <div className="flex flex-col items-center justify-center py-10 space-y-3">
                    <LoadingSpinner />
                    <div className="text-center">
                      <p className="text-xs text-theme-accent animate-pulse font-mono font-bold">TUNING NEURAL PROJECTION RELAYS...</p>
                      <p className="text-[10px] text-theme-secondary">Accessing deep Yoruba memory servers via DeltaOS</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-2 border-b border-theme-border pb-2">
                      <div className="p-1.5 bg-theme-accent/10 border border-theme-accent/20 rounded-lg text-theme-accent">
                        <BrainIcon />
                      </div>
                      <div>
                        <span className="text-[10px] font-mono text-theme-accent uppercase block">Interactive AI Analysis</span>
                        <span className="text-xs font-bold text-theme-primary">DeltaOS Cosmic Synthesis</span>
                      </div>
                    </div>
                    
                    <p className="text-theme-primary/95 leading-relaxed text-xs sm:text-sm whitespace-pre-wrap font-sans bg-theme-card/40 p-3 rounded-xl border border-theme-border">
                      {projectionResult}
                    </p>

                    <button
                      onClick={() => handleAIProjection(selectedLandmark)}
                      className="w-full py-2 bg-theme-card hover:bg-theme-accent hover:text-slate-950 text-theme-accent border border-theme-border hover:border-transparent rounded-xl text-xs font-semibold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <BrainIcon />
                      <span>Re-Project Spiritual Resonance</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Maps Grounding Tab */
              <div className="space-y-3 animate-fade-in text-sm">
                <div className="flex items-center gap-2 border-b border-theme-border pb-2">
                  <span className="text-lg">🗺️</span>
                  <div>
                    <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold block">Live Google Maps Grounding</span>
                    <span className="text-xs font-bold text-theme-primary">gemini-3.5-flash Spatial Intelligence</span>
                  </div>
                </div>

                {/* Search Bar */}
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={mapsQuery}
                    onChange={(e) => setMapsQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearchMapsGrounding()}
                    placeholder="Search any site or landmark..."
                    className="flex-1 bg-theme-card border border-theme-border rounded-xl px-2.5 py-1.5 text-xs text-theme-primary focus:outline-none focus:border-theme-accent"
                  />
                  <VoiceSearchButton
                    size="sm"
                    compact
                    onResult={(text) => {
                      setMapsQuery(text);
                      handleSearchMapsGrounding(text);
                    }}
                  />
                  <button
                    onClick={() => handleSearchMapsGrounding()}
                    disabled={isSearchingMaps}
                    className="px-3 py-1.5 bg-theme-accent text-slate-950 font-bold rounded-xl text-xs hover:bg-amber-300 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSearchingMaps ? '...' : 'Search'}
                  </button>
                </div>

                {/* Results display */}
                {isSearchingMaps ? (
                  <div className="flex flex-col items-center justify-center py-8 space-y-2">
                    <LoadingSpinner />
                    <p className="text-xs text-emerald-400 animate-pulse font-mono">Querying Google Maps Grounding...</p>
                  </div>
                ) : mapsResult ? (
                  <div className="space-y-3">
                    <div className="p-3 bg-theme-card/60 border border-theme-border rounded-xl text-xs text-theme-primary/90 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                      {mapsResult.text}
                    </div>

                    {/* Grounding Chunks & External Google Maps links */}
                    {mapsResult.groundingChunks.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-mono font-bold uppercase text-emerald-400 tracking-wider">Grounding Locations & Links:</span>
                        <div className="flex flex-col gap-1.5">
                          {mapsResult.groundingChunks.map((chunk, idx) => (
                            <a
                              key={idx}
                              href={chunk.uri || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(chunk.title || mapsQuery)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 bg-emerald-950/20 hover:bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-xs flex items-center justify-between text-emerald-300 transition-all group"
                            >
                              <div className="flex items-center gap-2 overflow-hidden">
                                <span>📍</span>
                                <span className="font-medium truncate">{chunk.title || 'View location on Google Maps'}</span>
                              </div>
                              <span className="text-[10px] font-mono text-emerald-400 group-hover:translate-x-0.5 transition-transform shrink-0">Open Map ↗</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-theme-secondary italic py-4 text-center">
                    Click Search or enter a custom location name to fetch live spatial data from Google Maps.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Quick Stats Footnote */}
          <div className="pt-3 border-t border-theme-border/60 flex items-center justify-between text-[10px] text-theme-secondary/80 font-mono">
            <span>Landmark Relays: Stable</span>
            <span>Region: {selectedLandmark.region}</span>
          </div>

        </div>

      </div>

      {/* City-State Oja-Oba Modal */}
      <OjaObaCityStateModal
        isOpen={isOjaObaModalOpen}
        onClose={() => setIsOjaObaModalOpen(false)}
        initialCityStateId={selectedOjaCityId}
      />

      {/* Fullscreen Interactive Map Overlay Modal */}
      {isFullScreenMap && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex flex-col p-3 sm:p-6 animate-fade-in text-left">
          {/* Header Controls */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-xl">🗺️</span>
              <div>
                <h3 className="text-base sm:text-lg font-bold font-display text-white">
                  OoduaVerse Immersive Map: {selectedLandmark.name}
                </h3>
                <p className="text-[10px] font-mono text-amber-400">
                  {selectedLandmark.yorubaName} ({selectedLandmark.location}) • Pinch / Touch Drag Zoom Active
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => openOjaObaForCity()}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono font-bold rounded-xl text-xs transition-all shadow"
              >
                🏛️ Enter Ọjà-Ọba
              </button>
              <button
                onClick={() => setIsFullScreenMap(false)}
                className="w-9 h-9 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-base font-bold flex items-center justify-center cursor-pointer"
                title="Exit Fullscreen Map"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Fullscreen Vector Viewport */}
          <div className="flex-1 my-3 bg-slate-900 border border-slate-800 rounded-2xl relative overflow-hidden flex items-center justify-center">
            {/* Background Grid */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

            <svg
              ref={svgRef}
              viewBox="0 0 100 100"
              className="w-full h-full text-amber-400 cursor-grab active:cursor-grabbing"
            />

            {/* Floating Controls */}
            <div className="absolute top-4 right-4 flex flex-col gap-2 z-10">
              <button
                onClick={handleZoomIn}
                className="w-10 h-10 bg-slate-950/90 border border-amber-500/40 text-white font-bold rounded-xl flex items-center justify-center text-lg hover:bg-amber-500 hover:text-slate-950 shadow-xl"
              >
                +
              </button>
              <button
                onClick={handleZoomOut}
                className="w-10 h-10 bg-slate-950/90 border border-amber-500/40 text-white font-bold rounded-xl flex items-center justify-center text-lg hover:bg-amber-500 hover:text-slate-950 shadow-xl"
              >
                −
              </button>
              <button
                onClick={handleZoomReset}
                className="w-10 h-10 bg-slate-950/90 border border-amber-500/40 text-amber-400 font-bold rounded-xl flex items-center justify-center text-xs hover:bg-amber-500 hover:text-slate-950 shadow-xl"
              >
                ⟲
              </button>
            </div>

            {/* Bottom Info Bar in Fullscreen */}
            <div className="absolute bottom-4 left-4 right-4 bg-slate-950/90 border border-amber-500/40 p-4 rounded-2xl backdrop-blur-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase text-amber-400 tracking-wider block">
                  {selectedLandmark.category}
                </span>
                <div className="text-sm font-bold text-white font-display">
                  {selectedLandmark.name} ({selectedLandmark.yorubaName})
                </div>
                <p className="text-slate-400 text-xs line-clamp-1">
                  {selectedLandmark.significance}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handlePronounce(selectedLandmark.yorubaName)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-amber-400 font-mono font-bold rounded-xl text-xs transition-all flex items-center gap-1"
                >
                  <SpeakerIcon />
                  <span>Pronounce</span>
                </button>
                <button
                  onClick={() => setIsFullScreenMap(false)}
                  className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono font-bold rounded-xl text-xs shadow"
                >
                  Return to Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Curator Onboarding Wizard Modal */}
      <CityStateCuratorWizardModal
        isOpen={isCuratorWizardOpen}
        onClose={() => setIsCuratorWizardOpen(false)}
        initialCityStateId={selectedOjaCityId}
        onCityStateSaved={(updatedCityState) => {
          setSelectedOjaCityId(updatedCityState.id);
          setIsOjaObaModalOpen(true);
        }}
      />
    </div>
  );
};

export default YorubaMap;
