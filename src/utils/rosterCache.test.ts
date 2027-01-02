import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isRosterCacheFresh,
  parseRosterCache,
  ROSTER_CACHE_TTL_MS,
} from './rosterCache';
import { PublicRosterEntry } from '../types';

const sampleEntry: PublicRosterEntry = {
  id: 'reg_1',
  inGameName: 'GarudaS3',
  playerId: '1110480289',
  server: 'SS3-005',
  country: 'Indonesia',
  meritSS1: 0,
  meritSS2: 0,
  meritSS3: 1_450_080,
  status: 'approved',
  submittedByUid: 'uid-1',
};

test('parseRosterCache accepts valid payloads and rejects malformed JSON or shapes', () => {
  assert.equal(parseRosterCache(null), null);
  assert.equal(parseRosterCache('{not-json'), null);
  assert.equal(parseRosterCache(JSON.stringify({ fetchedAt: 'bad', entries: [] })), null);

  const valid = parseRosterCache(
    JSON.stringify({
      fetchedAt: 1_700_000_000_000,
      entries: [sampleEntry, { broken: true }],
    }),
  );
  assert.ok(valid);
  assert.equal(valid.fetchedAt, 1_700_000_000_000);
  assert.equal(valid.entries.length, 1);
  assert.equal(valid.entries[0].inGameName, 'GarudaS3');
});

test('isRosterCacheFresh honors TTL window and rejects future timestamps', () => {
  const base = 1_700_000_000_000;
  const cache = { fetchedAt: base, entries: [sampleEntry] };

  assert.equal(isRosterCacheFresh(null, base), false);
  assert.equal(isRosterCacheFresh(cache, base + ROSTER_CACHE_TTL_MS - 1), true);
  assert.equal(isRosterCacheFresh(cache, base + ROSTER_CACHE_TTL_MS), false);
  assert.equal(isRosterCacheFresh(cache, base - 1000), false);
});
