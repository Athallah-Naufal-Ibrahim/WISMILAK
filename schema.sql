-- Standalone MySQL schema & seed backup for WismilaK (S3 005)
-- Note: server.js creates these tables and seeds the 19 rows automatically on first run.
-- You can also import this file manually in Hostinger phpMyAdmin if desired.

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `admins` (
  `uid` VARCHAR(128) NOT NULL PRIMARY KEY,
  `email` VARCHAR(191) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `roster` (
  `id` VARCHAR(80) NOT NULL PRIMARY KEY,
  `in_game_name` VARCHAR(60) NOT NULL,
  `player_id` VARCHAR(32) NOT NULL,
  `server_code` ENUM('SS3-001', 'SS3-002', 'SS3-003', 'SS3-004', 'SS3-005') NOT NULL,
  `country` VARCHAR(60) NOT NULL,
  `merit_ss1` INT UNSIGNED NOT NULL DEFAULT 0,
  `merit_ss2` INT UNSIGNED NOT NULL DEFAULT 0,
  `merit_ss3` INT UNSIGNED NOT NULL DEFAULT 0,
  `status` ENUM('approved') NOT NULL DEFAULT 'approved',
  `submitted_by_uid` VARCHAR(128) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_roster_status_merit` (`status`, `merit_ss3`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `registrations` (
  `id` VARCHAR(80) NOT NULL PRIMARY KEY,
  `screenshot_data_url` MEDIUMTEXT NULL,
  `screenshot_width` SMALLINT UNSIGNED NULL,
  `screenshot_height` SMALLINT UNSIGNED NULL,
  `in_game_name` VARCHAR(60) NULL,
  `player_id` VARCHAR(32) NULL,
  `server_code` VARCHAR(16) NULL,
  `country` VARCHAR(60) NULL,
  `contact_method` VARCHAR(32) NULL,
  `contact` VARCHAR(120) NULL,
  `merit_ss1` INT UNSIGNED NULL,
  `merit_ss2` INT UNSIGNED NULL,
  `merit_ss3` INT UNSIGNED NULL,
  `notes` TEXT NULL,
  `status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  `owner_id` VARCHAR(128) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_registrations_owner` (`owner_id`),
  INDEX `idx_registrations_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `roster`
  (`id`, `in_game_name`, `player_id`, `server_code`, `country`, `merit_ss1`, `merit_ss2`, `merit_ss3`, `status`, `submitted_by_uid`)
VALUES
  ('seed_11104102696', 'burgle', '11104102696', 'SS3-005', 'US', 0, 0, 16366572, 'approved', 'migrated_firestore'),
  ('seed_111044021682', 'Hoa Vinh', '111044021682', 'SS3-005', 'Việt Nam', 0, 0, 2500000, 'approved', 'migrated_firestore'),
  ('seed_111045023887', 'Mokyo', '111045023887', 'SS3-005', 'Indonesia', 0, 0, 2207003, 'approved', 'migrated_firestore'),
  ('seed_11104502477', 'NTT', '11104502477', 'SS3-005', 'VIETNAM', 0, 0, 1881972, 'approved', 'migrated_firestore'),
  ('seed_111048024641', 'HeriDugleng', '111048024641', 'SS3-005', 'Indonesia', 0, 0, 1570000, 'approved', 'migrated_firestore'),
  ('seed_1110480289', 'GTR33', '1110480289', 'SS3-005', 'Indonesia', 0, 0, 1450080, 'approved', 'migrated_firestore'),
  ('seed_11104702256', 'GiaCátLạn', '11104702256', 'SS3-005', 'VietNam', 0, 0, 1400000, 'approved', 'migrated_firestore'),
  ('seed_111041022947', 'OKEbroo', '111041022947', 'SS3-005', 'indonesia', 0, 0, 1200000, 'approved', 'migrated_firestore'),
  ('seed_111045022536', 'senSALVATORE', '111045022536', 'SS3-005', 'Indonesia', 0, 0, 1100000, 'approved', 'migrated_firestore'),
  ('seed_11104502702', 'Redsbroo', '11104502702', 'SS3-005', 'Indonesia', 0, 0, 1060097, 'approved', 'migrated_firestore'),
  ('seed_1110420280', 'Surp', '1110420280', 'SS3-005', 'Unknown', 0, 0, 1006888, 'approved', 'migrated_firestore'),
  ('seed_11104502693', 'Haidar ganteng', '11104502693', 'SS3-005', 'Zimbabwe', 0, 0, 1000000, 'approved', 'migrated_firestore'),
  ('seed_111038022112', 'ThaEm', '111038022112', 'SS3-005', 'VietNam', 0, 0, 1000000, 'approved', 'migrated_firestore'),
  ('seed_1110440280', 'WKxBIGHee', '1110440280', 'SS3-005', 'thailand', 0, 0, 927988, 'approved', 'migrated_firestore'),
  ('seed_111043022286', 'KhươngDuy', '111043022286', 'SS3-005', 'Vietnam', 0, 0, 877210, 'approved', 'migrated_firestore'),
  ('seed_111045025549', 'George', '111045025549', 'SS3-005', 'indonesia', 0, 0, 730758, 'approved', 'migrated_firestore'),
  ('seed_111045023958', 'MiXue', '111045023958', 'SS3-005', 'indonesia', 0, 0, 645353, 'approved', 'migrated_firestore'),
  ('seed_20052023', 'Oase', '20052023', 'SS3-005', 'Indonesia', 0, 0, 520000, 'approved', 'migrated_firestore'),
  ('seed_111045023128', 'Ardhybroo', '111045023128', 'SS3-005', 'Indonesia', 0, 0, 10, 'approved', 'migrated_firestore');
