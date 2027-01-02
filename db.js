import mysql from 'mysql2/promise';

const SEEDED_PEJUANG = [
  ['seed_11104102696', 'burgle', '11104102696', 'SS3-005', 'US', 0, 0, 16366572],
  ['seed_111044021682', 'Hoa Vinh', '111044021682', 'SS3-005', 'Việt Nam', 0, 0, 2500000],
  ['seed_111045023887', 'Mokyo', '111045023887', 'SS3-005', 'Indonesia', 0, 0, 2207003],
  ['seed_11104502477', 'NTT', '11104502477', 'SS3-005', 'VIETNAM', 0, 0, 1881972],
  ['seed_111048024641', 'HeriDugleng', '111048024641', 'SS3-005', 'Indonesia', 0, 0, 1570000],
  ['seed_1110480289', 'GTR33', '1110480289', 'SS3-005', 'Indonesia', 0, 0, 1450080],
  ['seed_11104702256', 'GiaCátLạn', '11104702256', 'SS3-005', 'VietNam', 0, 0, 1400000],
  ['seed_111041022947', 'OKEbroo', '111041022947', 'SS3-005', 'indonesia', 0, 0, 1200000],
  ['seed_111045022536', 'senSALVATORE', '111045022536', 'SS3-005', 'Indonesia', 0, 0, 1100000],
  ['seed_11104502702', 'Redsbroo', '11104502702', 'SS3-005', 'Indonesia', 0, 0, 1060097],
  ['seed_1110420280', 'Surp', '1110420280', 'SS3-005', 'Unknown', 0, 0, 1006888],
  ['seed_11104502693', 'Haidar ganteng', '11104502693', 'SS3-005', 'Zimbabwe', 0, 0, 1000000],
  ['seed_111038022112', 'ThaEm', '111038022112', 'SS3-005', 'VietNam', 0, 0, 1000000],
  ['seed_1110440280', 'WKxBIGHee', '1110440280', 'SS3-005', 'thailand', 0, 0, 927988],
  ['seed_111043022286', 'KhươngDuy', '111043022286', 'SS3-005', 'Vietnam', 0, 0, 877210],
  ['seed_111045025549', 'George', '111045025549', 'SS3-005', 'indonesia', 0, 0, 730758],
  ['seed_111045023958', 'MiXue', '111045023958', 'SS3-005', 'indonesia', 0, 0, 645353],
  ['seed_20052023', 'Oase', '20052023', 'SS3-005', 'Indonesia', 0, 0, 520000],
  ['seed_111045023128', 'Ardhybroo', '111045023128', 'SS3-005', 'Indonesia', 0, 0, 10],
];

let pool = null;
let initPromise = null;

export function isDbConfigured() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getPool() {
  if (!isDbConfigured()) {
    return null;
  }
  if (!pool) {
    pool = mysql.createPool({
      uri: process.env.DATABASE_URL,
      charset: 'utf8mb4',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      timezone: 'Z',
    });
  }
  return pool;
}

export async function ensureSchemaAndSeed() {
  const activePool = getPool();
  if (!activePool) return false;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    await activePool.execute(`
      CREATE TABLE IF NOT EXISTS admins (
        uid VARCHAR(128) NOT NULL PRIMARY KEY,
        email VARCHAR(191) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await activePool.execute(`
      CREATE TABLE IF NOT EXISTS roster (
        id VARCHAR(80) NOT NULL PRIMARY KEY,
        in_game_name VARCHAR(60) NOT NULL,
        player_id VARCHAR(32) NOT NULL,
        server_code ENUM('SS3-001', 'SS3-002', 'SS3-003', 'SS3-004', 'SS3-005') NOT NULL,
        country VARCHAR(60) NOT NULL,
        merit_ss1 INT UNSIGNED NOT NULL DEFAULT 0,
        merit_ss2 INT UNSIGNED NOT NULL DEFAULT 0,
        merit_ss3 INT UNSIGNED NOT NULL DEFAULT 0,
        status ENUM('approved') NOT NULL DEFAULT 'approved',
        submitted_by_uid VARCHAR(128) NOT NULL DEFAULT '',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_roster_status_merit (status, merit_ss3)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await activePool.execute(`
      CREATE TABLE IF NOT EXISTS registrations (
        id VARCHAR(80) NOT NULL PRIMARY KEY,
        screenshot_data_url MEDIUMTEXT NULL,
        screenshot_width SMALLINT UNSIGNED NULL,
        screenshot_height SMALLINT UNSIGNED NULL,
        in_game_name VARCHAR(60) NULL,
        player_id VARCHAR(32) NULL,
        server_code VARCHAR(16) NULL,
        country VARCHAR(60) NULL,
        contact_method VARCHAR(32) NULL,
        contact VARCHAR(120) NULL,
        merit_ss1 INT UNSIGNED NULL,
        merit_ss2 INT UNSIGNED NULL,
        merit_ss3 INT UNSIGNED NULL,
        notes TEXT NULL,
        status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
        owner_id VARCHAR(128) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_registrations_owner (owner_id),
        INDEX idx_registrations_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // One-time seed: only populate when roster is empty so deleted rows stay deleted
    const [countRows] = await activePool.execute('SELECT COUNT(*) AS total FROM roster');
    const total = Number(countRows[0]?.total ?? 0);
    if (total === 0) {
      for (const [id, inGameName, playerId, serverCode, country, merit1, merit2, merit3] of SEEDED_PEJUANG) {
        await activePool.execute(
          `INSERT IGNORE INTO roster
            (id, in_game_name, player_id, server_code, country, merit_ss1, merit_ss2, merit_ss3, status, submitted_by_uid)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'approved', 'migrated_firestore')`,
          [id, inGameName, playerId, serverCode, country, merit1, merit2, merit3],
        );
      }
    }

    return true;
  })().catch((err) => {
    // Allow retry on subsequent request if initial connection failed transiently
    initPromise = null;
    throw err;
  });

  return initPromise;
}
