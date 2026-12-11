import Database from 'better-sqlite3';
import fs from 'fs';

const sqlite = new Database('./dev.db');
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

const sql = fs.readFileSync('./drizzle/0028_wakeful_tiger_shark.sql', 'utf8');
const statements = sql.split('--> statement-breakpoint').map(s => s.trim()).filter(s => s.length > 0);

for (const stmt of statements) {
  try {
    sqlite.exec(stmt);
    console.log('OK:', stmt.substring(0, 60) + '...');
  } catch (e) {
    console.error('ERROR:', e.message);
    console.error('Statement:', stmt.substring(0, 200));
  }
}
console.log('Migration applied');