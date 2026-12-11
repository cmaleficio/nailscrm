/**
 * Limitador de intentos fallidos de códigos promocionales
 * En memoria (single process deployment)
 */

interface AttemptRecord {
  count: number;
  firstAttempt: number;
  blockedUntil: number;
}

const attempts = new Map<string, AttemptRecord>();

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 10 * 60 * 1000; // 10 minutos
const BLOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutos

/**
 * Registra un intento fallido y verifica si debe bloquearse
 * @param identifier Identificador único (ej: userId o IP)
 * @returns true si el intento está permitido, false si bloqueado
 */
export function recordFailedAttempt(identifier: string): boolean {
  const now = Date.now();
  const record = attempts.get(identifier);

  if (!record) {
    attempts.set(identifier, { count: 1, firstAttempt: now, blockedUntil: 0 });
    return true;
  }

  // Verificar si está bloqueado
  if (record.blockedUntil > now) {
    return false;
  }

  // Limpiar ventana antigua
  if (now - record.firstAttempt > WINDOW_MS) {
    attempts.set(identifier, { count: 1, firstAttempt: now, blockedUntil: 0 });
    return true;
  }

  // Incrementar contador
  record.count += 1;

  // Bloquear si excede límite
  if (record.count > MAX_ATTEMPTS) {
    record.blockedUntil = now + BLOCK_DURATION_MS;
    return false;
  }

  return true;
}

/**
 * Registra un intento exitoso (resetea el contador)
 */
export function recordSuccess(identifier: string): void {
  attempts.delete(identifier);
}

/**
 * Verifica si un identificador está bloqueado
 */
export function isBlocked(identifier: string): boolean {
  const record = attempts.get(identifier);
  if (!record) return false;
  return record.blockedUntil > Date.now();
}

/**
 * Limpia registros antiguos (llamar periódicamente)
 */
export function cleanup(): void {
  const now = Date.now();
  for (const [key, record] of attempts.entries()) {
    if (record.blockedUntil < now && now - record.firstAttempt > WINDOW_MS) {
      attempts.delete(key);
    }
  }
}

// Limpiar cada 5 minutos
setInterval(cleanup, 5 * 60 * 1000);