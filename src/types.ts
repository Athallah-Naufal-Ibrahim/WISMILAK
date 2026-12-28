export type PageView = 'home' | 'roster' | 'register';

export type ServerCode = 'SS3-001' | 'SS3-002' | 'SS3-003' | 'SS3-004' | 'SS3-005';

export type ContactMethod = 'Discord' | 'WhatsApp';

export type RegistrationStatus = 'pending' | 'approved' | 'rejected';

export type PhaseStatus = 'ended' | 'now' | 'upcoming';

export interface AllianceConfig {
  name: string;
  serverDisplay: string;
  homeServerCode: ServerCode;
  seasonTitle: string;
  seasonShort: string;
  tagline: string;
  heroMottoLines: string[];
  adminContactNote: string;
  officialFacebookUrl: string;
  heroImage: string;
}

export interface ScheduleEvent {
  id: string;
  event: string;
  utcIso: string;
  notes: string;
}

export interface PhaseUnlock {
  name: string;
  detail: string;
  utcIso?: string;
}

export interface PhaseChallenge {
  scope: 'Personal' | 'Alliance' | 'Server';
  objective: string;
  reward: string;
}

export interface SeasonPhase {
  number: number;
  title: string;
  startUtc?: string;
  endUtc?: string;
  labelSuffix?: string;
  rules: string[];
  unlocks: PhaseUnlock[];
  challenges: PhaseChallenge[];
}

export interface NewsArticle {
  id: string;
  date: string;
  title: string;
  excerpt: string;
  body: string[];
  image: string;
  tag: string;
}

/**
 * Public approved roster entry stored in `/roster/{memberId}`.
 * Verified by an officer from the applicant's screenshot.
 * Strictly excludes screenshots, contact PII, and officer notes.
 */
export interface PublicRosterEntry {
  id: string;
  inGameName: string;
  playerId: string;
  server: ServerCode;
  country: string;
  meritSS1: number;
  meritSS2: number;
  meritSS3: number;
  status: 'approved';
  submittedByUid: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Private registration entry stored in `/registrations/{regId}`.
 * New submissions store account screenshot only; optional text fields are
 * retained solely to remain compatible with legacy text-based submissions.
 */
export interface RegistrationEntry {
  id: string;
  screenshotDataUrl?: string;
  screenshotWidth?: number;
  screenshotHeight?: number;
  inGameName?: string;
  playerId?: string;
  server?: ServerCode;
  country?: string;
  contactMethod?: ContactMethod;
  contact?: string;
  meritSS1?: number;
  meritSS2?: number;
  meritSS3?: number;
  notes?: string;
  status: RegistrationStatus;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ScreenshotSubmissionInput {
  screenshotDataUrl: string;
  screenshotWidth: number;
  screenshotHeight: number;
}

export interface RosterApprovalInput {
  inGameName: string;
  playerId: string;
  server: ServerCode | '';
  country: string;
  meritSS3: string;
}

export type ApprovalValidationErrors = Partial<Record<keyof RosterApprovalInput, string>>;

export interface RegistrationFormInput {
  inGameName: string;
  playerId: string;
  server: ServerCode | '';
  country: string;
  contactMethod: ContactMethod | '';
  contact: string;
  meritSS1: string;
  meritSS2: string;
  meritSS3: string;
  notes: string;
}

export type ValidationErrors = Partial<Record<keyof RegistrationFormInput, string>>;
