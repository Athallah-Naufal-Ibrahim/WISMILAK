import { PublicRosterEntry } from '../types';

export const ROSTER_CACHE_KEY = 'wismilak_public_roster_cache_v1';
export const ROSTER_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export interface RosterCachePayload {
  fetchedAt: number;
  entries: PublicRosterEntry[];
}

export function isRosterCacheFresh(
  cache: RosterCachePayload | null,
  nowMs: number = Date.now(),
  ttlMs: number = ROSTER_CACHE_TTL_MS,
): boolean {
  if (!cache || !Array.isArray(cache.entries)) return false;
  if (typeof cache.fetchedAt !== 'number' || !Number.isFinite(cache.fetchedAt)) return false;
  return nowMs >= cache.fetchedAt && nowMs - cache.fetchedAt < ttlMs;
}

export function parseRosterCache(raw: string | null): RosterCachePayload | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const candidate = parsed as Partial<RosterCachePayload>;
    if (typeof candidate.fetchedAt !== 'number' || !Array.isArray(candidate.entries)) {
      return null;
    }
    const validEntries = candidate.entries.filter(
      (item): item is PublicRosterEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.inGameName === 'string' &&
        typeof item.playerId === 'string' &&
        typeof item.server === 'string' &&
        typeof item.country === 'string' &&
        typeof item.meritSS3 === 'number',
    );
    return { fetchedAt: candidate.fetchedAt, entries: validEntries };
  } catch {
    return null;
  }
}

export function readRosterCache(): RosterCachePayload | null {
  try {
    return parseRosterCache(window.localStorage.getItem(ROSTER_CACHE_KEY));
  } catch {
    return null;
  }
}

export function writeRosterCache(
  entries: PublicRosterEntry[],
  fetchedAt: number = Date.now(),
): void {
  try {
    const payload: RosterCachePayload = { fetchedAt, entries };
    window.localStorage.setItem(ROSTER_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function removeRosterCacheEntry(id: string): void {
  const existing = readRosterCache();
  if (!existing) return;
  writeRosterCache(
    existing.entries.filter((item) => item.id !== id),
    existing.fetchedAt,
  );
}

export function clearRosterCache(): void {
  try {
    window.localStorage.removeItem(ROSTER_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}
