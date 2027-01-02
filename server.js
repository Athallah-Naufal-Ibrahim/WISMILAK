import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { ensureSchemaAndSeed, getPool, isDbConfigured } from './db.js';
import { isValidId, validateApprovalBody, validateScreenshotBody } from './serverValidators.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');

const FIREBASE_PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID?.trim() || 'majestic-dynamics-tdrm3';
const BOOTSTRAPPED_ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL?.trim() || 'anaufalbaim@gmail.com'
).toLowerCase();

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
  ),
);

function toIso(value) {
  if (!value) return undefined;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

function mapRosterRow(row) {
  return {
    id: String(row.id),
    inGameName: String(row.in_game_name ?? ''),
    playerId: String(row.player_id ?? ''),
    server: String(row.server_code ?? 'SS3-005'),
    country: String(row.country ?? ''),
    meritSS1: Number(row.merit_ss1 ?? 0),
    meritSS2: Number(row.merit_ss2 ?? 0),
    meritSS3: Number(row.merit_ss3 ?? 0),
    status: 'approved',
    submittedByUid: String(row.submitted_by_uid ?? ''),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function mapRegistrationRow(row) {
  return {
    id: String(row.id),
    screenshotDataUrl: row.screenshot_data_url || undefined,
    screenshotWidth: row.screenshot_width !== null ? Number(row.screenshot_width) : undefined,
    screenshotHeight: row.screenshot_height !== null ? Number(row.screenshot_height) : undefined,
    inGameName: row.in_game_name || undefined,
    playerId: row.player_id || undefined,
    server: row.server_code || undefined,
    country: row.country || undefined,
    contactMethod: row.contact_method || undefined,
    contact: row.contact || undefined,
    meritSS1: row.merit_ss1 !== null ? Number(row.merit_ss1) : undefined,
    meritSS2: row.merit_ss2 !== null ? Number(row.merit_ss2) : undefined,
    meritSS3: row.merit_ss3 !== null ? Number(row.merit_ss3) : undefined,
    notes: row.notes || undefined,
    status: String(row.status),
    ownerId: String(row.owner_id),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

async function verifyFirebaseUser(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;

  const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
    issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
    audience: FIREBASE_PROJECT_ID,
  });

  if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
    return null;
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email.toLowerCase() : '',
    emailVerified: payload.email_verified === true,
  };
}

async function isUserAdmin(user, pool) {
  if (user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  if (!pool) return false;
  const [rows] = await pool.execute('SELECT uid FROM admins WHERE uid = ? LIMIT 1', [user.uid]);
  return Array.isArray(rows) && rows.length > 0;
}

async function requireAuth(req, res, next) {
  try {
    const user = await verifyFirebaseUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const pool = getPool();
    req.authUser = user;
    req.isAdmin = await isUserAdmin(user, pool);
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired sign-in session.' });
  }
}

async function requireDb(req, res, next) {
  if (!isDbConfigured()) {
    return res.status(503).json({
      code: 'DB_NOT_CONFIGURED',
      error: 'MySQL DATABASE_URL is not configured in this environment.',
    });
  }
  try {
    await ensureSchemaAndSeed();
    return next();
  } catch (err) {
    console.error('MySQL initialization error:', err instanceof Error ? err.message : 'unknown');
    return res.status(503).json({
      code: 'DB_UNAVAILABLE',
      error: 'Unable to connect to MySQL database right now.',
    });
  }
}

function requireAdmin(req, res, next) {
  if (!req.isAdmin) {
    return res.status(403).json({ error: 'Officer permissions required.' });
  }
  return next();
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, dbConfigured: isDbConfigured() });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({
    uid: req.authUser.uid,
    email: req.authUser.email,
    isAdmin: req.isAdmin,
  });
});

// Public approved Pejuang roster (no PII, no screenshots)
app.get('/api/roster', requireDb, async (_req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT id, in_game_name, player_id, server_code, country, merit_ss1, merit_ss2, merit_ss3,
              status, submitted_by_uid, created_at, updated_at
       FROM roster
       WHERE status = 'approved'
       ORDER BY merit_ss3 DESC, in_game_name ASC
       LIMIT 500`,
    );
    res.json({ entries: rows.map(mapRosterRow) });
  } catch (err) {
    console.error('GET /api/roster failed:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ error: 'Failed to load Pejuang list.' });
  }
});

// Delete approved roster member (admin only)
app.delete('/api/roster/:id', requireAuth, requireAdmin, requireDb, async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({ error: 'Invalid member ID.' });
  }
  try {
    const pool = getPool();
    await pool.execute('DELETE FROM roster WHERE id = ?', [id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/roster failed:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ error: 'Failed to remove Pejuang.' });
  }
});

// List private registration submissions (admin sees all, member sees own)
app.get('/api/registrations', requireAuth, requireDb, async (req, res) => {
  try {
    const pool = getPool();
    let rows;
    if (req.isAdmin) {
      [rows] = await pool.execute(
        `SELECT id, screenshot_data_url, screenshot_width, screenshot_height,
                in_game_name, player_id, server_code, country, contact_method, contact,
                merit_ss1, merit_ss2, merit_ss3, notes, status, owner_id, created_at, updated_at
         FROM registrations
         ORDER BY created_at DESC
         LIMIT 500`,
      );
    } else {
      [rows] = await pool.execute(
        `SELECT id, screenshot_data_url, screenshot_width, screenshot_height,
                in_game_name, player_id, server_code, country, contact_method, contact,
                merit_ss1, merit_ss2, merit_ss3, notes, status, owner_id, created_at, updated_at
         FROM registrations
         WHERE owner_id = ?
         ORDER BY created_at DESC
         LIMIT 50`,
        [req.authUser.uid],
      );
    }
    res.json({ entries: rows.map(mapRegistrationRow) });
  } catch (err) {
    console.error('GET /api/registrations failed:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ error: 'Failed to load submissions.' });
  }
});

// Submit account screenshot registration (signed-in users)
app.post('/api/registrations', requireAuth, requireDb, async (req, res) => {
  const checked = validateScreenshotBody(req.body);
  if (!checked.valid) {
    return res.status(400).json({ error: checked.error });
  }
  const docId = `reg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    const pool = getPool();
    await pool.execute(
      `INSERT INTO registrations
        (id, screenshot_data_url, screenshot_width, screenshot_height, status, owner_id)
       VALUES (?, ?, ?, ?, 'pending', ?)`,
      [
        docId,
        checked.value.screenshotDataUrl,
        checked.value.screenshotWidth,
        checked.value.screenshotHeight,
        req.authUser.uid,
      ],
    );
    res.status(201).json({ id: docId });
  } catch (err) {
    console.error('POST /api/registrations failed:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ error: 'Failed to submit screenshot.' });
  }
});

// Atomically approve submission & publish verified fields to public roster (admin only)
app.post('/api/registrations/:id/approve', requireAuth, requireAdmin, requireDb, async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({ error: 'Invalid submission ID.' });
  }
  const checked = validateApprovalBody(req.body);
  if (!checked.valid) {
    return res.status(400).json({ error: checked.error });
  }

  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [regRows] = await conn.execute(
      'SELECT owner_id FROM registrations WHERE id = ? LIMIT 1 FOR UPDATE',
      [id],
    );
    if (!Array.isArray(regRows) || regRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Submission not found.' });
    }
    const ownerId = String(regRows[0].owner_id ?? '');

    await conn.execute(
      `INSERT INTO roster
        (id, in_game_name, player_id, server_code, country, merit_ss1, merit_ss2, merit_ss3, status, submitted_by_uid)
       VALUES (?, ?, ?, ?, ?, 0, 0, ?, 'approved', ?)
       ON DUPLICATE KEY UPDATE
         in_game_name = VALUES(in_game_name),
         player_id = VALUES(player_id),
         server_code = VALUES(server_code),
         country = VALUES(country),
         merit_ss3 = VALUES(merit_ss3),
         status = 'approved',
         updated_at = CURRENT_TIMESTAMP`,
      [
        id,
        checked.value.inGameName,
        checked.value.playerId,
        checked.value.server,
        checked.value.country,
        checked.value.meritSS3,
        ownerId,
      ],
    );

    await conn.execute(
      "UPDATE registrations SET status = 'approved', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [id],
    );

    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    console.error('POST /api/registrations/approve failed:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ error: 'Failed to approve submission.' });
  } finally {
    conn.release();
  }
});

// Reject submission (admin only)
app.patch('/api/registrations/:id/reject', requireAuth, requireAdmin, requireDb, async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({ error: 'Invalid submission ID.' });
  }
  try {
    const pool = getPool();
    const [result] = await pool.execute(
      "UPDATE registrations SET status = 'rejected', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [id],
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Submission not found.' });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('PATCH /api/registrations/reject failed:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ error: 'Failed to reject submission.' });
  }
});

// Delete submission (admin any; owner only if pending)
app.delete('/api/registrations/:id', requireAuth, requireDb, async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({ error: 'Invalid submission ID.' });
  }
  try {
    const pool = getPool();
    let result;
    if (req.isAdmin) {
      [result] = await pool.execute('DELETE FROM registrations WHERE id = ?', [id]);
    } else {
      [result] = await pool.execute(
        "DELETE FROM registrations WHERE id = ? AND owner_id = ? AND status = 'pending'",
        [id, req.authUser.uid],
      );
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Submission not found or cannot be deleted.' });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/registrations failed:', err instanceof Error ? err.message : 'unknown');
    res.status(500).json({ error: 'Failed to delete submission.' });
  }
});

// Unknown API route handler
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const hasBuiltDist = fs.existsSync(path.join(distDir, 'index.html'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (hasBuiltDist) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    app.get('*', (_req, res) => {
      res.status(503).send('Production build not found. Run npm run build first.');
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`WismilaK server listening on port ${port} (MySQL configured: ${isDbConfigured()})`);
    if (isDbConfigured()) {
      ensureSchemaAndSeed()
        .then(() => console.log('MySQL schema ready and verified.'))
        .catch((err) =>
          console.error('MySQL startup check deferred:', err instanceof Error ? err.message : 'unknown'),
        );
    }
  });
}

startServer();
