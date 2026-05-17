export const CREATE_TABLES = `
CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  level INTEGER DEFAULT 1,
  exp INTEGER DEFAULT 0,
  gp INTEGER DEFAULT 500,
  gems INTEGER DEFAULT 0,
  energy INTEGER DEFAULT 50,
  max_energy INTEGER DEFAULT 50,
  reputation INTEGER DEFAULT 0,
  farm_rank INTEGER DEFAULT 1,
  expansion_level INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  last_login TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS plots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL,
  x INTEGER NOT NULL,
  y INTEGER NOT NULL,
  state TEXT DEFAULT 'empty',
  crop_type TEXT,
  planted_at TEXT,
  water_count INTEGER DEFAULT 0,
  fertilizer INTEGER DEFAULT 0,
  soil_type TEXT DEFAULT 'normal',
  FOREIGN KEY (player_id) REFERENCES players(id)
);

CREATE TABLE IF NOT EXISTS inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL,
  item_type TEXT NOT NULL,
  item_name TEXT NOT NULL,
  quantity INTEGER DEFAULT 0,
  FOREIGN KEY (player_id) REFERENCES players(id),
  UNIQUE(player_id, item_type, item_name)
);

CREATE TABLE IF NOT EXISTS equipment (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL,
  tool_name TEXT NOT NULL,
  level INTEGER DEFAULT 1,
  FOREIGN KEY (player_id) REFERENCES players(id),
  UNIQUE(player_id, tool_name)
);

CREATE TABLE IF NOT EXISTS quests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL,
  quest_type TEXT NOT NULL,
  quest_name TEXT NOT NULL,
  description TEXT NOT NULL,
  objective TEXT NOT NULL,
  progress INTEGER DEFAULT 0,
  target INTEGER NOT NULL,
  completed INTEGER DEFAULT 0,
  reward_gp INTEGER DEFAULT 0,
  reward_exp INTEGER DEFAULT 0,
  FOREIGN KEY (player_id) REFERENCES players(id)
);

CREATE TABLE IF NOT EXISTS achievements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL,
  achievement_name TEXT NOT NULL,
  unlocked_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (player_id) REFERENCES players(id)
);

CREATE TABLE IF NOT EXISTS animals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL,
  animal_type TEXT NOT NULL,
  purchased_at TEXT NOT NULL,
  last_harvest TEXT NOT NULL,
  x REAL DEFAULT 0,
  y REAL DEFAULT 0,
  FOREIGN KEY (player_id) REFERENCES players(id)
);
`;
