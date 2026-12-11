# Informe de Alcance – Nails App: Preparación para Lanzamiento Comercial

**Fecha:** 2026‑11‑14  
**Versión actual:** 0.1.0 (privado)  
**Objetivo:** Convertir Nails App en producto comercializable como SaaS, **sin integrar pasarela de pago real** (tema Venezuela tratado aparte).  

---

## 1. Visión General
- Repositorio Next.js 16.3.6 + Drizzle ORM + SQLite (`better-sqlite3`).  
- Núcleo funcional: agenda, citas, compras, reseñas, reservas grupales, uploads, logica pagos manual, calendario Google push solo escritura.  
- Falta: facturación automática, publicación/empaquetado, emails, pruebas integradas, algunos bugs de seguridad y SEO.  
- Estructura ya bien definida: `src/app/api/**`, `src/lib/auth*, authz*, image-upload*, private-media*, seo.ts`, `drizzle/config.ts`, `vitest.config.ts`.  

---

## 2. Brechas Críticas (Must‑Have)

| # | Área | Descripción | Acción concreta |
|---|------|-------------|-----------------|
| 1 | **Facturación** | Generar facturas electrónicas al completar cita, incluir IVA (16 %) e ISLR (3 %). | Crear tabla `client_invoices`, migración `0028_client_invoices.sql`, endpoints `POST /api/client-invoices`, `GET /api/client-invoices`, `GET /api/client-invoices/[id]`, `PATCH ...`. |
| 2 | **Impuestos** | Calcular `tax_amount = net * tax_rate` y mostrar en invoice. | Tabla `tax_configurations` (IVA, ISLR); UI en financials panel. |
| 3 | **Publicación / Empaquetado** | Dockerfile, docker‑compose, CI/CD, dominio real, variables `.env` pobladas. | Crear `Dockerfile` multi‑stage; `docker-compose.yml`; GitHub Actions workflow `ci.yml` + `deploy.yml`; actualizar `NEXT_PUBLIC_SITE_URL` → dominio real. |
| 4 | **Emails automatizados** | Envío de confirmaciones, recordatorios de cita, facturas. | Integrar SMTP (nodemailer/resend) o servicio externo; endpoints para enviar email (no especificados aún). |
| 5 | **Pruebas integradas** | Tests de API (supertest/msw), integración de pagos/balances/invoices, backup/restore, Graphify pipeline. | Agregar suites de integración; cobertura unitaria ≥80 %; tests de backup/restore end‑to‑end. |

---

## 3. Mejoras Medianas (Should‑Have)

- **Alertas de stock bajo**: endpoint `GET /api/inventory/low-stock`; badge “Stock bajo” en dashboard inventario.  
- **Escaneo de barcodes**: formulario de escaneo en productores, almacenar `barcode` en `inventory_items`.  
- **Endpoint low‑stock**: devuelve items con `stock <= min_stock` o `is_exhausted=1`.  
- **Tests E2E básicos** (Playwright opcional): flujos completo cliente → reserva → pagar → perfil.  
- **Cobertura de código** >80 % en vitest.  

---

## 4. Bugs Conocidos / Pendientes

| ID | Bug | Severidad | Estado |
|----|-----|-----------|--------|
| B‑01 | `isSuperAdminEmail()` falla cerrado si `ADMIN_EMAIL` ausente → nadie superadmin. | Crítico | Parcheado (verifica UI mensaje). |
| B‑02 | `CRON_SECRET` antes enviado por query string (`?secret=`). | Alto | Ahora solo por header `Authorization: Bearer`. |
| B‑03 | Validación imágenes: bytes mágicos JPG/PNG/WebP/GIF/HEIC; límite 25 MB. | Alto | Tests existentes, verificar fixtures reales. |
| B‑04 | Alertas automáticas de stock bajo: faltan endpoint y UI. | Medio | Pendiente. |
| B‑05 | Escaneo de códigos de barras: campo existe pero sin UI ni endpoint. | Medio | Pendiente. |
| B‑06 | Pipeline Graphify primera corrida imprime `FALTAN EXTRACCIÓN SEMANTICA`. | Medio | Despachar subagentes + `--finish`. |
| B‑07 | No hay middleware rate‑limiting básico. | Bajo | Opcional. |
| B‑08 | `lastModified` en sitemap/robots: no dinámico. | Bajo | Añadir aproximado. |

---

## 5. SEO & Metadatos

- **Sitemap estático** (5 rutas): `/` (1.0, weekly), `/book` (0.9, weekly), `/reviews` (0.6, weekly), `/condiciones` (0.3, yearly), `/politicas` (0.3, yearly).  
- **Robots.txt**: disallow `/api/`, `/dashboard`, `/profile`, `/complete-registration`, `/login`, `/success`, `/review/`. `/uploads/` **NO** bloqueado (SEO Google Images).  
- **Falta `lastModified`**: Google ignora; se podría añadir `new Date()` en archivo generado en build.  

---

## 6. Legal Pages Editables

- Rutas `/politicas` y `/condiciones` deben escribir `legal_settings` singleton (9 campos).  
- UI en `/dashboard/legal` y `/dashboard/legal/terms` debe permitir edición por admin.  
- Verificar que cambios se reflejen en página pública al instante.  

---

## 7. Pipeline Graphify

1. Si la primera ejecución muestra `FALTAN EXTRACCIÓN SEMANTICA`:  
   - Despachar subagentes (uno por documento pendiente) usando `extraction-spec.md`.  
   - Ejecutar `scripts/graphify_rebuild.py` (construcción grafo, cache chunks).  
   - Finalizar con `scripts/graphify_rebuild.py --finish` (reenetiqueta comunidades, `graph.json`, `manifest`, `cost.json`).  

---

## 8. Despliegue y Observabilidad

- **Dockerfile** y `docker-compose.yml` (fase 0).  
- **Cloudflare Tunnel** + cron diario `GET /api/exchange-rate/refresh` con header `Authorization: Bearer <CRON_SECRET>`.  
- **Health check** endpoint `/api/health` (DB, BGV rate, variables críticas).  
- Logs de actividad (`activity_logs`) en `/dashboard/activity`.  

---

## 9. Testing

- **Unit:** ~380 pruebas (funciones puras).  
- **Integración:** nuevos suites para `/api/payments`, `/api/balances`, `/api/client-invoices`, `/api/inventory/low-stock`.  
- **Backup/Restore:** scripts `scripts/backup/*.ts`; crear tests (opcional).  
- **Graphify:** verificación de `graphify-out/` y `graph.json`.  

---

## 10. Prioridad de Entregas (Fases)

| Fase | Objetivo | Entregable clave |
|------|----------|------------------|
| **0** | Preparación: Docker, CI/CD, variables, dominio | `Dockerfile`, `docker-compose.yml`, `ci.yml`, `deploy.yml`. |
| **1** | Facturación: tabla `client_invoices`, impuestos, invoice auto‑generado | Endpoints + UI en financials. |
| **2** | Publicación/empaquetado: Docker, CI, variables reales | Repositorio empaquetado, despliegue local. |
| **3** | Pruebas integradas: API + backup/restore + Graphify | Suite passing en CI. |
| **4** | Bugs críticos: superadmin, CRON_SECRET, validación imagen, stock bajo, barcode | Correcciones y endpoints. |
| **5** | Seguridad/SEO: rate‑limit, CSP/HSTS, robots, lastModified | Middleware, ajustes next.config.ts. |
| **6** | Monitoreo: health check, logs de actividad | `/api/health`, logs. |

---

## 11. Arte Produced (ruta)

- `docs/superpowers/reports/Nails-App-Commercialization-Requirements.md` (este informe).  
- Próximo: `docs/superpowers/plans/2026-11-14-Nails-App-Commercial-Launch-Plan.md`.  

---
*Este documento es el alcance formal para iniciar la fase de implementación. Cada ítem de la tabla “Prioridad de entregas” corresponde a una tarea del plan.*
