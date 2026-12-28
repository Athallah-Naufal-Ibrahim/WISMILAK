import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPublicRosterCsv,
  calculateTotalMerit,
  estimateDataUrlBytes,
  filterAndSortPublicRoster,
  filterAndSortRegistrations,
  formatFileSize,
  formatPhaseSubtitle,
  formatUtcStamp,
  getPhaseStatus,
  parseMeritInput,
  validateRegistration,
  validateRosterApproval,
  validateScreenshotSubmission,
} from './allianceLogic';
import { PublicRosterEntry, RegistrationEntry, SeasonPhase } from '../types';

test('getPhaseStatus distinguishes ended, now, and upcoming phases', () => {
  const midPhase: SeasonPhase = {
    number: 3,
    title: 'United Beacon',
    startUtc: '2026-11-28T12:00:00Z',
    endUtc: '2026-11-30T04:00:00Z',
    rules: [],
    unlocks: [],
    challenges: [],
  };

  assert.equal(getPhaseStatus(midPhase, Date.parse('2026-11-27T00:00:00Z')), 'upcoming');
  assert.equal(getPhaseStatus(midPhase, Date.parse('2026-11-29T00:00:00Z')), 'now');
  assert.equal(getPhaseStatus(midPhase, Date.parse('2026-12-01T00:00:00Z')), 'ended');
});

test('getPhaseStatus handles open-ended start and end phases', () => {
  const firstPhase: SeasonPhase = {
    number: 1,
    title: 'Seize the Season',
    endUtc: '2026-11-28T06:02:00Z',
    rules: [],
    unlocks: [],
    challenges: [],
  };
  const finalPhase: SeasonPhase = {
    number: 10,
    title: 'Claim the Throne',
    startUtc: '2026-12-21T04:00:00Z',
    rules: [],
    unlocks: [],
    challenges: [],
  };

  assert.equal(getPhaseStatus(firstPhase, Date.parse('2026-11-28T05:00:00Z')), 'now');
  assert.equal(getPhaseStatus(firstPhase, Date.parse('2026-11-28T07:00:00Z')), 'ended');
  assert.equal(getPhaseStatus(finalPhase, Date.parse('2026-12-20T00:00:00Z')), 'upcoming');
  assert.equal(getPhaseStatus(finalPhase, Date.parse('2026-12-26T00:00:00Z')), 'now');
});

test('formatUtcStamp and formatPhaseSubtitle format consistently', () => {
  assert.equal(formatUtcStamp('2026-11-28T02:00:00Z'), '2026-11-28 02:00 UTC');
  const subtitle = formatPhaseSubtitle(
    {
      number: 10,
      title: 'Claim the Throne',
      startUtc: '2026-12-21T04:00:00Z',
      labelSuffix: 'Season Settlement Day',
      rules: [],
      unlocks: [],
      challenges: [],
    },
    () => 'Dec 21, 2026, 4:00 AM',
  );
  assert.equal(subtitle, 'From Dec 21, 2026, 4:00 AM · Season Settlement Day');
});

test('parseMeritInput enforces integer blueprint bounds', () => {
  assert.equal(parseMeritInput('0'), 0);
  assert.equal(parseMeritInput('150,000'), 150000);
  assert.equal(parseMeritInput('1000000000'), 1000000000);
  assert.equal(parseMeritInput('1000000001'), null);
  assert.equal(parseMeritInput(''), null);
  assert.equal(parseMeritInput('-100'), null);
  assert.equal(parseMeritInput('12k'), null);
  assert.equal(parseMeritInput('12.5'), null);
});

test('validateRegistration enforces blueprint regex and max lengths', () => {
  const invalid = validateRegistration({
    inGameName: 'A',
    playerId: 'abc<script>',
    server: '',
    country: '',
    contactMethod: '',
    contact: '',
    meritSS1: 'abc',
    meritSS2: '',
    meritSS3: '0',
    notes: 'x'.repeat(501),
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.inGameName);
  assert.ok(invalid.errors.playerId);
  assert.ok(invalid.errors.server);
  assert.ok(invalid.errors.country);
  assert.ok(invalid.errors.contactMethod);
  assert.ok(invalid.errors.contact);
  assert.ok(invalid.errors.meritSS1);
  assert.ok(invalid.errors.meritSS2);
  assert.equal(invalid.errors.meritSS3, undefined);
  assert.ok(invalid.errors.notes);

  const valid = validateRegistration({
    inGameName: 'GarudaS3',
    playerId: '90051234',
    server: 'SS3-005',
    country: 'Indonesia',
    contactMethod: 'Discord',
    contact: 'garuda_s3',
    meritSS1: '120000',
    meritSS2: '250000',
    meritSS3: '330000',
    notes: 'Ready for night siege',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('validateScreenshotSubmission enforces JPEG prefix, size, and dimension bounds', () => {
  assert.equal(validateScreenshotSubmission(null).valid, false);
  assert.equal(
    validateScreenshotSubmission({
      screenshotDataUrl: 'data:image/png;base64,' + 'A'.repeat(200),
      screenshotWidth: 800,
      screenshotHeight: 600,
    }).valid,
    false,
  );
  assert.equal(
    validateScreenshotSubmission({
      screenshotDataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(460_000),
      screenshotWidth: 800,
      screenshotHeight: 600,
    }).valid,
    false,
  );
  assert.equal(
    validateScreenshotSubmission({
      screenshotDataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(200),
      screenshotWidth: 0,
      screenshotHeight: 600,
    }).valid,
    false,
  );
  const validUrl = 'data:image/jpeg;base64,' + 'A'.repeat(200);
  assert.equal(
    validateScreenshotSubmission({
      screenshotDataUrl: validUrl,
      screenshotWidth: 1080,
      screenshotHeight: 720,
    }).valid,
    true,
  );
  assert.equal(estimateDataUrlBytes(validUrl), 150);
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2 KB');
});

test('validateRosterApproval validates officer-verified player fields', () => {
  const invalid = validateRosterApproval({
    inGameName: 'X',
    playerId: 'not-digits',
    server: '',
    country: '',
    meritSS3: '-5',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.inGameName);
  assert.ok(invalid.errors.playerId);
  assert.ok(invalid.errors.server);
  assert.ok(invalid.errors.country);
  assert.ok(invalid.errors.meritSS3);

  const valid = validateRosterApproval({
    inGameName: 'GarudaS3',
    playerId: '90051234',
    server: 'SS3-005',
    country: 'Indonesia',
    meritSS3: '2,500,000',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('public roster helpers exclude PII and sort by total merit descending', () => {
  const members: PublicRosterEntry[] = [
    {
      id: '1',
      inGameName: 'Bima',
      playerId: '111001',
      server: 'SS3-005',
      country: 'Indonesia',
      meritSS1: 10000,
      meritSS2: 20000,
      meritSS3: 30000,
      status: 'approved',
      submittedByUid: 'uid-1',
    },
    {
      id: '2',
      inGameName: 'Arjuna',
      playerId: '111002',
      server: 'SS3-004',
      country: 'Indonesia',
      meritSS1: 50000,
      meritSS2: 80000,
      meritSS3: 90000,
      status: 'approved',
      submittedByUid: 'uid-2',
    },
  ];

  const sorted = filterAndSortPublicRoster(members, { query: '', server: 'ALL' });
  assert.equal(sorted[0].inGameName, 'Arjuna');
  assert.equal(calculateTotalMerit(sorted[0]), 220000);

  const filtered = filterAndSortPublicRoster(members, { query: 'bima', server: 'SS3-005' });
  assert.equal(filtered.length, 1);

  const csv = buildPublicRosterCsv(sorted);
  assert.ok(!csv.includes('Contact'));
  assert.ok(csv.includes('Arjuna,111002,SS3-004,Indonesia,50000,80000,90000,220000,approved'));

  const regs: RegistrationEntry[] = [
    {
      id: 'r1',
      inGameName: 'Pendatang',
      playerId: '222001',
      server: 'SS3-005',
      country: 'Indonesia',
      contactMethod: 'WhatsApp',
      contact: '+628111222',
      meritSS1: 100,
      meritSS2: 200,
      meritSS3: 300,
      notes: '',
      status: 'pending',
      ownerId: 'uid-3',
      createdAt: '2026-12-20T00:00:00Z',
    },
    {
      id: 'reg_screenshot_1',
      screenshotDataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(200),
      screenshotWidth: 1080,
      screenshotHeight: 720,
      status: 'pending',
      ownerId: 'uid-4',
      createdAt: '2026-12-27T00:00:00Z',
    },
  ];
  assert.equal(filterAndSortRegistrations(regs, { query: '+628111', server: 'ALL' }).length, 1);
  assert.equal(filterAndSortRegistrations(regs, { query: '', server: 'ALL' })[0].id, 'reg_screenshot_1');
});
