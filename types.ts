
export enum Section {
  DASHBOARD = 'Dashboard',
  SOCIAL = 'Ẹgbẹ́ (Social Network)',
  CULTURE = 'Cultural Preservation',
  LANGUAGE = 'Linguistic Flourishing',
  ECONOMY = 'Economic Empowerment',
  IDENTITY = 'Sovereign Identity',
  LEARNING = 'Adaptive Learning',
  MESSENGER = 'Ìranṣé (Gmail)',
}

export interface CitizenProfile {
  id: string;
  displayName: string;
  handle: string;
  kingdomOrigin: string;
  bio: string;
  avatarId: string;
  avatarUrl?: string;
  isVerified?: boolean;
  isOnline?: boolean;
  lastActive?: string;
  mutualFriendsCount?: number;
  location: string;
}

export interface FriendRequest {
  id: string;
  fromUserId: string;
  fromUserName: string;
  fromUserAvatarId: string;
  fromUserKingdom: string;
  timestamp: string;
  status: 'pending' | 'accepted' | 'declined';
}

export interface SocialComment {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarId: string;
  authorKingdom: string;
  content: string;
  timestamp: string;
  likesCount: number;
}

export interface SocialPost {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarId: string;
  authorKingdom: string;
  isVerifiedAuthor?: boolean;
  content: string;
  topicTag: string;
  imageUrl?: string;
  audioUrl?: string;
  timestamp: string;
  likesCount: number;
  userLiked?: boolean;
  comments: SocialComment[];
  sharesCount: number;
}

export interface DirectMessage {
  id: string;
  senderId: string;
  receiverId: string;
  text: string;
  imageUrl?: string;
  timestamp: string;
  isRead?: boolean;
}

export interface OjaItem {
  id: number;
  name: string;
  artist: string;
  price: number;
  imageUrl: string;
  cityStateId?: string;
  category?: string;
}

export interface OjaVendorStall {
  id: string;
  cityStateId: string;
  cityName: string;
  vendorName: string;
  guildName: string;
  stallTitle: string;
  itemCategory: 'Textiles & Aso-Oke' | 'Sacred & Bronze Art' | 'Spices & Commodities' | 'Beads & Jewelry' | 'Leatherwork & Carvings' | 'Musical Instruments' | 'Herbs & Remedies';
  commodityName: string;
  description: string;
  priceInOCoin: number;
  priceInNgn: number;
  imageUrl: string;
  isVerifiedArtisan: boolean;
  marketDaySchedule: string;
  contactInfo?: string;
  createdTimestamp: string;
}

export interface CityStateLandmark {
  id: string;
  name: string;
  yorubaName: string;
  category: 'Palace' | 'Sacred Grove' | 'Market Square' | 'Monuments' | 'Craft Village';
  description: string;
}

export interface CityStateOjaOba {
  id: string;
  name: string;
  yorubaName: string;
  leaderTitle: string;
  patronOba: string;
  marketDayName: string;
  specialties: string[];
  locationCoordinates: string;
  bannerImage: string;
  activeVendorsCount: number;
  totalTradeVolumeOCoin: number;
  primaryColorHex?: string;
  curatorName?: string;
  curatorTitle?: string;
  customLandmarks?: CityStateLandmark[];
  mottoYoruba?: string;
  isCustomCurated?: boolean;
}

export interface YorubaTranslation {
  translation: string;
  note: string;
}

export interface YorubaProverb {
  proverb: string;
  phonetics: string;
  translation: string;
  meaning: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface UserProfile {
  id?: string;
  email?: string;
  displayName: string;
  bio: string;
  avatarId: string;
  customAvatarUrl?: string;
  bannerUrl?: string;
}

export interface YorubaOriki {
  yorubaText: string;
  englishTranslation: string;
  lineageReferences: string[];
  pronunciationTips: string;
}

export interface YorubaAttire {
  attireName: string;
  yorubaName: string;
  outfitCategory: string;
  primaryColor: string;
  secondaryColor: string;
  textilePattern: string;
  headgearStyle: string;
  ornaments: string[];
  culturalSignificance: string;
}



