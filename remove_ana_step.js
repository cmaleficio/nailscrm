const sqlite3 = require('better-sqlite3');
const db = new sqlite3('dev.db');
const userId = '15fc5f31-a37b-47db-a4c1-4872ca6968ce';

db.exec('BEGIN');

try {
  console.log('Paso 1: appointment_photos');
  db.prepare('DELETE FROM appointment_photos WHERE appointment_id IN (SELECT id FROM appointments WHERE client_id = ?)').run(userId);
  console.log('OK');

  console.log('Paso 2: cancelled_appointments');
  db.prepare('DELETE FROM cancelled_appointments WHERE client_id = ?').run(userId);
  console.log('OK');

  console.log('Paso 3: payment_allocations');
  const purchaseIds = db.prepare('SELECT id FROM service_purchases WHERE user_id = ?').all(userId).map(r => r.id);
  console.log('Purchases:', purchaseIds);
  for (const pid of purchaseIds) {
    db.prepare('DELETE FROM payment_allocations WHERE purchase_id = ?').run(pid);
  }
  console.log('OK');

  console.log('Paso 4: service_purchases');
  db.prepare('DELETE FROM service_purchases WHERE user_id = ?').run(userId);
  console.log('OK');

  console.log('Paso 5: payments');
  db.prepare('DELETE FROM payments WHERE user_id = ?').run(userId);
  console.log('OK');

  console.log('Paso 6: appointments');
  db.prepare('DELETE FROM appointments WHERE client_id = ?').run(userId);
  console.log('OK');

  console.log('Paso 7: users');
  db.prepare('DELETE FROM users WHERE id = ?').run(userId);
  console.log('OK');

  db.exec('COMMIT');
  console.log('COMMIT OK');
} catch (e) {
  console.error('ERROR en paso:', e.message);
  db.exec('ROLLBACK');
} finally {
  db.close();
}
