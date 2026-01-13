
export type TimeRange = 'day' | 'week' | 'year' | 'all';
export type Language = 'ru' | 'en';

export interface TrendResult {
  title: string;
  platform: 'Instagram' | 'YouTube' | 'TikTok' | 'VK';
  description: string;
  sourceUrl: string;
  views: string;
  thumbnail?: string;
  videoUrl?: string;
  uploadDate?: string;
}

export interface FrameBreakdown {
  timestamp: string;
  visual: string;
  audio: string;
  textOverlay: string;
  transition: string;
}

export interface MentalMapNode {
  category: string;
  points: string[];
}

export interface VisualAsset {
  name: string;
  prompt: string;
}

export interface ProductionBlueprint {
  hook: string;
  storytelling: string;
  pacing: string;
  equipmentNeeded: string[];
  frames: FrameBreakdown[];
  cta: string;
  titleProposal?: string;
  descriptionProposal?: string;
  visualAssets?: VisualAsset[];
  // New fields for specific video analysis
  whatToChange?: string;
  whatToAdd?: string;
  viralHooks?: string[];
  mentalMap?: MentalMapNode[];
}

export interface GroundingSource {
  web?: {
    uri: string;
    title: string;
  };
}

export interface PaymentMethod {
  id: string;
  name: string;
  icon: string;
  description: string;
}

export interface CountryPaymentData {
  code: string;
  name: string;
  flag: string;
  methods: PaymentMethod[];
}
