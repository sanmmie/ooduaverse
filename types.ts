
export enum Section {
  DASHBOARD = 'Dashboard',
  CULTURE = 'Cultural Preservation',
  LANGUAGE = 'Linguistic Flourishing',
  ECONOMY = 'Economic Empowerment',
  IDENTITY = 'Sovereign Identity',
  LEARNING = 'Adaptive Learning',
}

export interface OjaItem {
  id: number;
  name: string;
  artist: string;
  price: number;
  imageUrl: string;
}

export interface YorubaTranslation {
  translation: string;
  note: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
