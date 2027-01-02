import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidId,
  parseMeritValue,
  validateApprovalBody,
  validateScreenshotBody,
} from './serverValidators.js';

test('isValidId allows safe IDs and rejects path traversal or SQL-like chars', () => {
  assert.equal(isValidId('reg_1735800000_ab12cd'), true);
  assert.equal(isValidId('seed_1110480289'), true);
  assert.equal(isValidId('../etc/passwd'), false);
  assert.equal(isValidId("1'; DROP TABLE roster;--"), false);
  assert.equal(isValidId('a'), false);
});

test('validateScreenshotBody enforces JPEG prefix, valid base64, size, and dimensions', () => {
  const validPayload = {
    screenshotDataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(200),
    screenshotWidth: 1080,
    screenshotHeight: 720,
  };
  assert.equal(validateScreenshotBody(validPayload).valid, true);
  assert.equal(
    validateScreenshotBody({
      ...validPayload,
      screenshotDataUrl: 'data:image/png;base64,' + 'A'.repeat(200),
    }).valid,
    false,
  );
  assert.equal(
    validateScreenshotBody({
      ...validPayload,
      screenshotDataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(460_000),
    }).valid,
    false,
  );
  assert.equal(
    validateScreenshotBody({
      ...validPayload,
      screenshotDataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(100) + '<script>',
    }).valid,
    false,
  );
  assert.equal(validateScreenshotBody({ ...validPayload, screenshotWidth: 0 }).valid, false);
});

test('parseMeritValue and validateApprovalBody enforce allowlisted server and bounds', () => {
  assert.equal(parseMeritValue('1,450,080'), 1450080);
  assert.equal(parseMeritValue(10), 10);
  assert.equal(parseMeritValue(-1), null);
  assert.equal(parseMeritValue('1.5'), null);

  const ok = validateApprovalBody({
    inGameName: 'GTR33',
    playerId: '1110480289',
    server: 'SS3-005',
    country: 'Indonesia',
    meritSS3: '1,450,080',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.value.meritSS3, 1450080);

  assert.equal(
    validateApprovalBody({
      inGameName: 'GTR33',
      playerId: '1110480289',
      server: 'SS3-999',
      country: 'Indonesia',
      meritSS3: '100',
    }).valid,
    false,
  );
  assert.equal(
    validateApprovalBody({
      inGameName: 'GTR33',
      playerId: 'abc123',
      server: 'SS3-005',
      country: 'Indonesia',
      meritSS3: '100',
    }).valid,
    false,
  );
});
