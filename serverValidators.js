export const ALLOWED_SERVERS = ['SS3-001', 'SS3-002', 'SS3-003', 'SS3-004', 'SS3-005'];

export const LIMITS = {
  inGameNameMin: 2,
  inGameNameMax: 40,
  playerIdMin: 4,
  playerIdMax: 20,
  countryMin: 2,
  countryMax: 40,
  meritMin: 0,
  meritMax: 1_000_000_000,
  screenshotPrefix: 'data:image/jpeg;base64,',
  screenshotMinLen: 100,
  screenshotMaxLen: 450_000,
  screenshotDimMin: 1,
  screenshotDimMax: 4096,
};

const PLAYER_ID_REGEX = /^\d{4,20}$/;
const DOC_ID_REGEX = /^[A-Za-z0-9_-]{3,80}$/;

export function isValidId(raw) {
  return typeof raw === 'string' && DOC_ID_REGEX.test(raw);
}

export function validateScreenshotBody(body) {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid request body.' };
  }
  const { screenshotDataUrl, screenshotWidth, screenshotHeight } = body;
  if (
    typeof screenshotDataUrl !== 'string' ||
    !screenshotDataUrl.startsWith(LIMITS.screenshotPrefix) ||
    screenshotDataUrl.length < LIMITS.screenshotMinLen ||
    screenshotDataUrl.length > LIMITS.screenshotMaxLen
  ) {
    return { valid: false, error: 'Screenshot must be a compressed JPEG under 350 KB.' };
  }
  // Ensure base64 payload contains only valid base64 characters and whitespace
  const base64Part = screenshotDataUrl.slice(LIMITS.screenshotPrefix.length);
  if (!/^[A-Za-z0-9+/=]+$/.test(base64Part)) {
    return { valid: false, error: 'Invalid screenshot encoding.' };
  }
  const width = Number(screenshotWidth);
  const height = Number(screenshotHeight);
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < LIMITS.screenshotDimMin ||
    width > LIMITS.screenshotDimMax ||
    height < LIMITS.screenshotDimMin ||
    height > LIMITS.screenshotDimMax
  ) {
    return { valid: false, error: 'Invalid screenshot dimensions.' };
  }
  return {
    valid: true,
    value: {
      screenshotDataUrl,
      screenshotWidth: width,
      screenshotHeight: height,
    },
  };
}

export function parseMeritValue(raw) {
  if (typeof raw === 'number') {
    if (!Number.isInteger(raw) || raw < LIMITS.meritMin || raw > LIMITS.meritMax) return null;
    return raw;
  }
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replaceAll(',', '').trim();
  if (!/^\d+$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  if (!Number.isSafeInteger(parsed) || parsed < LIMITS.meritMin || parsed > LIMITS.meritMax) {
    return null;
  }
  return parsed;
}

export function validateApprovalBody(body) {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid request body.' };
  }
  const inGameName = typeof body.inGameName === 'string' ? body.inGameName.trim() : '';
  const playerId = typeof body.playerId === 'string' ? body.playerId.trim() : '';
  const server = typeof body.server === 'string' ? body.server.trim() : '';
  const country = typeof body.country === 'string' ? body.country.trim() : '';
  const meritSS3 = parseMeritValue(body.meritSS3);

  if (inGameName.length < LIMITS.inGameNameMin || inGameName.length > LIMITS.inGameNameMax) {
    return { valid: false, error: 'In-game name must be between 2 and 40 characters.' };
  }
  if (!PLAYER_ID_REGEX.test(playerId)) {
    return { valid: false, error: 'Player ID must contain 4 to 20 digits only.' };
  }
  if (!ALLOWED_SERVERS.includes(server)) {
    return { valid: false, error: 'Server must be one of SS3-001 through SS3-005.' };
  }
  if (country.length < LIMITS.countryMin || country.length > LIMITS.countryMax) {
    return { valid: false, error: 'Country must be between 2 and 40 characters.' };
  }
  if (meritSS3 === null) {
    return { valid: false, error: 'Merit S3 must be a whole number between 0 and 1,000,000,000.' };
  }

  return {
    valid: true,
    value: {
      inGameName,
      playerId,
      server,
      country,
      meritSS3,
    },
  };
}
