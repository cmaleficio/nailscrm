# Nails App – Plan de Implementación para Lanzamiento Comercial

> **For agentic workers:** REQUIRED SUB-SKILL: `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Preparar Nails App para ser comercializado como SaaS, abordando facturación, publicación, pruebas integradas y corrección de bugs críticos, **excluyendo la integración de pasarela de pago real** (tema Venezuela aparte).

**Architecture:** Modular con separación de responsabilidades: módulos de citas, pagos, inventario, legal, SEO, respaldo. Se mantiene arquitectura Next.js 14 App Router + Drizzle ORM + SQLite + mejoras incrementales.

**Tech Stack:** Next.js 16.3.6, React 19, TypeScript, Tailwind CSS v4, Drizzle ORM, better‑sqlite3 v13, next‑auth v5, vitest v2.1.9, jsdom, PowerShell runners, scripts backup.

## Global Constraints
- `next` y `eslint-config-next` pineados a versión exacta, moverse juntos.
- No usar `npm audit fix` sin arreglo oficial.
- Variables de entorno requeridas: `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_FACEBOOK_ID`, `AUTH_FACEBOOK_SECRET`, `NEXTAUTH_SECRET`, `ADMIN_EMAIL`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`, `AUTH_URL`, `PORT`.
- Sin Dockerfile ni docker-compose en repo actual.
- Sin pasarela de pago real (Stripe/MercadoPago) por ahora.
- Sin internacionalización completa, solo español.
- Base de datos SQLite con pragma `journal_mode=WAL`, `foreign_keys=ON`.

---

## Fase 0: Preparación y Baseline

### Tarea 0.1: Dockerfile + docker-compose
- Crear `Dockerfile` multi‑stage (builder + runner).
- Crear `docker-compose.yml` con servicios `app` + `db`.
- **Test:** `docker build -t nails .` y `docker compose up -d`.
- **Commit.**

### Tarea 0.2: CI/CD GitHub Actions
- Añadir `.github/workflows/ci.yml`: install, lint, test, build.
- Añadir `.github/workflows/deploy.yml`: deploy a Vercel/servidor propio.
- **Test:** push a `main` y verificar pipeline green.
- **Commit.**

### Tarea 0.3: Variables de entorno
- Renombrar `.env.template` → `.env.example` con placeholders.
- Documentar variables requeridas en README.
- **Commit.**

---

## Fase 1: Facturación e Impuestos

### Tarea 1.1: Migración `client_invoices`
- Crear `drizzle/0028_client_invoices.sql` con tabla `client_invoices` (id, client_id, appointment_id, invoice_number, amount_usd, currency, tax_rate, tax_amount, net_amount, total_amount, status, due_date, created_by, created_at).
- Añadir modelo en `src/db/schema.ts`.
- Ejecutar `npm run db:migrate`.
- **Commit.**

### Tarea 1.2: Endpoints de invoices
- `src/app/api/client-invoices/route.ts`: POST, GET.
- `src/app/api/client-invoices/[id]/route.ts`: GET, PATCH.
- Permiso: `financials` (o `balances`).
- **Commit.**

### Tarea 1.3: Impuestos
- Crear tabla `tax_configurations` (IVA 16 %, ISLR 3 %).
- Endpoints `GET /api/tax-config`, `PATCH /api/tax-config` (solo superadmin).
- UI en panel financials.
- **Commit.**

### Tarea 1.4: Generación automática de invoice
- Hook en `completeAppointmentDialog` que llame `POST /api/client-invoices` al completar cita.
- Vincular invoice a `payment_receipts` si se pagó al momento.
- **Commit.**

---

## Fase 2: Publicación y Empaquetado

### Tarea 2.1: Dominio real
- Actualizar `NEXT_PUBLIC_SITE_URL` y `AUTH_URL` al dominio de producción.
- Actualizar `next.config.ts` (`CANONICAL_ORIGIN`, `WWW_HOST`).
- **Commit.**

### Tarea 2.2: Cloudflare Tunnel + cron BCV
- Documentar configuración de cron‑job.org llamando `GET /api/exchange-rate/refresh` con header `Authorization: Bearer <CRON_SECRET>`.
- **Commit.**

---

## Fase 3: Pruebas Integradas

### Tarea 3.1: Tests de API
- Añadir tests con `supertest`/`msw` para `/api/payments`, `/api/balances`, `/api/client-invoices`, `/api/inventory/low-stock`.
- **Commit.**

### Tarea 3.2: Tests de backup/restore
- Crear tests para `scripts/backup/backup-runner.ts` y `restore-runner.ts` usando directorios temporales.
- **Commit.**

### Tarea 3.3: Cobertura
- Configurar vitest coverage ≥80 %.
- **Commit.**

---

## Fase 4: Bugs Críticos

### Tarea 4.1: Superadmin sin ADMIN_EMAIL
- Añadir aviso en UI cuando falte `ADMIN_EMAIL`.
- **Commit.**

### Tarea 4.2: CRON_SECRET por header
- Verificar `isValidCronSecret()` usa SHA‑256 y compara ambos lados.
- Añadir test de auth solo por header.
- **Commit.**

### Tarea 4.3: Validación de imágenes
- Añadir tests con fixtures reales de JPG/PNG/WebP/GIF/HEIC.
- **Commit.**

### Tarea 4.4: Stock bajo
- Endpoint `GET /api/inventory/low-stock`.
- Badge “Stock bajo” en UI.
- **Commit.**

### Tarea 4.5: Barcode UI
- Añadir campo barcode + escáner en formulario de producto.
- **Commit.**

### Tarea 4.6: Graphify
- Ejecutar `graphify_rebuild.py --finish`.
- **Commit.**

---

## Fase 5: Seguridad y SEO

### Tarea 5.1: Rate limiting
- Añadir middleware en `src/proxy.ts` o app router para endpoints públicos.
- **Commit.**

### Tarea 5.2: CSP/HSTS (opcional)
- Evaluar CSP que permita tracking‑tags; HSTS detrás de Cloudflare.
- Documentar decisión.
- **Commit.**

### Tarea 5.3: SEO lastModified + robots
- Añadir `lastModified` dinámico en `sitemap.ts`.
- Asegurar `/uploads/` permitido en robots.
- **Commit.**

### Tarea 5.4: Legal pages editables
- Conectar `/dashboard/legal` y `/dashboard/legal/terms` a `legal_settings`.
- Verificar que páginas públicas reflejen cambios.
- **Commit.**

---

## Fase 6: Monitoreo

### Tarea 6.1: Health check
- Endpoint `GET /api/health` con estado DB, BCV rate, variables críticas.
- **Commit.**

### Tarea 6.2: Logs de actividad
- Asegurar `activity_logs` registra acciones críticas.
- UI en `/dashboard/activity`.
- **Commit.**

---

## Checklist final antes de considerar lista para venta
- [ ] Dockerfile + CI/CD operativos.
- [ ] Facturación automática con impuestos.
- [ ] Pruebas integradas passing.
- [ ] Bugs críticos resueltos.
- [ ] SEO y legal pages completos.
- [ ] Seguridad básica implementada.
- [ ] Monitoreo básico.

---

**Elección de ejecución:**
1. **Subagent‑Driven (recomendado)** – dispatch subagent per task, review between tasks.
2. **Inline Execution** – execute tasks in this session using `executing-plans`.

Which approach?
