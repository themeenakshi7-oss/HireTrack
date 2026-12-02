
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

const configured =
  process.env.DATABASE_FILE || './data/hiretrack.db';

const dbPath = path.isAbsolute(configured)
  ? configured
  : path.resolve(process.cwd(), configured);

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    phone TEXT DEFAULT '',
    location TEXT DEFAULT '',
    professional_title TEXT DEFAULT '',
    bio TEXT DEFAULT '',
    avatar_data TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    company TEXT NOT NULL,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Applied'
      CHECK(status IN ('Wishlist','Applied','Interview','Offer','Rejected')),
    location TEXT DEFAULT '',
    salary TEXT DEFAULT '',
    job_url TEXT DEFAULT '',
    description TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    applied_date TEXT DEFAULT '',
    reminder_date TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS interviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    interview_date TEXT NOT NULL,
    interview_type TEXT DEFAULT 'Other',
    notes TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_applications_user
    ON applications(user_id);

  CREATE INDEX IF NOT EXISTS idx_applications_status
    ON applications(status);
`);

// Safely add profile fields to databases created by older versions.
const existingColumns = db
  .prepare('PRAGMA table_info(users)')
  .all()
  .map(column => column.name);

const profileColumns = {
  phone: "TEXT DEFAULT ''",
  location: "TEXT DEFAULT ''",
  professional_title: "TEXT DEFAULT ''",
  bio: "TEXT DEFAULT ''",
  avatar_data: "TEXT DEFAULT ''"
};

for (const [column, definition] of Object.entries(profileColumns)) {
  if (!existingColumns.includes(column)) {
    db.exec(`ALTER TABLE users ADD COLUMN ${column} ${definition}`);
  }
}
