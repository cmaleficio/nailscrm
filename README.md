# Nails App — Sistema de Gestión para Salón de Nail Design

Aplicación web (SaaS/CRM) para la gestión integral de un salón de nail design. Los clientes reservan citas desde su celular; la manicurista administra agenda, clientes y servicios desde un dashboard, con sincronización a Google Calendar y comunicación por WhatsApp.

## Stack

- **Framework:** Next.js 14+ (App Router, `src/`)
- **Lenguaje:** TypeScript
- **Estilos:** Tailwind CSS + shadcn/ui (paleta rosa pastel)
- **Base de datos:** SQLite (`better-sqlite3`), tablas en `src/db/schema.ts`
- **ORM:** Drizzle ORM (queries SQL puras)
- **Autenticación:** NextAuth v5 (Auth.js) con Google, Facebook y Credentials (correo/contraseña)
- **Sincronización:** Google Calendar API (push one-way a calendarios de cliente y admin)
- **Comunicación:** Deep links de WhatsApp (`wa.me`)
- **Despliegue:** local + Cloudflare Tunnel

## Requisitos

- Node.js 18.17+ (probado con Node 24)
- Cliente OAuth de Google con scopes `openid email profile` y `https://www.googleapis.com/auth/calendar.events`
- Cuenta de desarrollador de Facebook para el provider (opcional)

## Configuración

Copiar `.env.template` a `.env` y completar:

| Variable | Descripción |
| --- | --- |
| `AUTH_GOOGLE_ID` | Client ID de Google OAuth (nombres v5 de Auth.js) |
| `AUTH_GOOGLE_SECRET` | Client Secret de Google OAuth |
| `AUTH_FACEBOOK_ID` | App ID de Facebook (opcional) |
| `AUTH_FACEBOOK_SECRET` | App Secret de Facebook (opcional) |
| `NEXTAUTH_SECRET` | Secreto para firmar sesiones |
| `ADMIN_EMAIL` | Email del admin principal (superadmin) |
| `CRON_SECRET` | Secreto para los cron de la tasa BCV: refresh diario (`/api/exchange-rate/refresh`) y backfill de gaps (`/api/exchange-rate/backfill`). Se envía **solo** por el header `Authorization: Bearer <secreto>`; la variante `?secret=` en el query string se retiró porque una URL con query acaba en los logs del túnel, en el `Referer` y en el historial del navegador. |
| `NEXT_PUBLIC_SALON_NAME` | Nombre mostrado del salón |
| `NEXT_PUBLIC_SITE_URL` | Origen público del sitio, sin barra final (ej. `https://tu-dominio.com`). Lo usan `robots.txt`, `sitemap.xml` y el `metadataBase` del layout raíz. Si no se define cae a `AUTH_URL` y después a `http://localhost:3001`, y un sitemap lleno de `localhost` no lo indexa nadie. Es estático: cambiarla exige `npm run build`. |
| `RISC_SERVICE_ACCOUNT_JSON_PATH` | (Opcional) Ruta al JSON key del service account de Google RISC (Cross-Account Protection). Crear el SA con rol `RISC Service Agent` en GCP y guardar el JSON fuera del repo. |
| `RISC_RECEIVER_URL` | (Opcional) URL pública del receptor de eventos RISC, normalmente `https://<tu-dominio>/api/risc/events`. Solo se usa al ejecutar `npm run risc:register`. |

> **Nota:** Auth.js v5 lee las credenciales como `AUTH_<PROVIDER>_ID` / `AUTH_<PROVIDER>_SECRET`. No usar los nombres antiguos `GOOGLE_CLIENT_ID`.
> **Acceso multi-dispositivo:** no hace falta `NEXTAUTH_URL`; Auth.js v5 detecta el host desde la petición, así el login con Google funciona desde localhost, la IP del servidor o el túnel.

## Ejecución

```bash
npm install
npm run db:setup   # genera y aplica migraciones + datos de semilla
npm run dev        # desarrollo
```

Para producción local: `npm run build && npm start`.

## Comandos útiles

```bash
npm run db:generate   # genera migración desde src/db/schema.ts
npm run db:migrate    # aplica migraciones
npm run db:seed:client # regenera datos demo del cliente (clienta@email.com / Cliente123!)
npm run db:seed:finance # regenera datos demo de finanzas (proveedores, bancos, facturas, inventario)
npm run db:seed:privacy # inserta/actualiza la fila legal_settings de la política de privacidad (placeholders editables luego en /dashboard/legal)
npm run risc:register  # registra /api/risc/events en el stream de Google RISC (requiere RISC_SERVICE_ACCOUNT_JSON_PATH y RISC_RECEIVER_URL)
npm run lint          # ESLint
npx tsc --noEmit      # typecheck
```

## Datos demo

- **Cliente:** `clienta@email.com` / `Cliente123!` (Ana Martínez). El seed `db:seed:client` crea o actualiza este usuario con dirección, notas técnicas, citas de ejemplo (próxima con foto de referencia + completadas con foto final, reseñas y snapshots de compra), fotos de servicios para el home, horario de trabajo por defecto y pagos demo (PAGO-001 $35, PAGO-002 $10). Es re-ejecutable: borra y regenera las citas del demo.
- **Admin:** el `ADMIN_EMAIL` configurado se promueve automáticamente a superadmin al iniciar sesión con Google.

## Funcionalidades principales

- **SEO:** `robots.txt` y `sitemap.xml` generados por Next (`src/app/robots.ts` y `src/app/sitemap.ts`), con la lista de rutas en `src/lib/seo.ts` como única fuente de verdad para los dos. El sitemap expone solo las 5 rutas públicas con valor SEO (`/`, `/book`, `/reviews`, `/politicas`, `/condiciones`) y `robots.txt` bloquea el dashboard, el portal de cliente, las APIs y las páginas públicas sin valor de búsqueda (`/login`, `/success`, `/review/[id]`, que además llevan `noindex`). **Las fotos de `/public/uploads` no se bloquean a propósito**: son el mayor activo del sitio en Google Images. `www` redirige al dominio canónico. El origen sale de `NEXT_PUBLIC_SITE_URL`.
- **Reserva en 3 pasos:** elige servicio, horario y confirmas. En el último paso puedes subir fotos de referencia o elegir modelos del muro de inspiración. Si el día no tiene horarios disponibles, puedes unirte a la lista de espera con un clic.
- **Lista de espera:** los clientes que se unen aparecen en la pestaña "Espera" del dashboard; el admin los contacta por WhatsApp (queda marcado como notificado) o elimina la entrada.
- **Muro de inspiración:** fotos finales de citas compartidas y fotos destacadas subidas por el admin desde `/dashboard/gallery` (pre-llenado del muro sin necesidad de completar una cita), filtrables por servicio. Al hacer clic en una foto puedes agendar un servicio similar con ese modelo (si la foto tiene servicio asociado).
- **Visor de fotos con zoom y descarga:** cualquier foto del sitio (muro público, tarjetas de servicio, agenda de día y de "Pendientes", historial de "Canceladas", fotos de servicios, muro del admin, fotos finales publicables y capturas de pago) se abre a pantalla completa con pellizco, rueda del ratón, arrastre, doble toque y teclado (`Esc`, flechas, `+`/`-`/`0`). Desde ahí se **descarga el archivo original a resolución completa** con un nombre legible derivado del pie de foto. En el portal del cliente, "Tus uñas" muestra **todas** las fotos finales que el admin subió en cada cita, no solo la primera.
- **Dashboard admin:** agenda día/semana con carrusel de modelos de referencia al abrir una cita, botón "Completar" que sube varias fotos finales (publicadas en el muro) y registra pago del momento ($/Bs con tasa del día), "Nueva cita" para walk-ins (clientes no registrados), "Bloquear tiempo" para marcar horarios no disponibles y "Cancelar" con confirmación (elimina la cita definitivamente y queda archivada en la pestaña "Canceladas"). La pestaña **"Pendientes"** lista todas las citas sin completar (últimos 60 días + próximos 30) con secciones "Vencidas" y "Hoy y próximas", para que el admin pueda completar o cancelar citas pasadas sin navegar el calendario. En `/dashboard/services` hay botón "Eliminar" (solo servicios sin citas ni compras), y en `/dashboard/clients` se pueden eliminar clientes sin movimientos (sin citas, pagos ni lista de espera), tanto desde la lista como desde el panel CRM.
- **Cuentas por cobrar** en `/dashboard/balances`: total adeudado por cliente (calculado en vivo), historial de pagos y registro/borrado de pagos en $ o Bs con la tasa del día del BCV (scrapeada de bcv.org.ve) y abonos parciales. El estado `pending`/`partial`/`paid` de cada servicio ya no se deriva del total pagado: cada pago se reparte en FIFO entre los servicios no anulados (`payment_allocations`) y cada servicio muestra su estado real, además de qué pago lo cubrió ("Cubre: …"). La referencia del pago es opcional (los admins pueden dejar el campo vacío en cobros en efectivo). Incluye un **buscador** cliente-side (case-insensitive, ignora acentos) por nombre del cliente, teléfono o nombre de cualquier servicio en sus items pendientes, y la pestaña "Pagos recibidos": cuando el cliente reporta un pago en Bs con captura desde su perfil, el admin lo aprueba (descuenta el saldo) o lo rechaza con motivo. La tasa se refresca diariamente con el endpoint `GET /api/exchange-rate/refresh` (protegido por `CRON_SECRET`), que cron-job.org debe llamar a la URL pública del túnel; la fila se guarda bajo la **"Fecha Valor"** de la página del BCV (el BCV publica la tasa del día hábil siguiente desde la tarde anterior), no bajo "hoy", y si la página no trae fecha legible el refresh falla cerrado sin escribir nada. Para llenar los días sin tasa registrada existe `GET /api/exchange-rate/backfill` (misma auth) o, en local, `npm run db:backfill:rates`, que scrapean la serie histórica del BCV (`/estadisticas/indice-de-inversion`) e insertan solo las fechas faltantes; también hay un botón **"Rellenar tasas faltantes"** en `/dashboard/exchange-rates`. **Nuevo:** filtro por mes límite (`?month=YYYY-MM`, referencia `start_time`), bloque de servicios futuros dentro de cada cliente (`futureItems`), `unpaidAppointments` corregido con `DISTINCT appointment_id` y filtro por defecto `pending`.
- **Servicios ya realizados sin cita:** botón "Servicio realizado" en la agenda, en Balances (por cliente) y en el panel CRM. Crea una fila en `service_purchases` con `appointment_id = null` (CXC independiente, recalcula `recomputeFinancialStatus` y suma visita al cliente). Desde `/dashboard/balances` se puede eliminar cualquiera de estos registros (con confirmación), decrementando `total_visits` y recalculando el saldo.
- **Menú de navegación público editable:** el admin arma el menú superior de la landing desde `/dashboard/settings/navigation`. CRUD con reordenamiento por posición (fleches), `isActive` (visible) y `openInNewTab`. El `Header` consume `/api/nav-items` y muestra los items activos solo en escritorio (`hidden md:flex`). Seed inicial: Inicio, Políticas de privacidad, Términos y condiciones.
- **Compras** en `/dashboard/purchases`: facturas a proveedores en un grid maestro-detalle (de inventario con líneas de producto que registran entradas de stock, o gastos fijos en $/Bs), proveedores y categorías de gasto. Las facturas se pueden **editar** desde el grid; al añadir un producto sin código de inventario, el código se **genera automáticamente**.
- **Cuentas por pagar** en `/dashboard/accounts-payable`: facturas pendientes con aviso de vencimiento, registro de pagos a proveedores en $/Bs con tasa BCV y captura de transferencia obligatoria (el estado de la factura se recalcula solo) y cuentas bancarias del salón. La pestaña "Pagos realizados" muestra la miniatura de cada captura para poder ampliarla y verificarla.
- **Inventario** en `/dashboard/inventory`: productos con código (`ACR-001`…), código de barras y foto en un grid, existencias valorizadas (costo promedio ponderado), badge "Stock bajo", kardex de movimientos (salidas y ajustes con motivo) y uso de productos por servicio. La pestaña de productos incluye buscador por nombre, código, código de barras, categoría y subcategoría, con coincidencia sin distinguir mayúsculas ni acentos. Los ajustes requieren el permiso `adjustInventory`. Los esmaltes se organizan por **categoría** (ej: "Esmalte") y **subcategoría** (ej: "Max Glow"), con **máximo de usos** por producto separado del **total histórico** de usos (acumulado que nunca se reinicia). Se muestra el badge "Agotado" (manual o automático al alcanzar el máximo) con las dos cifras: "X/Y usos (total: Z)". Cargar stock o reabrir un producto agotado (este último con confirmación) reinicia el contador actual pero conserva el histórico, y al cargar stock el máximo se incrementa en la cantidad entrante. Cada producto tiene botón "Editar costo" (requiere `adjustInventory`) que corrige manualmente el `avg_cost` y deja huella con un movimiento `kind: "cost_adjust"` en el kardex.
- **Uso por cita:** al completar una cita desde la agenda se eligen qué esmaltes se usaron (agrupados por categoría → subcategoría); el registro descuenta stock, genera un movimiento "Uso en cita" en el kardex y alimenta el contador de usos de cada producto.
- **Estados financieros** en `/dashboard/financials`: P&L mensual con dos vistas — **Recaudación** (ingresos por pagos cobrados en el mes) y **Producción** (ingresos por servicios completados en el mes), cada uno con desglose por servicio, además de gastos por categoría y utilidad.
- **Configuración independiente por módulo** en `/dashboard/brand` (identidad), `/dashboard/settings` (horario de trabajo), `/dashboard/exchange-rates` (tasas BCV), `/dashboard/legal` y `/dashboard/legal/terms` (documentos legales) y `/dashboard/settings/navigation` (menú público). El legacy `settings` se expande a estos cinco permisos al leer un admin existente.
- **CRM de clientes** en `/dashboard/clients`: listado con búsqueda, alta manual, notas técnicas, teléfono/dirección/correo editables (el correo editable ayuda a unificar duplicados de Google), stats de visitas e ingresos, saldo pendiente con registro de pagos y botón de WhatsApp.
- **Detección de clientes duplicados (opcional):** interruptor en `/dashboard/settings` (permiso `clients`, apagado por defecto). Al registrarse con Google (o Facebook, que entra por el mismo landing), si ya existe una clienta con nombre similar el registro pregunta "¿Ya eres cliente?" con hasta 5 candidatas (solo nombre, teléfono enmascarado y nº de visitas). Al elegirla, el expediente viejo se **fusiona** en el de la sesión —citas, pagos, compras, capturas, lista de espera, cursos, saldo y notas técnicas se conservan— sin cerrar la sesión. La coincidencia se recalcula en el servidor (tildes, mayúsculas, typos; umbral de similitud 0.75) y también está disponible tarde en `/profile` ("¿No es tu expediente?").
- **Fusionar clientes (admin):** botón "Fusionar cliente…" en el panel CRM (`/dashboard/clients` y la agenda), con el permiso propio `mergeClients`. Elige la clienta que sobrevive, ve un resumen de qué se mueve (visitas, ingresos) y confirma: toda la historia de la absorbida pasa a la que sobrevive y la fila duplicada se elimina. A diferencia del auto-servicio, no exige similitud de nombres — es una elección explícita del admin para duplicados antiguos. Cada fusión queda registrada en el log de actividad.
- **Servicios principales + complementarios:** una cita puede llevar un servicio principal y hasta **4 complementarios**, que se reservan **corridos** (sin buffer) y suman duración y precio, tanto en `/book` como en la agenda del admin. En `/dashboard/services` cada servicio se marca como "Es complementario"; es un flag por servicio, no una matriz de compatibilidad. El principal es opcional (se pueden combinar solo complementarios). Si la combinación no cabe en el día, el sistema lo explica y pide quitar servicios en vez de ofrecer la lista de espera, que queda reservada para los días realmente llenos.
- **Cursos y servicios grupales:** los servicios pueden marcarse como "curso/grupo" (`is_group`) y el admin crea sesiones de curso desde la agenda seleccionando fecha/hora y varios alumnos; cada alumno inscrito genera su propia compra/CXC individual, la sesión aparece como bloque en la agenda (badge "Curso · N alumnos") y en `/dashboard/balances` se ve el desglose por ítem con badge de estado financiero y filtro por estado. Un curso se puede agendar solo, pero **no se combina** con servicios complementarios (las dos flags son excluyentes).
- **Reseñas post-cita:** tras completar una cita, la clienta puede dejar su reseña (estrellas + comentario) desde `/review/[id]` o el botón "Dejar reseña" en su perfil. Las reseñas pasan por **moderación del admin** (`/dashboard/reviews`, permiso `reviews`): pendientes → aprobadas o rechazadas. Solo las aprobadas se ven públicamente en la home y en `/reviews`, siempre con nombre de pila.
- **Fotos de servicios:** gestor en `/dashboard/services` y carrusel en las tarjetas del home. Los servicios se muestran **del más barato al más costoso** (tiebreaker por nombre) tanto en el home público como en el dashboard admin y en la API `/api/services`.
- **Muro del admin:** en `/dashboard/gallery` se suben fotos sueltas al muro (múltiples a la vez, con servicio asociado opcional y descripción).
- **Archivo de producción:** la pestaña "Producción" de `/dashboard/gallery` lista **todas** las fotos finales de citas completadas (compartidas o no en el muro), agrupadas por día con encabezados fijos y paginadas por "Cargar días anteriores". Filtros por rango de fechas, servicio y clienta (la búsqueda ignora tildes y acentos). Al hacer clic se abre el visor con zoom, teclado y descarga del archivo original con la fecha en el nombre. Es de solo lectura: para publicar o borrar fotos se sigue usando el botón "Muro" de la cita en la agenda.
- **Pasaporte de uñas del admin:** el panel de clientas (`/dashboard/clients` o el drawer desde la agenda) muestra un carrusel "Trabajos finalizados" con las fotos finales de cada visita completada, con selector para cambiar de visita. Antes solo se veían los modelos de referencia que sube la clienta.
- **Teléfono post-Google:** tras registrarse con Google se pide el teléfono en `/complete-registration`.
- **Permisos por admin:** en `/dashboard/admin-users` (solo superadmin) se asignan permisos por módulo (`users.permissions`), incluidos `brandSettings`, `workingHours`, `exchangeRates`, `legalSettings` y `navigation` de forma independiente; un admin con `null` tiene acceso a todo y el superadmin siempre accede a todo. El permiso legacy `settings` se expande automáticamente a los cinco módulos de configuración al leer o guardar permisos, y un valor corrupto o ausente en la columna se interpreta como **sin permisos** (nunca como acceso total). Hay select "Copiar de…" para replicar los permisos de otro admin. También aparece "Mis pagos" en el perfil del cliente para reportar pagos en Bs con captura.
- **Log de actividad:** auditoría de cambios por usuario en `/dashboard/activity` con filtros y paginación (permiso `activityLog`).

## Estructura

```
src/
  app/                 # rutas (public, (client), (admin))
    api/               # API routes (auth, appointments, admins, gallery, services, slots, upload, suppliers, bills, inventory, financials…)
  components/          # UI (BookingWizard, AppointmentCard, ClientCRMPanel, GalleryGrid, PhotoLightbox, PhotoThumb, PhotoCarousel, NewAppointmentDialog, BlockoutDialog, RegisterPaymentDialog, ReportPaymentDialog, BillFormDialog, SupplierPaymentDialog, MovementDialog, …)
  db/                  # conexión SQLite + schema Drizzle
  lib/                 # auth, auth.config, authz, calendar, slots, workingHours, availability, time, bcv, upload, zoom, download-name, seo, site-url
```

## Roles

- **Cliente:** reserva, próximas citas y pasaporte en `/profile`.
- Quitar un servicio que ya no quiere de una cita próxima, sin cancelarla entera.
- **Admin:** agenda día/semana, completar citas con fotos y pago (opcional, la deuda queda pendiente si no se marca), crear sesiones de curso grupal, citas walk-in, bloques de tiempo, reprogramar (re-sincroniza Google Calendar), CRM (incluye saldo), cuentas por cobrar con desglose por ítem y filtro de estado, compras, cuentas por pagar, inventario, estados financieros (Recaudación + Producción), servicios, identidad, horario, tasas, legal y navegación. Los accesos a cada módulo se controlan por permisos asignados en `/dashboard/admin-users`.
- **Superadmin (`ADMIN_EMAIL`):** gestión de admins y sus permisos en `/dashboard/admin-users`, más la sección "Etiquetas de analítica" al pie de esa misma pantalla, donde se pega el snippet de Google Analytics / Google Tag Manager (o cualquier otro tag). Se inyecta solo en las páginas públicas (inicio, reservas, reseñas y portal del cliente), nunca en el dashboard, y no se expone a los sub-admins porque es JavaScript arbitrario que correría en el navegador de cada visitante. Hay un botón "Generar" que arma el snippet oficial de gtag.js a partir del Measurement ID, y un interruptor para apagar las etiquetas sin borrarlas.

## 📚 Base de Conocimiento

El proyecto incluye una base de conocimiento generada con [Graphify](https://github.com/graphify-labs/graphify) que agrupa código, documentos y dependencias externas en un grafo con comunidades etiquetadas:

- `graphify-out/graph.html` — Grafo interactivo (abrir en navegador, sin servidor)
- `graphify-out/graph.json` — Datos crudos del grafo (nodos y aristas)
- `graphify-out/GRAPH_REPORT.md` — Reporte de comunidades, hubs y conexiones

**Requisito:** Python con `graphifyy[sql]` instalado (`pip install "graphifyy[sql]"`). El intérprete usado en la última corrida se persiste en `graphify-out/.graphify_python` y es el que debe usar para reconstruir.

**Reconstruir/actualizar** (Windows):

```powershell
$py = Get-Content graphify-out\.graphify_python
& $py scripts\graphify_rebuild.py        # detect + AST + cache semántico + build + cluster
& $py scripts\graphify_rebuild.py --finish  # reetiqueta, graph.html, manifest, cost.json
```

Si el primer comando imprime `FALTAN EXTRACCIÓN SEMANTICA`, hay que despachar subagentes con `extraction-spec.md` del paquete instalado (escriben `graphify-out/.graphify_chunk_NN.json`) y volver a correr. **No usar `graphify update .`**: ese subcomando solo re-extrae código y regenera los documentos a nivel de encabezado, degradando la capa semántica (medido: 2255 → 2109 nodos, 216 nodos de doc perdidos).

Archivos internos del pipeline:
- `.graphifyignore` — exclusiones que no entran al grafo (`.agents/` — código del propio graphify —, scratch de OCR, SQLite locales, logs)
- `scripts/graphify_external_deps.py` — crea nodos para dependencias externas y repara imports ambiguos
- `scripts/graphify_rebuild.py` — pipeline determinista documentado arriba
- `graphify-out/manifest.json` — hashes/mtimes por archivo para detección de cambios
- `graphify-out/cost.json` — acumulado de tokens por corrida

`graphify-out/` está en `.gitignore`: las salidas son locales, no se versionan.

## Mantenimiento

Cada cambio relevante (funcionalidad nueva/quitada o bug corregido) obliga a actualizar `AGENTS.md` (si aplica), `CHANGELOG.md` y `README.md` en el mismo commit.
## Respaldos

Sistema de respaldos/restauración de DB + imágenes (spec: `docs/superpowers/specs/2026-10-08-backups-restore-design.md`). Operado desde `/dashboard/admin-users` → sección "Respaldar/restaurar" (permiso `backups`).

- **Manual:** botón "Crear respaldo ahora" (`POST /api/backup/run`). Crea `C:\Users\Cmarffisis\CODE\backups\StudioDreamNails\{YYYY-MM-DD_HH-MM-SS}\` con `db/` (instantánea online de SQLite, segura con WAL), `public/uploads/`, `private/uploads/`, `manifest.json` + `latest.json`. Si hay remoto rclone + carpeta de Drive configurados, sube por `rclone copy` solo `db/` (scope `db`) o la carpeta completa (scope `dbImages`).
- **Automático:** configurar frecuencia (diaria/semanal/mensual, hora, día) y pulsar "Aplicar programación (Windows)" (`POST /api/backup/sync-schedule`): crea/actualiza o elimina la tarea `schtasks` `StudioDreamNails-Backup`, que ejecuta `scripts/backup/backup-windows.ps1` → `backup-runner.ts` (lee `backup_settings` y registra la corrida en `backup_runs`).
- **Restauración:** botón "Restaurar" en el historial + escribir `RESTAURAR` (`POST /api/backup/restore`). La DB se restaura con la API de backup online de SQLite hacia el `dev.db` vivo (no se pisa el archivo con `copy`); los uploads se reemplazan por completo. **Destructivo:** todo lo posterior al respaldo se pierde.
- **Probar Drive:** `POST /api/backup/test-drive` (`rclone lsd`). rclone no viene instalado: `winget install Rclone.Rclone` y `rclone config` (remoto de Google Drive).
- CLI a mano: `npx tsx scripts/backup/backup-runner.ts --root . --type manual` · `npx tsx scripts/backup/restore-runner.ts --root . --folder <ts> --confirm RESTAURAR`.
- La base de respaldos se puede mover con `BACKUP_BASE_DIR` (default arriba).

