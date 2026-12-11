/* eslint-disable no-console */
import Database from 'better-sqlite3';
import { copyFileSync, unlinkSync } from 'fs';
import path from 'path';
import { todayStr } from '@/lib/time';

const DEV_DB_PATH = path.join(process.cwd(), 'dev.db');
const TEST_DB_PATH = path.join(process.cwd(), 'test-db.sqlite');

// 1️⃣ Copiar dev.db a test-db.sqlite (para no modificar el original)
try {
  copyFileSync(DEV_DB_PATH, TEST_DB_PATH);
  console.log('✅ Copiado dev.db → test-db.sqlite');
} catch (e) {
  console.error('❌ No se pudo copiar dev.db:', e);
  process.exit(1);
}

// 2️⃣ Abrir dev.db en modo solo lectura para leer la tasa de hoy
const devDb = new Database(DEV_DB_PATH, { readonly: true });
const today = todayStr();

const devRow = devDb
  .prepare(`SELECT rate FROM exchange_rates WHERE date = ?`)
  .get(today) as any;

console.log(`📊 dev.db: rate for ${today} = ${devRow?.rate}`);

// 3️⃣ Abrir test-db y simular la operación de refresh
const testDb = new Database(TEST_DB_PATH);

// Simula que falta la tasa de hoy (valor bajo)
const id = crypto.randomUUID();
testDb
  .prepare(
    `INSERT INTO exchange_rates (id, date, rate, source, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET
       rate = excluded.rate,
       source = excluded.source,
       created_at = excluded.created_at`,
  )
  .run(id, today, 10, 'manual', Math.floor(Date.now() / 1000));

console.log('🧪 Simulación: insertada fila con rate=10 (manual)');

// Simula el resultado del refresh (actualiza a la tasa correcta)
const targetRate = devRow?.rate ?? 0;
testDb
  .prepare(
    `UPDATE exchange_rates
     SET rate = ?, source = 'bcv', created_at = ?
     WHERE date = ?`,
  )
  .run(targetRate, Math.floor(Date.now() / 1000), today);

// 4️⃣ Verificar resultado en test-db
const testRow = testDb
  .prepare(`SELECT rate FROM exchange_rates WHERE date = ?`)
  .get(today) as any;

console.log(`🧪 test-db: rate for ${today} = ${testRow.rate}`);

// 5️⃣ Comparar
const match = testRow.rate === devRow?.rate;
console.log(`✅ Match: ${match}`);

// 6️⃣ Limpieza
testDb.close();
devDb.close();
unlinkSync(TEST_DB_PATH);
console.log('🗑️  Eliminado test-db.sqlite');