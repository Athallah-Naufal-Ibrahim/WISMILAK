import {
  ApprovalValidationErrors,
  PhaseStatus,
  PublicRosterEntry,
  RegistrationEntry,
  RegistrationFormInput,
  RosterApprovalInput,
  ScreenshotSubmissionInput,
  SeasonPhase,
  ServerCode,
  ValidationErrors,
} from '../types';

/**
 * Validation constants synced verbatim with firebase-blueprint.json and firestore.rules
 */
export const BLUEPRINT_LIMITS = {
  inGameNameMin: 2,
  inGameNameMax: 40,
  playerIdMin: 3,
  playerIdMax: 24,
  playerIdPattern: /^[0-9]+$/,
  countryMin: 2,
  countryMax: 60,
  contactMin: 3,
  contactMax: 100,
  notesMax: 500,
  meritMin: 0,
  meritMax: 1_000_000_000,
  screenshotDataUrlMin: 100,
  screenshotDataUrlMax: 450_000,
  screenshotTargetMax: 400_000,
  screenshotDimMin: 1,
  screenshotDimMax: 4096,
  screenshotRawFileMaxBytes: 15 * 1024 * 1024,
} as const;

export function getPhaseStatus(phase: SeasonPhase, nowMs: number = Date.now()): PhaseStatus {
  const startMs = phase.startUtc ? Date.parse(phase.startUtc) : undefined;
  const endMs = phase.endUtc ? Date.parse(phase.endUtc) : undefined;

  if (endMs !== undefined && nowMs >= endMs) {
    return 'ended';
  }
  if (startMs !== undefined && nowMs < startMs) {
    return 'upcoming';
  }
  return 'now';
}

export function formatUtcStamp(isoUtc: string): string {
  const d = new Date(isoUtc);
  if (Number.isNaN(d.getTime())) return isoUtc;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm} UTC`;
}

export function formatUtcShort(isoUtc: string): string {
  const d = new Date(isoUtc);
  if (Number.isNaN(d.getTime())) return isoUtc;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm}`;
}

export function formatLocalDateTime(isoUtc: string, timeZone?: string): string {
  const d = new Date(isoUtc);
  if (Number.isNaN(d.getTime())) return isoUtc;
  const opts: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  };
  if (timeZone) {
    opts.timeZone = timeZone;
  }
  return new Intl.DateTimeFormat('en-US', opts).format(d);
}

export function formatPhaseSubtitle(
  phase: SeasonPhase,
  formatFn: (isoUtc: string) => string = formatLocalDateTime,
): string {
  let rangeText = '';
  if (phase.startUtc && phase.endUtc) {
    rangeText = `${formatFn(phase.startUtc)} → ${formatFn(phase.endUtc)}`;
  } else if (phase.endUtc) {
    rangeText = `Until ${formatFn(phase.endUtc)}`;
  } else if (phase.startUtc) {
    rangeText = `From ${formatFn(phase.startUtc)}`;
  }
  if (phase.labelSuffix) {
    return rangeText ? `${rangeText} · ${phase.labelSuffix}` : phase.labelSuffix;
  }
  return rangeText;
}

export function formatPhaseUtcRange(phase: SeasonPhase): string {
  if (phase.startUtc && phase.endUtc) {
    return `UTC: ${formatUtcShort(phase.startUtc)} → ${formatUtcShort(phase.endUtc)}`;
  }
  if (phase.endUtc) {
    return `UTC: ends ${formatUtcShort(phase.endUtc)}`;
  }
  if (phase.startUtc) {
    return `UTC: starts ${formatUtcShort(phase.startUtc)}`;
  }
  return 'UTC schedule pending';
}

export function parseMeritInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) return null;
  if (!/^\d+$/.test(cleaned)) return null;
  const value = Number.parseInt(cleaned, 10);
  if (
    !Number.isSafeInteger(value) ||
    value < BLUEPRINT_LIMITS.meritMin ||
    value > BLUEPRINT_LIMITS.meritMax
  ) {
    return null;
  }
  return value;
}

export function calculateTotalMerit(
  member: Pick<PublicRosterEntry, 'meritSS1' | 'meritSS2' | 'meritSS3'>,
): number {
  return member.meritSS1 + member.meritSS2 + member.meritSS3;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function validateRegistration(input: RegistrationFormInput): {
  valid: boolean;
  errors: ValidationErrors;
} {
  const errors: ValidationErrors = {};
  const name = input.inGameName.trim();
  const playerId = input.playerId.trim();
  const country = input.country.trim();
  const contact = input.contact.trim();
  const notes = input.notes.trim();

  if (name.length < BLUEPRINT_LIMITS.inGameNameMin || name.length > BLUEPRINT_LIMITS.inGameNameMax) {
    errors.inGameName = `Enter your in-game name (${BLUEPRINT_LIMITS.inGameNameMin}–${BLUEPRINT_LIMITS.inGameNameMax} characters).`;
  }
  if (
    playerId.length < BLUEPRINT_LIMITS.playerIdMin ||
    playerId.length > BLUEPRINT_LIMITS.playerIdMax ||
    !BLUEPRINT_LIMITS.playerIdPattern.test(playerId)
  ) {
    errors.playerId = 'Enter digits only for your Player ID (3–24 digits).';
  }
  if (!input.server) {
    errors.server = 'Select your SS3 server.';
  }
  if (country.length < BLUEPRINT_LIMITS.countryMin || country.length > BLUEPRINT_LIMITS.countryMax) {
    errors.country = `Enter your country or region (${BLUEPRINT_LIMITS.countryMin}–${BLUEPRINT_LIMITS.countryMax} characters).`;
  }
  if (!input.contactMethod) {
    errors.contactMethod = 'Select Discord or WhatsApp.';
  }
  if (contact.length < BLUEPRINT_LIMITS.contactMin || contact.length > BLUEPRINT_LIMITS.contactMax) {
    errors.contact =
      input.contactMethod === 'WhatsApp'
        ? 'Enter a valid WhatsApp number.'
        : input.contactMethod === 'Discord'
          ? 'Enter a valid Discord username.'
          : 'Enter your contact handle or number.';
  }
  if (parseMeritInput(input.meritSS1) === null) {
    errors.meritSS1 = 'Whole numbers only (0 to 1,000,000,000).';
  }
  if (parseMeritInput(input.meritSS2) === null) {
    errors.meritSS2 = 'Whole numbers only (0 to 1,000,000,000).';
  }
  if (parseMeritInput(input.meritSS3) === null) {
    errors.meritSS3 = 'Whole numbers only (0 to 1,000,000,000).';
  }
  if (notes.length > BLUEPRINT_LIMITS.notesMax) {
    errors.notes = `Notes must be ${BLUEPRINT_LIMITS.notesMax} characters or fewer.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface RosterFilterOptions {
  query: string;
  server: ServerCode | 'ALL';
}

export function filterAndSortPublicRoster(
  members: PublicRosterEntry[],
  options: RosterFilterOptions,
): PublicRosterEntry[] {
  const normalizedQuery = options.query.trim().toLowerCase();

  return members
    .filter((member) => (options.server === 'ALL' ? true : member.server === options.server))
    .filter((member) => {
      if (!normalizedQuery) return true;
      return (
        member.inGameName.toLowerCase().includes(normalizedQuery) ||
        member.playerId.toLowerCase().includes(normalizedQuery) ||
        member.country.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => {
      const meritDiff = calculateTotalMerit(b) - calculateTotalMerit(a);
      if (meritDiff !== 0) return meritDiff;
      return a.inGameName.localeCompare(b.inGameName);
    });
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex === -1) return 0;
  const base64Length = dataUrl.length - (commaIndex + 1);
  const padding = dataUrl.endsWith('==') ? 2 : dataUrl.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64Length * 3) / 4) - padding);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function validateScreenshotSubmission(
  input: Partial<ScreenshotSubmissionInput> | null | undefined,
): { valid: boolean; error?: string } {
  if (!input || !input.screenshotDataUrl) {
    return { valid: false, error: 'Please upload a screenshot of your game account.' };
  }
  const url = input.screenshotDataUrl;
  if (!url.startsWith('data:image/jpeg;base64,')) {
    return { valid: false, error: 'Screenshot must be a valid JPG image.' };
  }
  if (url.length < BLUEPRINT_LIMITS.screenshotDataUrlMin) {
    return { valid: false, error: 'Screenshot file looks empty. Please choose another image.' };
  }
  if (url.length > BLUEPRINT_LIMITS.screenshotDataUrlMax) {
    return { valid: false, error: 'Screenshot is too large. Please crop tighter and re-upload.' };
  }
  const w = input.screenshotWidth;
  const h = input.screenshotHeight;
  if (
    typeof w !== 'number' ||
    typeof h !== 'number' ||
    !Number.isInteger(w) ||
    !Number.isInteger(h) ||
    w < BLUEPRINT_LIMITS.screenshotDimMin ||
    w > BLUEPRINT_LIMITS.screenshotDimMax ||
    h < BLUEPRINT_LIMITS.screenshotDimMin ||
    h > BLUEPRINT_LIMITS.screenshotDimMax
  ) {
    return { valid: false, error: 'Invalid screenshot dimensions.' };
  }
  return { valid: true };
}

export function validateRosterApproval(input: RosterApprovalInput): {
  valid: boolean;
  errors: ApprovalValidationErrors;
} {
  const errors: ApprovalValidationErrors = {};
  const name = input.inGameName.trim();
  const playerId = input.playerId.trim();
  const country = input.country.trim();

  if (name.length < BLUEPRINT_LIMITS.inGameNameMin || name.length > BLUEPRINT_LIMITS.inGameNameMax) {
    errors.inGameName = `Enter in-game name (${BLUEPRINT_LIMITS.inGameNameMin}–${BLUEPRINT_LIMITS.inGameNameMax} chars).`;
  }
  if (
    playerId.length < BLUEPRINT_LIMITS.playerIdMin ||
    playerId.length > BLUEPRINT_LIMITS.playerIdMax ||
    !BLUEPRINT_LIMITS.playerIdPattern.test(playerId)
  ) {
    errors.playerId = 'Enter digits only (3–24 digits).';
  }
  if (!input.server) {
    errors.server = 'Select SS3 server.';
  }
  if (country.length < BLUEPRINT_LIMITS.countryMin || country.length > BLUEPRINT_LIMITS.countryMax) {
    errors.country = `Enter country or region (${BLUEPRINT_LIMITS.countryMin}–${BLUEPRINT_LIMITS.countryMax} chars).`;
  }
  if (parseMeritInput(input.meritSS3) === null) {
    errors.meritSS3 = 'Whole numbers only (0 to 1,000,000,000).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function filterAndSortRegistrations(
  entries: RegistrationEntry[],
  options: RosterFilterOptions,
): RegistrationEntry[] {
  const normalizedQuery = options.query.trim().toLowerCase();

  return entries
    .filter((entry) =>
      options.server === 'ALL' ? true : entry.server ? entry.server === options.server : true,
    )
    .filter((entry) => {
      if (!normalizedQuery) return true;
      return (
        (entry.inGameName ?? '').toLowerCase().includes(normalizedQuery) ||
        (entry.playerId ?? '').toLowerCase().includes(normalizedQuery) ||
        (entry.country ?? '').toLowerCase().includes(normalizedQuery) ||
        (entry.contact ?? '').toLowerCase().includes(normalizedQuery) ||
        entry.id.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => {
      const aTime = a.createdAt ? Date.parse(a.createdAt) : 0;
      const bTime = b.createdAt ? Date.parse(b.createdAt) : 0;
      if (aTime !== bTime) return bTime - aTime;
      return (b.meritSS3 ?? 0) - (a.meritSS3 ?? 0);
    });
}

export function buildPublicRosterCsv(members: PublicRosterEntry[]): string {
  const escape = (val: string | number) => {
    const str = String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'In-game Name',
    'Player ID',
    'Server',
    'Country',
    'Merit SS1',
    'Merit SS2',
    'Merit SS3',
    'Total Merit',
    'Status',
  ];

  const rows = members.map((m) =>
    [
      m.inGameName,
      m.playerId,
      m.server,
      m.country,
      m.meritSS1,
      m.meritSS2,
      m.meritSS3,
      calculateTotalMerit(m),
      m.status,
    ]
      .map(escape)
      .join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}
