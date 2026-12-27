import heroBannerImg from '../assets/images/hero_wismilak_banner_1798357240661.jpg';
import { AllianceConfig, ServerCode } from '../types';

export const SERVER_OPTIONS: ServerCode[] = [
  'SS3-001',
  'SS3-002',
  'SS3-003',
  'SS3-004',
  'SS3-005',
];

export interface TriumphRecord {
  id: string;
  index: string;
  season: string;
  label: string;
  matchup: string;
  summary: string;
  description: string;
}

/**
 * Editable Alliance Configuration
 */
export const ALLIANCE_CONFIG: AllianceConfig & {
  whatsappDisplay: string;
  whatsappUrl: string;
  discordHandle: string;
} = {
  name: 'WismilaK',
  serverDisplay: 'S3 005',
  homeServerCode: 'SS3-005',
  seasonTitle: 'Season 4',
  seasonShort: 'S4',
  tagline: 'Three-Time Triumph Alliance',
  heroMottoLines: [
    'Forged through outnumbered campaigns and disciplined coordination.',
    'Now assembling dedicated Pejuang for Season 4.',
  ],
  adminContactNote: 'WhatsApp: 081287317415 · Discord: shxvynsers',
  officialFacebookUrl: 'https://www.facebook.com/en.conquestofninekingdoms',
  heroImage: heroBannerImg,
  whatsappDisplay: '081287317415',
  whatsappUrl: 'https://wa.me/6281287317415',
  discordHandle: 'shxvynsers',
};

export const TRIUMPH_RECORDS: TriumphRecord[] = [
  {
    id: 's1',
    index: '01',
    season: 'S1',
    label: 'Triumph',
    matchup: '1vs2',
    summary: 'Outnumbered victory',
    description: 'Secured the inaugural Triumph title in Season 1 fighting a 1vs2 campaign.',
  },
  {
    id: 's2',
    index: '02',
    season: 'S2',
    label: 'Triumph',
    matchup: '1vs2',
    summary: 'Back-to-back title',
    description: 'Defended the Triumph crown in Season 2 under another decisive 1vs2 front.',
  },
  {
    id: 's3',
    index: '03',
    season: 'S3',
    label: 'Triumph',
    matchup: '3vs3',
    summary: 'Three-peat settlement',
    description: 'Completed a third consecutive Triumph in Season 3 across a full 3vs3 war.',
  },
];
