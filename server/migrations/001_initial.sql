-- CITRON LAB — PostgreSQL Initial Schema (10 Isometric Lab Tasks)

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  telegram_id BIGINT UNIQUE NOT NULL,
  username TEXT,
  display_name TEXT NOT NULL DEFAULT 'Anvarbek',
  total_xp INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS levels (
  id INTEGER PRIMARY KEY,
  room_code TEXT NOT NULL,
  title_uz TEXT NOT NULL,
  title_ru TEXT NOT NULL,
  base_xp INTEGER NOT NULL DEFAULT 7,
  par3 INTEGER NOT NULL,
  par2 INTEGER NOT NULL,
  par1 INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS progress (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  level_id INTEGER NOT NULL REFERENCES levels(id) ON DELETE CASCADE,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  best_xp INTEGER NOT NULL DEFAULT 0,
  best_steps INTEGER NOT NULL DEFAULT 999,
  best_time_sec INTEGER NOT NULL DEFAULT 0,
  best_code TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, level_id)
);

INSERT INTO levels (id, room_code, title_uz, title_ru, base_xp, par3, par2, par1) VALUES
  (1,  'S-021', 'Birinchi qadam',       'Первый шаг',            7,  8,  9, 10),
  (2,  'S-022', 'Kislota yo‘lagi',      'Кислотный коридор',     7, 12, 14, 16),
  (3,  'S-023', 'Qisqa marshrut',       'Короткий маршрут',      7,  8, 10, 12),
  (4,  'S-024', 'Server xonasi',        'Серверная комната',     7, 15, 17, 19),
  (5,  'S-025', 'Sovutish moduli',      'Модуль охлаждения',     7, 18, 20, 23),
  (6,  'S-026', 'Ikki bo‘limli zal',    'Двойной серверный зал', 7, 24, 26, 29),
  (7,  'S-027', 'Zich labirint',        'Плотный лабиринт',      7, 20, 22, 25),
  (8,  'S-028', 'Xavfsizlik protokoli', 'Протокол безопасности', 7, 24, 26, 29),
  (9,  'S-029', 'Zaxira data-markaz',   'Резервный дата-центр',  7, 21, 23, 26),
  (10, 'S-030', 'CITRON Yadro',         'Ядро CITRON',           7, 18, 20, 23)
ON CONFLICT (id) DO UPDATE SET
  room_code = EXCLUDED.room_code,
  title_uz = EXCLUDED.title_uz,
  title_ru = EXCLUDED.title_ru,
  base_xp = EXCLUDED.base_xp,
  par3 = EXCLUDED.par3,
  par2 = EXCLUDED.par2,
  par1 = EXCLUDED.par1;
