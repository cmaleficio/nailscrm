import Database from 'better-sqlite3';

const sqlite = new Database('./dev.db');
const tables = sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND (name LIKE '%promotion%' OR name LIKE '%client_rewards%')").all();
console.log('Promotion tables:', JSON.stringify(tables));

const cols = sqlite.prepare('PRAGMA table_info(service_purchases)').all();
console.log('service_purchases columns:', JSON.stringify(cols.map(c => c.name)));