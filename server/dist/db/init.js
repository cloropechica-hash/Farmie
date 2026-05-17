import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { CREATE_TABLES } from './schema.js';
const DB_PATH = process.env.DB_PATH || './data/farm.db';
let db;
export function getDb() {
    if (!db) {
        const dbDir = path.dirname(DB_PATH);
        if (!fs.existsSync(dbDir)) {
            fs.mkdirSync(dbDir, { recursive: true });
        }
        db = new Database(DB_PATH);
        db.pragma('journal_mode = WAL');
        db.pragma('foreign_keys = ON');
        db.exec(CREATE_TABLES);
        try {
            db.exec('ALTER TABLE players ADD COLUMN expansion_level INTEGER DEFAULT 0');
        }
        catch { }
        try {
            db.exec('ALTER TABLE quests ADD COLUMN completed INTEGER DEFAULT 0');
        }
        catch { }
        console.log('Database initialized at', DB_PATH);
    }
    return db;
}
//# sourceMappingURL=init.js.map