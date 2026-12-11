# Graph Report - nails  (2026-11-02)

## Corpus Check
- 429 files · ~407,652 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2694 nodes · 5397 edges · 219 communities (168 shown, 51 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 226 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Endpoints API del dashboard
- Páginas admin y adaptador Drizzle
- Permisos, navegación y cuentas por cobrar
- API de compras, inventario y financieros
- Rutas de perfil y reserva
- Migraciones base del esquema
- Uso de inventario por cita y agotado
- Fotos de citas, galería y servicios
- Diálogos de agenda y tasas
- Pruebas de authz y del visor
- Módulo de log de actividad
- Wizard de reserva
- Esquema Drizzle de tablas
- Módulo legal y política de privacidad
- Portal del cliente
- Muro de inspiración y producción
- Ajustes de costo de inventario
- Tasas BCV, cron y utils
- Handlers de rutas API y auditoría
- Configuración de TypeScript
- Archivo de producción de fotos
- Ajustes legales singleton
- Cursos grupales y CXC por alumno
- Dependencias de desarrollo
- RISC y utilidades de sistema
- Handlers de rutas API y auditoría
- Pagos y estado financiero del cliente
- Visor de fotos y muro prellenado
- CRM de clientes y servicios
- Tablas de pagos y facturas
- Script de rebuild de graphify
- UI de cuentas por cobrar
- Rutas admin y registro de uso
- Seed de datos financieros
- Stack, autenticación y lista de espera
- Cuentas por pagar y P&L
- Agenda del día y semana
- Seguridad de dependencias y BCV
- Validación de subidas por magic bytes
- Dependencias de producción
- Eliminación de clientes y servicios
- Sesiones de curso
- Scripts npm
- Header y layouts públicos
- Pruebas jsdom del visor
- Servicio realizado y citas pendientes
- Permisos por administrador
- MVP de reserva y muro
- UI de cuentas por pagar
- Capturas de pago y códigos
- Categorías de esmalte y agotado
- Cancelación hard-delete y reseñas
- Estado financiero de compras
- Edición de costo y saldo del CRM
- Página de política de privacidad
- Landing pública y reseñas
- Pasaporte de uñas del CRM
- UI de compras
- Utilidades del archivo de producción
- Disponibilidad y slots
- Tablas de Auth.js y RISC
- Layout admin y filtrado de permisos
- Handlers de rutas API y auditoría
- Seed de datos demo
- Endpoints de inventario y recetas
- UI de inventario
- UI de inventario
- Sincronización con Google Calendar
- Condiciones de servicio
- Búsqueda sin acentos y archivo
- Compras sin cita y cursos
- Roles y promoción de admins
- Movimientos de stock y recetas
- Layout raíz y sesión
- Configuración de NextAuth
- Enlace de cuenta Google
- Endpoints de tasa BCV
- Fotos de cita y pasaporte
- Disponibilidad, slots y zona horaria
- Cancelación y archivo
- Sidebar, OAuth y WhatsApp
- Escritura best-effort en Calendar
- CRM y tarjetas de servicio
- Editor de permisos de admins
- Formulario de login
- Plan MVP de 6 fases
- Seguridad de subidas
- CXC desde el agendado
- Permisos granulares por módulo
- Pruebas de auditoría y conexión
- Agenda del día y semana
- Diseño MVP de 5 tablas
- Overrides de dependencias
- Página de actividad y guardas
- UI de inventario
- UI de servicios
- MVP de panel y permisos
- Estrategia de verificación
- Slots, blockouts y horario
- API de cuentas por cobrar
- UI de actividad y condiciones
- Editor de navegación pública
- Helpers de Calendar por cita
- Esquema del P&L
- Editor de horario
- Reprogramar citas
- Formulario legal del admin
- UI de actividad y condiciones
- API de ajustes legales
- API de condiciones de servicio
- API de ajustes de marca
- Diálogos de blockout
- Feature de audit log
- Fotos de cita 1:N
- Guardas de Patch de cita
- API de administradores
- Kardex y costo promedio
- Configuración de ESLint
- Editor de permisos de admins
- UI de inventario
- Seed base de datos
- Scraper de la tasa BCV
- Scripts de seed y comandos
- Reparacion de dependencias externas
- Utilidades de formato
- Navegación pública editable
- Tabla legal_settings
- Migración brand_settings
- Migración nav_items
- Migración risc_events
- Configuración de Drizzle Kit
- Dependencia tsx
- Tipos de React DOM
- Configuración de PostCSS
- Skill graphify
- Reglas de PowerShell en Windows
- Formulario de registro completo
- Nodo LoginForm
- Servicios ordenados por precio
- Spec de muro y CRM
- Spec de walk-ins y horario
- Spec de borrado duro
- Migración 0002
- Migración 0004
- Migración 0011
- Migración legal_content
- Feature de compras
- Community 150
- Community 151
- Community 152
- Community 153
- Community 154
- Community 155
- Community 156
- Community 157
- Community 158
- Community 159
- Community 160
- Community 161
- Community 162
- Community 163
- Community 164
- Community 165
- Community 167
- Community 171
- Community 172
- Community 173
- Community 174
- Community 175
- Community 176
- Community 177
- Community 178
- Community 179
- Community 180
- Community 181
- Community 182
- Community 183
- Community 184
- Community 185
- Community 186
- Community 187
- Community 188
- Community 189
- Community 190
- Community 203
- Community 204
- Community 205
- Community 206
- Community 207
- Community 208
- Community 209
- Community 210
- Community 218

## God Nodes (most connected - your core abstractions)
1. `hasPermission()` - 175 edges
2. `logActivity()` - 124 edges
3. `db` - 103 edges
4. `drizzle/orm` - 98 edges
5. `next/server` - 83 edges
6. `react` - 52 edges
7. `Plan: citas admin walk-ins, horario de trabajo, cuentas por cobrar y pagos` - 44 edges
8. `recomputeFinancialStatus()` - 32 edges
9. `vitest` - 30 edges
10. `PhotoLightbox()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `PATCH /api/services/[id] (isGroup)` --shares_data_with--> `DELETE /api/services/[id]`  [INFERRED]
  docs/superpowers/plans/2026-08-27-course-group-cxc-cash-pln.md → docs/superpowers/plans/2026-08-09-dashboard-cancel-delete.md
- `bcv.ts fetchBcvRate (HTML scrape of bcv.org.ve)` --semantically_similar_to--> `Best-Effort Calendar Writes (booking never blocked by Google)`  [INFERRED] [semantically similar]
  docs/superpowers/specs/2026-08-08-admin-appointments-receivables-design.md → docs/superpowers/specs/2026-08-02-admin-roles-calendar-bugs-design.md
- `DELETE /api/services/[id] (In-Use Guard)` --semantically_similar_to--> `DELETE /api/appointments/[id] (Archive + Hard Delete)`  [INFERRED] [semantically similar]
  docs/superpowers/specs/2026-08-09-dashboard-cancel-delete-design.md → docs/superpowers/specs/2026-08-09-cancel-hard-delete-design.md
- `Bug: PurchasesContent.openEdit no llamaba setShowForm y el dialogo de edicion nunca abria` --references--> `PurchasesContent.tsx (pestañas Facturas, Proveedores, Categorias)`  [INFERRED]
  docs/superpowers/specs/2026-08-27-usage-and-purchases-improvements-design.md → docs/superpowers/specs/2026-08-09-purchases-inventory-financials-design.md
- `InventoryContent.tsx con categoria, subcategoria, max usos, badge Agotado y Marcar agotado` --conceptually_related_to--> `InventoryContent.tsx (Existencias, Movimientos, Uso por servicio)`  [INFERRED]
  docs/superpowers/specs/2026-08-27-usage-and-purchases-improvements-design.md → docs/superpowers/specs/2026-08-09-purchases-inventory-financials-design.md

## Import Cycles
- 1-file cycle: `apply_migration.js -> apply_migration.js`
- 1-file cycle: `drizzle.config.ts -> drizzle.config.ts`
- 1-file cycle: `eslint.config.mjs -> eslint.config.mjs`
- 1-file cycle: `next.config.ts -> next.config.ts`
- 1-file cycle: `scripts/apply-risc-migration.ts -> scripts/apply-risc-migration.ts`
- 1-file cycle: `scripts/backup/lib/db-backup.ts -> scripts/backup/lib/db-backup.ts`
- 1-file cycle: `scripts/backup/lib/rclone.ts -> scripts/backup/lib/rclone.ts`
- 1-file cycle: `scripts/register-risc.ts -> scripts/register-risc.ts`
- 1-file cycle: `src/app/(admin)/dashboard/DashboardContent.tsx -> src/app/(admin)/dashboard/DashboardContent.tsx`
- 1-file cycle: `src/app/(admin)/dashboard/accounts-payable/page.tsx -> src/app/(admin)/dashboard/accounts-payable/page.tsx`
- 1-file cycle: `src/lib/auth.ts -> src/lib/auth.ts`
- 1-file cycle: `src/app/(admin)/dashboard/brand/BrandContent.tsx -> src/app/(admin)/dashboard/brand/BrandContent.tsx`
- 1-file cycle: `src/app/(admin)/dashboard/settings/navigation/NavEditorContent.tsx -> src/app/(admin)/dashboard/settings/navigation/NavEditorContent.tsx`
- 1-file cycle: `src/db/index.ts -> src/db/index.ts`
- 1-file cycle: `src/app/(client)/complete-registration/page.tsx -> src/app/(client)/complete-registration/page.tsx`
- 1-file cycle: `src/app/(public)/login/LoginForm.tsx -> src/app/(public)/login/LoginForm.tsx`
- 1-file cycle: `src/app/api/activity-logs/actors/route.ts -> src/app/api/activity-logs/actors/route.ts`
- 1-file cycle: `src/app/api/appointments/[id]/final-photos/route.ts -> src/app/api/appointments/[id]/final-photos/route.ts`
- 1-file cycle: `src/app/api/auth/register/route.ts -> src/app/api/auth/register/route.ts`
- 1-file cycle: `src/lib/bcv.ts -> src/lib/bcv.ts`

## Hyperedges (group relationships)
- **Google Calendar Push Sync Pipeline** — docs_superpowers_plans_2026_08_02_admin_calendar_bugs_google_calendar_lib, docs_superpowers_plans_2026_08_02_admin_calendar_bugs_get_valid_access_token, docs_superpowers_plans_2026_08_02_admin_calendar_bugs_create_event_on_primary_calendar, docs_superpowers_plans_2026_08_02_admin_calendar_bugs_update_event_on_primary_calendar, docs_superpowers_plans_2026_08_02_admin_calendar_bugs_delete_event_on_primary_calendar, docs_superpowers_plans_2026_08_02_admin_calendar_bugs_appointment_calendar_helpers, docs_superpowers_plans_2026_08_02_admin_calendar_bugs_calendar_sync_wiring, docs_superpowers_plans_2026_08_02_admin_calendar_bugs_google_event_id_columns [EXTRACTED 1.00]
- **Admin Access Control Model** — docs_superpowers_plans_2026_08_02_admin_calendar_bugs_multi_admin_system, docs_superpowers_plans_2026_08_02_admin_calendar_bugs_authz_helpers, docs_superpowers_plans_2026_08_02_admin_calendar_bugs_dashboard_authorization_by_role, docs_superpowers_plans_2026_08_02_admin_calendar_bugs_admins_api, docs_superpowers_plans_2026_08_09_cancel_hard_delete_delete_appointments_endpoint [INFERRED 0.85]
- **Flujo de publicación de fotos finales al muro** — docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_completeappointmentdialog, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_api_appointments_patch, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_schema_appointmentphotos, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_api_gallery_get, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_gallerygrid, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_inspiration_wall [EXTRACTED 1.00]
- **Ciclo de vida de las fotos de servicio (subida → service_photos → carrusel del home)** — docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_servicescontent, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_api_upload, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_api_services_photos_post, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_schema_servicephotos, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_servicecard, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_public_page [EXTRACTED 1.00]
- **Datos de contacto del cliente: alta admin, edición en CRM y autoregistro** — docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_api_clients_getpost, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_api_clients_patch, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_clientcrmpanel, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_clientscontent, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_api_profile_patch, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_completeregistrationform, docs_superpowers_plans_2026_08_07_gallery_crm_service_photos_complete_registration_flow [EXTRACTED 1.00]
- **Flujo de creacion de cita para walk-in desde la agenda** — docs_superpowers_plans_2026_08_08_admin_appointments_receivables_new_appointment_dialog, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_api_clients_route, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_api_slots_route, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_api_appointments_route, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_validate_slot, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_walk_in_appointments, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_dashboard_content [EXTRACTED 1.00]
- **Horario configurable: tabla -> lib -> generateSlots -> slots y editor de config** — docs_superpowers_plans_2026_08_08_admin_appointments_receivables_working_hours_table, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_working_hours_lib, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_get_working_hours_for_date, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_slots_lib, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_generate_slots, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_api_slots_route, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_api_working_hours_route, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_settings_content [INFERRED 0.95]
- **CXC: saldo en vivo sobre snapshots, pagos USD/Bs y tasa BCV** — docs_superpowers_plans_2026_08_08_admin_appointments_receivables_accounts_receivable_feature, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_payments_table, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_service_purchases_table, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_live_balance_calculation, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_api_payments_route, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_api_balances_route, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_balances_content, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_register_payment_dialog, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_exchange_rates_table, docs_superpowers_plans_2026_08_08_admin_appointments_receivables_get_today_rate [INFERRED 0.85]
- **Hard Delete Cancellation Flow (admin + client)** — docs_superpowers_plans_2026_08_09_cancel_hard_delete_hard_delete_cancellation, docs_superpowers_plans_2026_08_09_cancel_hard_delete_cancelled_appointments_table, docs_superpowers_plans_2026_08_09_cancel_hard_delete_delete_appointments_endpoint, docs_superpowers_plans_2026_08_09_cancel_hard_delete_patch_cancelled_guard, docs_superpowers_plans_2026_08_09_cancel_hard_delete_cancelled_appointments_api, docs_superpowers_plans_2026_08_09_cancel_hard_delete_dashboard_cancelled_tab, docs_superpowers_plans_2026_08_09_cancel_hard_delete_profile_cancel_delete, docs_superpowers_plans_2026_08_09_cancel_hard_delete_soft_delete_removal [EXTRACTED 1.00]
- **Operaciones destructivas del admin protegidas por validacion de referencias y ConfirmDialog** — docs_superpowers_plans_2026_08_09_dashboard_cancel_delete_confirmdialog, docs_superpowers_plans_2026_08_09_dashboard_cancel_delete_api_clients_id_delete, docs_superpowers_plans_2026_08_09_dashboard_cancel_delete_api_services_id_delete, docs_superpowers_plans_2026_08_09_dashboard_cancel_delete_cancel_guard_completed, docs_superpowers_plans_2026_08_09_dashboard_cancel_delete_reference_validation [EXTRACTED 1.00]
- **Flujo factura de inventario -> stock (crear, editar, borrar)** — docs_superpowers_plans_2026_08_09_purchases_inventory_financials_api_bills, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_api_bills_id, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_createinventoryin, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_reversebillmovements, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_bill_items, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_inventory_items, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_inventory_movements [EXTRACTED 1.00]
- **Ciclo de cuentas por pagar: factura, pago y estado recalculado** — docs_superpowers_plans_2026_08_09_purchases_inventory_financials_bills, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_supplier_payments, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_recomputebillstatus, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_api_supplier_payments, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_supplierpaymentdialog, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_accountspayablecontent, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_bank_accounts [EXTRACTED 1.00]
- **Patron de reporte mensual: rango de mes unico compartido por P&L y listado de facturas** — docs_superpowers_plans_2026_08_09_purchases_inventory_financials_monthrange, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_getpnl, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_pnlresult, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_api_financials_pnl, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_financialscontent, docs_superpowers_plans_2026_08_09_purchases_inventory_financials_expense_categories [EXTRACTED 1.00]
- **Flujo de capturas de pago: reportar (cliente) -> aprobar/rechazar (admin) -> baja del saldo** — docs_superpowers_plans_2026_08_11_improvements_reportpaymentdialog, docs_superpowers_plans_2026_08_11_improvements_payment_receipts_route, docs_superpowers_plans_2026_08_11_improvements_payment_receipts_id_route, docs_superpowers_plans_2026_08_11_improvements_receipt_approval_flow, docs_superpowers_plans_2026_08_11_improvements_balancescontent, docs_superpowers_plans_2026_08_11_improvements_payments_table, docs_superpowers_plans_2026_08_11_improvements_client_balance_usd [INFERRED 0.95]
- **Sistema de permisos por admin (columna JSON -> authz -> guardas de pagina y API -> editor)** — docs_superpowers_plans_2026_08_11_improvements_users_permissions_column, docs_superpowers_plans_2026_08_11_improvements_authz_getpermissions, docs_superpowers_plans_2026_08_11_improvements_authz_haspermission, docs_superpowers_plans_2026_08_11_improvements_authz_canadjustinventory, docs_superpowers_plans_2026_08_11_improvements_permission_keys, docs_superpowers_plans_2026_08_11_improvements_my_permissions_route, docs_superpowers_plans_2026_08_11_improvements_admin_layout_nav_filtering, docs_superpowers_plans_2026_08_11_improvements_adminuserscontent, docs_superpowers_plans_2026_08_11_improvements_admins_route_patch [INFERRED 0.95]
- **Inventario con codigo de producto como PK: migracion de datos, API y grid** — docs_superpowers_plans_2026_08_11_improvements_product_code_as_primary_key, docs_superpowers_plans_2026_08_11_improvements_uuid_to_product_code_migration, docs_superpowers_plans_2026_08_11_improvements_migration_0009, docs_superpowers_plans_2026_08_11_improvements_inventory_items_route, docs_superpowers_plans_2026_08_11_improvements_inventory_items_barcode_photo_url, docs_superpowers_plans_2026_08_11_improvements_inventorycontent, docs_superpowers_plans_2026_08_11_improvements_seed_finance_demo [INFERRED 0.85]
- **Sesion de curso = 1 appointment + N course_enrollments + N service_purchases (CXC por alumno)** — docs_superpowers_plans_2026_08_27_course_group_cxc_cash_pln_course_sessions_route, docs_superpowers_plans_2026_08_27_course_group_cxc_cash_pln_course_enrollments, docs_superpowers_plans_2026_08_27_course_group_cxc_cash_pln_service_purchases_financial_status, docs_superpowers_plans_2026_08_27_course_group_cxc_cash_pln_services_is_group, docs_superpowers_plans_2026_08_27_course_group_cxc_cash_pln_event_transaction_decoupling, docs_superpowers_plans_2026_08_27_course_group_cxc_cash_pln_leader_fk_anchor [EXTRACTED 1.00]
- **Estado financiero recalculado automaticamente en cada punto que toca el dinero** — docs_superpowers_plans_2026_08_27_course_group_cxc_cash_pln_recompute_financial_status, docs_superpowers_plans_2026_08_27_course_group_cxc_cash_pln_payments_route, docs_superpowers_plans_2026_08_27_course_group_cxc_cash_pln_payments_id_route, docs_superpowers_plans_2026_08_27_course_group_cxc_cash_pln_payment_receipts_id_route, docs_superpowers_plans_2026_08_27_course_group_cxc_cash_pln_course_sessions_enrollments_route, docs_superpowers_plans_2026_08_27_course_group_cxc_cash_pln_appointments_id_route, docs_superpowers_plans_2026_08_27_course_group_cxc_cash_pln_apply_paid_to_client [EXTRACTED 1.00]
- **Usage-per-appointment flow (pick polishes -> complete -> stock/kardex)** — docs_superpowers_plans_2026_08_27_usage_and_purchases_improvements_completeappointmentdialog, docs_superpowers_plans_2026_08_27_usage_and_purchases_improvements_usage_payload, docs_superpowers_plans_2026_08_27_usage_and_purchases_improvements_api_appointments_id_patch, docs_superpowers_plans_2026_08_27_usage_and_purchases_improvements_recordusage, docs_superpowers_plans_2026_08_27_usage_and_purchases_improvements_appointmentusage, docs_superpowers_plans_2026_08_27_usage_and_purchases_improvements_inventoryitems_exhaustion_fields [EXTRACTED 1.00]
- **avg_cost correction audited in the kardex (EditCostDialog -> PATCH -> applyCostAdjustment)** — docs_superpowers_plans_2026_08_28_three_features_editcostdialog, docs_superpowers_plans_2026_08_28_three_features_api_inventory_items_id_patch, docs_superpowers_plans_2026_08_28_three_features_canadjustinventory, docs_superpowers_plans_2026_08_28_three_features_applycostadjustment, docs_superpowers_plans_2026_08_28_three_features_cost_adjust_kind, docs_superpowers_plans_2026_08_28_three_features_inventorycontent [EXTRACTED 1.00]
- **Servicios ya realizados sin cita: dialog -> POST /api/purchases -> orphan snapshot -> CRM balance** — docs_superpowers_plans_2026_08_28_three_features_addservicedialog, docs_superpowers_plans_2026_08_28_three_features_api_purchases_post, docs_superpowers_plans_2026_08_28_three_features_service_purchases_optional_appointment, docs_superpowers_plans_2026_08_28_three_features_recomputefinancialstatus, docs_superpowers_plans_2026_08_28_three_features_applypaidtoclient, docs_superpowers_plans_2026_08_28_three_features_crm_balance_leftjoin_fix [EXTRACTED 1.00]
- **Privacy policy module end-to-end stack** — docs_superpowers_plans_2026_09_02_privacy_policy_legalsettings, docs_superpowers_plans_2026_09_02_privacy_policy_privacypolicyvalues, docs_superpowers_plans_2026_09_02_privacy_policy_privacypolicydefaults, docs_superpowers_plans_2026_09_02_privacy_policy_renderprivacypolicy, docs_superpowers_plans_2026_09_02_privacy_policy_publiclegalapiroute, docs_superpowers_plans_2026_09_02_privacy_policy_adminlegalapiroute, docs_superpowers_plans_2026_09_02_privacy_policy_politicaspage, docs_superpowers_plans_2026_09_02_privacy_policy_legalcontent, docs_superpowers_plans_2026_09_02_privacy_policy_legalpage [EXTRACTED 1.00]
- **Public read path for /politicas** — docs_superpowers_plans_2026_09_02_privacy_policy_politicaspage, docs_superpowers_plans_2026_09_02_privacy_policy_dbindex, docs_superpowers_plans_2026_09_02_privacy_policy_legalsettings, docs_superpowers_plans_2026_09_02_privacy_policy_privacypolicykey, docs_superpowers_plans_2026_09_02_privacy_policy_privacypolicydefaults, docs_superpowers_plans_2026_09_02_privacy_policy_renderprivacypolicy [EXTRACTED 1.00]
- **Admin write path for /dashboard/legal** — docs_superpowers_plans_2026_09_02_privacy_policy_adminlayout, docs_superpowers_plans_2026_09_02_privacy_policy_legalpage, docs_superpowers_plans_2026_09_02_privacy_policy_legalcontent, docs_superpowers_plans_2026_09_02_privacy_policy_adminlegalapiroute, docs_superpowers_plans_2026_09_02_privacy_policy_putvalidation, docs_superpowers_plans_2026_09_02_privacy_policy_haspermission, docs_superpowers_plans_2026_09_02_privacy_policy_legalsettings [EXTRACTED 1.00]
- **Audit write path (mutating endpoint → logActivity → activity_logs)** — docs_superpowers_plans_2026_09_23_activity_log_endpoint_instrumentation, docs_superpowers_plans_2026_09_23_activity_log_logactivity, docs_superpowers_plans_2026_09_23_activity_log_audit_module, docs_superpowers_plans_2026_09_23_activity_log_schema_activitylogs, docs_superpowers_plans_2026_09_23_activity_log_activity_logs_table [EXTRACTED 1.00]
- **Audit read path (permission-gated APIs + query helpers)** — docs_superpowers_plans_2026_09_23_activity_log_api_activity_logs_get, docs_superpowers_plans_2026_09_23_activity_log_api_activity_logs_actors_get, docs_superpowers_plans_2026_09_23_activity_log_listactivitylogs, docs_superpowers_plans_2026_09_23_activity_log_listactivityactors, docs_superpowers_plans_2026_09_23_activity_log_haspermission, docs_superpowers_plans_2026_09_23_activity_log_activitylog_permission [EXTRACTED 1.00]
- **Activity dashboard UI (page + content + nav + draft/applied filters + offset pagination)** — docs_superpowers_plans_2026_09_23_activity_log_activity_page, docs_superpowers_plans_2026_09_23_activity_log_activitylogcontent, docs_superpowers_plans_2026_09_23_activity_log_admin_layout_nav, docs_superpowers_plans_2026_09_23_activity_log_draft_applied_filters, docs_superpowers_plans_2026_09_23_activity_log_offset_pagination [EXTRACTED 1.00]
- **Photo lifecycle: reference upload -> final upload -> inspiration wall** — docs_superpowers_specs_2026_08_02_admin_roles_calendar_bugs_design_appointment_photos, docs_superpowers_specs_2026_08_07_gallery_crm_service_photos_design_photos_kind, docs_superpowers_specs_2026_08_07_gallery_crm_service_photos_design_complete_dialog, docs_superpowers_specs_2026_08_07_gallery_crm_service_photos_design_gallery_api, docs_superpowers_specs_2026_08_07_gallery_crm_service_photos_design_booking_models, docs_superpowers_specs_2026_08_07_gallery_crm_service_photos_design_gallery_grid_agendar [EXTRACTED 1.00]
- **Receivables flow: BCV rate cache -> payment -> live balance** — docs_superpowers_specs_2026_08_08_admin_appointments_receivables_design_bcv_lib, docs_superpowers_specs_2026_08_08_admin_appointments_receivables_design_exchange_rates, docs_superpowers_specs_2026_08_08_admin_appointments_receivables_design_payments, docs_superpowers_specs_2026_08_08_admin_appointments_receivables_design_live_balance, docs_superpowers_specs_2026_08_08_admin_appointments_receivables_design_balances_api, docs_superpowers_specs_2026_08_08_admin_appointments_receivables_design_register_payment_dialog [EXTRACTED 1.00]
- **Single source of truth for appointment availability (slots, server validation, working hours, blockouts)** — docs_superpowers_specs_2026_07_27_nails_mvp_design_slots_pure_function, docs_superpowers_specs_2026_08_08_admin_appointments_receivables_design_slots_lib, docs_superpowers_specs_2026_08_08_admin_appointments_receivables_design_availability_lib, docs_superpowers_specs_2026_08_08_admin_appointments_receivables_design_working_hours, docs_superpowers_specs_2026_08_08_admin_appointments_receivables_design_blockouts_api, docs_superpowers_specs_2026_08_08_admin_appointments_receivables_design_walkin_appointment [INFERRED 0.90]
- **Modulo financiero: cuentas por pagar, inventario con kardex y P&L mensual en base devengo** — docs_superpowers_specs_2026_08_09_purchases_inventory_financials_design_cuentas_por_pagar_unica_tabla_bills, docs_superpowers_specs_2026_08_09_purchases_inventory_financials_design_bills, docs_superpowers_specs_2026_08_09_purchases_inventory_financials_design_inventory_items, docs_superpowers_specs_2026_08_09_purchases_inventory_financials_design_inventory_movements, docs_superpowers_specs_2026_08_09_purchases_inventory_financials_design_service_products, docs_superpowers_specs_2026_08_09_purchases_inventory_financials_design_get_pnl [EXTRACTED 1.00]
- **Trazabilidad de inventario: entradas por factura, salidas por uso en cita y ajustes de costo en el kardex** — docs_superpowers_specs_2026_08_09_purchases_inventory_financials_design_inventory_movements, docs_superpowers_specs_2026_08_09_purchases_inventory_financials_design_create_inventory_in, docs_superpowers_specs_2026_08_27_usage_and_purchases_improvements_design_appointment_usage, docs_superpowers_specs_2026_08_27_usage_and_purchases_improvements_design_record_usage, docs_superpowers_specs_2026_08_28_three_features_design_apply_cost_adjustment, docs_superpowers_specs_2026_08_28_three_features_design_inventory_movements_cost_adjust [INFERRED 0.75]
- **CXC que nace al agendar y se salda con pagos en cualquier momento, incluidos los no completados** — docs_superpowers_specs_2026_08_27_course_group_services_and_cxc_design_cxc_nace_al_agendar, docs_superpowers_specs_2026_08_27_course_group_services_and_cxc_design_service_purchases_financial_status, docs_superpowers_specs_2026_08_27_course_group_services_and_cxc_design_recompute_financial_status, docs_superpowers_specs_2026_08_27_course_group_services_and_cxc_design_post_api_payments, docs_superpowers_specs_2026_08_11_improvements_design_payment_receipts, docs_superpowers_specs_2026_08_28_three_features_design_servicio_ya_realizado_sin_cita [INFERRED 0.85]
- **Legal Settings Module: Table → Endpoints → Public Page → Admin Form** — docs_superpowers_specs_2026_09_02_privacy_policy_design_legalsettings, docs_superpowers_specs_2026_09_02_privacy_policy_design_public_privacy_api, docs_superpowers_specs_2026_09_02_privacy_policy_design_admin_privacy_api, docs_superpowers_specs_2026_09_02_privacy_policy_design_politicas_page, docs_superpowers_specs_2026_09_02_privacy_policy_design_legal_content_form, docs_superpowers_specs_2026_09_02_privacy_policy_design_render_privacy_policy [EXTRACTED 1.00]
- **Audit Instrumentation Pipeline: logActivity() → activity_logs → Query API → Activity Dashboard** — docs_superpowers_specs_2026_09_23_activity_log_design_mutation_coverage, docs_superpowers_specs_2026_09_23_activity_log_design_log_activity_helper, docs_superpowers_specs_2026_09_23_activity_log_design_activity_logs_table, docs_superpowers_specs_2026_09_23_activity_log_design_activity_logs_api, docs_superpowers_specs_2026_09_23_activity_log_design_activity_logs_actors_api, docs_superpowers_specs_2026_09_23_activity_log_design_activity_log_content, docs_superpowers_specs_2026_09_23_activity_log_design_activity_dashboard_page [EXTRACTED 1.00]
- **Permission-Gated Admin Module Pattern (page + API + nav item behind one key)** — docs_superpowers_specs_2026_09_23_activity_log_design_activitylog_permission, docs_superpowers_specs_2026_09_02_privacy_policy_design_settings_permission, docs_superpowers_specs_2026_09_23_activity_log_design_activity_dashboard_page, docs_superpowers_specs_2026_09_23_activity_log_design_activity_logs_api, docs_superpowers_specs_2026_09_02_privacy_policy_design_admin_privacy_api [INFERRED 0.75]
- **Payment Flow Related Features** — changelog_payment_allocations, changelog_payment_split_repartition, changelog_service_purchase_link, changelog_edit_payment [INFERRED 0.85]
- **Configuración independiente por módulo (brand, settings, exchange-rates, legal, navigation)** — readme_nails_app, readme_crm_clientes, readme_cuentas_cobrar, readme_inventario, readme_seo_robots_sitemap, readme_media_privada, readme_tracking_tags [INFERRED 0.75]
- **Experiencia pública del cliente (reserva, muro, reseña, portal, registro duplicado)** — readme_nails_app, readme_muro_inspiracion, readme_fusion_clientes, readme_pasaporte_unas, readme_seo_robots_sitemap, readme_media_privada [INFERRED 0.85]
- **Stack técnico base (Next.js 14+, TypeScript, Tailwind CSS, SQLite, Drizzle, NextAuth, Google Calendar, WhatsApp, Cloudflare Tunnel)** — readme_nextjs_14, readme_typescript, readme_tailwind_css, readme_sqlite, readme_drizzle_orm, readme_nextauth_v5, readme_google_calendar_api, readme_whatsapp_deep_links, readme_cloudflare_tunnel [EXTRACTED 0.95]
- **Sistema integral del salón de uñas: datos, pagos, inventario, fotos y analítica** — agents_nails_app, agents_modelo_datos, agents_pagos, agents_inventario, agents_media_privada, agents_analytics_tags [INFERRED 0.85]
- **Flujo de combinación: servicio + complementarios + resolución + validación** — docs_superpowers_plans_2026_09_28_booking_combinations_and_fanout_primary_service, docs_superpowers_plans_2026_09_28_booking_combinations_and_fanout_complementary_service, docs_superpowers_plans_2026_09_28_booking_combinations_and_fanout_resolve_booking_services, docs_superpowers_plans_2026_09_28_booking_combinations_and_fanout_max_contiguous_mins, docs_superpowers_plans_2026_09_28_booking_combinations_and_fanout_combo_resolution [EXTRACTED 0.95]
- **Flujo de retiro de servicio (endpoint + recálculo + auditoría + calendario)** — docs_superpowers_plans_2026_09_29_service_removal_and_booking_fixes_service_removal_endpoint, docs_superpowers_plans_2026_09_29_service_removal_and_booking_fixes_remaining_combination, docs_superpowers_plans_2026_09_29_service_removal_and_booking_fixes_service_removal_feature [EXTRACTED 0.95]
- **Pipeline completo de respaldo y restauración: librerías, scripts, APIs, UI, rclone, seguridad y auditoría** — docs_superpowers_plans_2026_10_08_backups_restore_permission_backups, docs_superpowers_plans_2026_10_08_backups_restore_backup_settings, docs_superpowers_plans_2026_10_08_backups_restore_backup_runs, docs_superpowers_plans_2026_10_08_backups_restore_backup_paths_lib, docs_superpowers_plans_2026_10_08_backups_restore_backup_manifest_lib, docs_superpowers_plans_2026_10_08_backups_restore_backup_platform_lib, docs_superpowers_plans_2026_10_08_backups_restore_runner_node, docs_superpowers_plans_2026_10_08_backups_restore_db_backup_lib, docs_superpowers_plans_2026_10_08_backups_restore_files_copy_lib, docs_superpowers_plans_2026_10_08_backups_restore_restore_runner_node, docs_superpowers_plans_2026_10_08_backups_restore_files_restore_lib, docs_superpowers_plans_2026_10_08_backups_restore_ps1_backup_windows, docs_superpowers_plans_2026_10_08_backups_restore_ps1_restore_windows, docs_superpowers_plans_2026_10_08_backups_restore_ps1_sync_schedule, docs_superpowers_plans_2026_10_08_backups_restore_rclone_lib, docs_superpowers_plans_2026_10_08_backups_restore_rclone_util, docs_superpowers_plans_2026_10_08_backups_restore_api_backup_settings_route, docs_superpowers_plans_2026_10_08_backups_restore_api_backup_run_route, docs_superpowers_plans_2026_10_08_backups_restore_api_backup_runs_route, docs_superpowers_plans_2026_10_08_backups_restore_api_backup_restore_route, docs_superpowers_plans_2026_10_08_backups_restore_api_backup_test_drive_route, docs_superpowers_plans_2026_10_08_backups_restore_api_backup_sync_schedule_route, docs_superpowers_plans_2026_10_08_backups_restore_ui_admin_users_content, docs_superpowers_plans_2026_10_08_backups_restore_ui_backup_restore_section, docs_superpowers_plans_2026_10_08_backups_restore_security_manifest, docs_superpowers_plans_2026_10_08_backups_restore_security_path_traversal, docs_superpowers_plans_2026_10_08_backups_restore_security_audit_logs, docs_superpowers_plans_2026_10_08_backups_restore_drive_rclone_scope, docs_superpowers_plans_2026_10_08_backups_restore_local_base_path [EXTRACTED 1.00]
- **Flujo de UI de respaldo/restauración: AdminUsersContent con pestaña, sección, permiso backups y seguridad** — docs_superpowers_plans_2026_10_08_backups_restore_permission_backups, docs_superpowers_plans_2026_10_08_backups_restore_ui_admin_users_content, docs_superpowers_plans_2026_10_08_backups_restore_ui_backup_restore_section, docs_superpowers_plans_2026_10_08_backups_restore_security_manifest, docs_superpowers_plans_2026_10_08_backups_restore_security_path_traversal [EXTRACTED 1.00]
- **Payment Allocation Flow** — docs_superpowers_plans_2026_10_08_payment_allocations_payment_allocations, docs_superpowers_plans_2026_10_08_payment_allocations_service_purchases, docs_superpowers_plans_2026_10_08_payment_allocations_recompute_financial_status [EXTRACTED 1.00]
- **Balances Table Formatting Requirements** — problem_cliente_nombre, problem_fecha_formato, problem_numero_servicio, problem_tasa, problem_ref, problem_estado, field_client_name, field_date_formatted, field_seq_id, field_rate, field_kind [INFERRED 0.90]
- **Balances Implementation Plan (3 Sequential Tasks)** — task_t1_endpoint, task_t2_balances_content, task_t3_filters, file_route_balances, file_balances_content, spec_endpoint_balances [INFERRED 0.92]
- **Balances Implementation Constraints** — constraint_no_migrations, constraint_timezone_caracas, constraint_no_date_fns, constraint_deterministic_seqid [INFERRED 0.88]
- **Combined Chronological Movements Source** — docs_superpowers_plans_2026_10_26_balances_tabla_movimientos_service_purchases, docs_superpowers_plans_2026_10_26_balances_tabla_movimientos_payments, docs_superpowers_plans_2026_10_26_balances_tabla_movimientos_payment_allocations [EXTRACTED 0.95]
- **Flujo de edición y eliminación de pagos admin en Balances** — docs_superpowers_plans_2026_10_31_balances_admin_payments_tab_balancescontent, docs_superpowers_plans_2026_10_31_balances_admin_payments_tab_editpaymentdialog, docs_superpowers_plans_2026_10_31_balances_admin_payments_tab_get_api_payments [INFERRED 0.85]
- **Flujo de filtro y servicios futuros en balances** — month_filter_balances, future_items_balances, service_purchase_start_time_filter, pending_default_filter [EXTRACTED 1.00]
- **Enfoque C híbrido** — docs_superpowers_specs_2026_10_31_register_payment_complementary_design_approach_c, docs_superpowers_specs_2026_10_31_register_payment_complementary_design_registerpaymentdialog, docs_superpowers_specs_2026_10_31_register_payment_complementary_design_service_purchases, docs_superpowers_specs_2026_10_31_register_payment_complementary_design_covered_purchase_ids [EXTRACTED 0.95]
- **Estrategias evaluadas para resolver el fan-out** — docs_superpowers_specs_2026_09_28_appointment_purchase_fanout_design_estrategia_a_group_concat, docs_superpowers_specs_2026_09_28_appointment_purchase_fanout_design_estrategia_b_subquery, docs_superpowers_specs_2026_09_28_appointment_purchase_fanout_design_estrategia_c_segunda_query [INFERRED 0.85]
- **Booking Design Features** — feature_service_role, feature_combination_helper, feature_contiguous_schedule, feature_multiple_purchases, feature_purchase_fanout, feature_cancellation_archive, feature_reschedule, feature_apis, feature_ui [INFERRED 0.92]
- **Diseño de correccion de servicio y reserva - grupo de features** — docs_superpowers_specs_2026_09_29_service_removal_and_booking_fixes_design_feature_1_summarize_purchases, docs_superpowers_specs_2026_09_29_service_removal_and_booking_fixes_design_feature_2_portal_client, docs_superpowers_specs_2026_09_29_service_removal_and_booking_fixes_design_feature_3_delete_service, docs_superpowers_specs_2026_09_29_service_removal_and_booking_fixes_design_feature_4_ui_remove, docs_superpowers_specs_2026_09_29_service_removal_and_booking_fixes_design_feature_5_wizard_step1 [EXTRACTED 0.95]
- **Payment mutation flow (PATCH / DELETE + audit + financial status)** — docs_superpowers_specs_2026_10_05_editar_y_borrar_pagos_aprobados_design_payments, docs_superpowers_specs_2026_10_05_editar_y_borrar_pagos_aprobados_design_payment_receipts, docs_superpowers_specs_2026_10_05_editar_y_borrar_pagos_aprobados_design_activity_logs, docs_superpowers_specs_2026_10_05_editar_y_borrar_pagos_aprobados_design_balancescontent, docs_superpowers_specs_2026_10_05_editar_y_borrar_pagos_aprobados_design_editpaymentdialog, docs_superpowers_specs_2026_10_05_editar_y_borrar_pagos_aprobados_design_resolvepaymentamount [EXTRACTED 0.95]
- **Category/Subcategory Suggestion Flow** — docs_superpowers_specs_2026_10_07_inventory_category_suggestions_design_inventory_category_suggestions, docs_superpowers_specs_2026_10_07_inventory_category_suggestions_design_duplicate_prevention, docs_superpowers_specs_2026_10_07_inventory_category_suggestions_design_normalization, docs_superpowers_specs_2026_10_07_inventory_category_suggestions_design_client_side_search, docs_superpowers_specs_2026_10_07_inventory_category_suggestions_design_api_categories, docs_superpowers_specs_2026_10_07_inventory_category_suggestions_design_category_chips [INFERRED 0.75]
- **lightbox_feature_cluster** — spec_inventory_image_lightbox, PhotoLightbox, InventoryImageViewer, photo_thumbnail_click, src_lib_zoom, download_button [INFERRED]
- **media_storage_cluster** — inventory_items_photoUrl, POST_api_upload, private_media_urls, public_uploads [INFERRED]
- **edge_case_cluster** — multiple_images, keyboard_navigation, fallback_missing_image [INFERRED]
- **Cross-phase dependencies** — n2, n5, n8 [INFERRED]
- **Rollback targets** — n3, n6, n9 [INFERRED]
- **Restock usage cycle** — docs_superpowers_specs_2026_10_07_inventory_max_uses_reset_design_createinventoryin, docs_superpowers_specs_2026_10_07_inventory_max_uses_reset_design_usesconsumed, docs_superpowers_specs_2026_10_07_inventory_max_uses_reset_design_isexhausted, docs_superpowers_specs_2026_10_07_inventory_max_uses_reset_design_fresh_cycle [INFERRED 0.85]
- **Register Payment Flow (Enfoque C)** — docs_superpowers_specs_2026_10_31_register_payment_complementary_design_register_payment_dialog, docs_superpowers_specs_2026_10_31_register_payment_complementary_design_covered_purchase_ids, docs_superpowers_specs_2026_10_31_register_payment_complementary_design_service_purchases, docs_superpowers_specs_2026_10_31_register_payment_complementary_design_allocate_to_purchases [INFERRED 0.85]
- **Flujo de registro de pago con vinculación opcional a cita** — docs_superpowers_specs_2026_10_31_register_payment_selector_design_register_payment_dialog, docs_superpowers_specs_2026_10_31_register_payment_selector_design_appointments_sin_pagos, docs_superpowers_specs_2026_10_31_register_payment_selector_design_post_api_payments [EXTRACTED 1.00]
- **** —  [EXTRACTED 1.00]

## Communities (219 total, 51 thin omitted)

### Community 0 - "Endpoints API del dashboard"
Cohesion: 0.08
Nodes (73): Modulo de cuentas por cobrar (CXC), src/app/(admin)/layout.tsx (NAV_ITEMS), Guarda isAdmin en todos los endpoints nuevos, PATCH /api/appointments/[id] (completar cita), POST /api/appointments con clientId de admin, GET /api/balances, DELETE /api/blockouts/[id], GET/POST /api/blockouts (+65 more)

### Community 1 - "Páginas admin y adaptador Drizzle"
Cohesion: 0.06
Nodes (41): auth/drizzle/adapter, next/auth/providers/credentials, next/navigation, AccountsPayablePage(), Page(), BalancesPage(), ClientsPage(), ExchangeRatesPage() (+33 more)

### Community 2 - "Permisos, navegación y cuentas por cobrar"
Cohesion: 0.07
Nodes (27): drizzle/orm, next/server, firstName(), GET(), POST(), GET(), POST(), DELETE() (+19 more)

### Community 3 - "API de compras, inventario y financieros"
Cohesion: 0.07
Nodes (63): Filtrado de NAV_ITEMS en src/app/(admin)/layout.tsx, PATCH /api/admins (guarda isSuperAdmin), AdminUsersContent (editor de permisos por modulo), canAdjustInventory(session) en src/lib/authz.ts, getPermissions(session) en src/lib/authz.ts, hasPermission(session, perm) en src/lib/authz.ts, BalancesContent (pestana 'Pagos recibidos'), getTodayRate() en src/lib/bcv.ts (+55 more)

### Community 4 - "Rutas de perfil y reserva"
Cohesion: 0.07
Nodes (61): AccountsPayableContent (/dashboard/accounts-payable: porPagar | pagos | bancos), NAV_ITEMS de src/app/(admin)/layout.tsx (4 entradas nuevas del sidebar), GET/POST /api/bank-accounts (cuenta, tipo, moneda USD|VES), PATCH/DELETE /api/bank-accounts/[id] (bloqueado si tiene supplier_payments), GET/POST /api/bills (filtros status/supplierId/type/month; crea items y stock), GET/PATCH/DELETE /api/bills/[id] (items y pagos; revierte inventario al borrar), GET /api/exchange-rate (tasa del dia para los dialogos en Bs), GET/POST /api/expense-categories (?includeInactive=1) (+53 more)

### Community 5 - "Migraciones base del esquema"
Cohesion: 0.06
Nodes (44): node/fs, node/path, vitest/config, canView(), findOwner(), GET(), Owner, RouteParams (+36 more)

### Community 6 - "Uso de inventario por cita y agotado"
Cohesion: 0.05
Nodes (40): `account`, `appointments`, `blockouts`, `services`, `session`, `users`, `verificationToken`, `waitlist` (+32 more)

### Community 7 - "Fotos de citas, galería y servicios"
Cohesion: 0.06
Nodes (49): PATCH /api/appointments/[id] (complete flow), PATCH /api/inventory/items/[id], POST /api/inventory/items, applyManualMovement(itemId, kind, quantity, notes, createdBy), Table appointment_usage (appointment_id, inventory_item_id, quantity), Rationale: auto-generated product code (PRD-<n>), BillFormDialog, CompleteAppointmentDialog (used-products section) (+41 more)

### Community 8 - "Diálogos de agenda y tasas"
Cohesion: 0.07
Nodes (47): ADMIN_EMAIL Sign-in Promotion to Admin, /dashboard/admin-users Management Page, /api/admins Superadmin-Only Route (GET/POST/DELETE), Appointment-Specific Calendar Helpers (client + admin events), AppointmentCard onReschedule Prop, appointment_photos 1:N Table, POST /api/appointments Multi-Photo Create, appointments Indices (client_id, start_time) (+39 more)

### Community 9 - "Pruebas de authz y del visor"
Cohesion: 0.07
Nodes (45): GET /api/appointments/[id]/photos (solo kind='reference'), PATCH /api/appointments/[id] (completar con finalPhotos), GET/POST /api/clients (listado con ?q= y alta manual), PATCH /api/clients/[id] (name, phone, address, techNotes), GET /api/gallery (muro a nivel de foto, cursor + filtro), PATCH /api/profile (autoedición de phone/address), GET /api/services (devuelve photos por servicio), DELETE /api/services/[id]/photos/[photoId] (+37 more)

### Community 10 - "Módulo de log de actividad"
Cohesion: 0.09
Nodes (31): bcryptjs, POST(), DELETE(), PATCH(), DELETE(), DELETE(), POST(), RouteParams (+23 more)

### Community 11 - "Wizard de reserva"
Cohesion: 0.06
Nodes (24): crypto, fs, google/auth/library, path, EVENTS, alreadySeen(), invalidateUser(), lockUser() (+16 more)

### Community 12 - "Esquema Drizzle de tablas"
Cohesion: 0.08
Nodes (33): EMPTY, GET(), PUT(), DELETE(), GET(), PATCH(), POST(), POST() (+25 more)

### Community 13 - "Módulo legal y política de privacidad"
Cohesion: 0.05
Nodes (39): drizzle/orm/sqlite/core, accounts, activityLogs, appointmentPhotos, appointments, appointmentUsage, appSettings, backupRuns (+31 more)

### Community 14 - "Portal del cliente"
Cohesion: 0.11
Nodes (36): User Activity Log Module (Audit Log), activity_logs table (auditoría), /dashboard/activity page (server component), activityLog permission key, ActivityLogContent (client UI), ActivityLogFilters, actor_name snapshot column, Admin layout NAV_ITEMS entry 'Actividad' (+28 more)

### Community 15 - "Muro de inspiración y producción"
Cohesion: 0.18
Nodes (34): GET/PUT /api/admin/legal/privacy (Admin Endpoint), brandSettings Key/Value Pattern (Schema Precedent), /dashboard/legal LegalContent Admin Form, legalSettings (legal_settings) Singleton Table, Missing-Row Defaults and Non-Crashing Banner, OCR Source: 20 PNGs in img-pp/ (img-pp-ocr/_all.txt), /politicas Public Privacy Policy Page, privacy-policy-page Reusable Skill (+26 more)

### Community 16 - "Ajustes de costo de inventario"
Cohesion: 0.11
Nodes (25): InventoryPage(), DELETE(), GET(), PATCH(), RouteParams, GET(), POST(), GET() (+17 more)

### Community 17 - "Tasas BCV, cron y utils"
Cohesion: 0.12
Nodes (23): DELETE(), GET(), POST(), GET(), DELETE(), GET(), PATCH(), GET() (+15 more)

### Community 18 - "Handlers de rutas API y auditoría"
Cohesion: 0.10
Nodes (17): react/dom/server, Admin, AdminUsersContent(), BackupRestoreSection(), TrackingTagsSection(), fillGoogleExample(), TrackingTags(), PERMISSION_LABELS (+9 more)

### Community 19 - "Configuración de TypeScript"
Cohesion: 0.09
Nodes (19): next/image, react, BrandContent(), BrandPage(), AddServiceDialog(), Client, nowDateTimeLocal(), Props (+11 more)

### Community 20 - "Archivo de producción de fotos"
Cohesion: 0.08
Nodes (13): AccountsPayableContent(), BankAccount, Bill, Payment, round2(), Client, ClientsContent(), EditingState (+5 more)

### Community 21 - "Ajustes legales singleton"
Cohesion: 0.07
Nodes (28): dom, dom.iterable, esnext, **/*.mts, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules (+20 more)

### Community 22 - "Cursos grupales y CXC por alumno"
Cohesion: 0.15
Nodes (22): IDENTITY, lockScroll(), PhotoLightbox(), PhotoLightboxState, Props, clampPan(), clampScale(), containOffset() (+14 more)

### Community 23 - "Dependencias de desarrollo"
Cohesion: 0.13
Nodes (21): node/crypto, node/fs_promises, node/https, node/os, GET(), GET(), main(), addDays() (+13 more)

### Community 24 - "RISC y utilidades de sistema"
Cohesion: 0.23
Nodes (27): Admin layout NAV_ITEMS (sidebar nav), GET + PUT /api/admin/legal/privacy (admin, settings-gated), db + schema singleton access (@/db/index), fmtDate (es-ES long date formatter), hasPermission(session, key) authorization guard, LegalContent (admin legal form, client component), Privacy Policy Legal Module, LegalPage (/dashboard/legal server wrapper) (+19 more)

### Community 25 - "Handlers de rutas API y auditoría"
Cohesion: 0.11
Nodes (19): EMPTY_FILTERS, Filters, GalleryContent(), GalleryPhoto, ProductionPhoto, ProductionTab(), ServiceOption, Tab (+11 more)

### Community 26 - "Pagos y estado financiero del cliente"
Cohesion: 0.13
Nodes (26): La agenda muestra la sesion de curso como bloque de grupo con numero de alumnos, Balances muestra la deuda desde el agendado con desglose por item y estado financiero, Al cancelar, el service_purchases del cliente pasa a financial_status void (historial, no CXC), Al completar un curso el admin cobra a los alumnos que quiera y deja el resto pendiente, Tabla course_enrollments (alumnos de una sesion de curso), Dialogo Agendar sesion de curso (multi-select de alumnos, precio por alumno), El curso es un tipo de servicio grupal, no un modulo aparte: evita duplicar facturacion (YAGNI en MVP), Curso = sesion grupal programada: una fecha y hora fija con varios alumnos juntos (+18 more)

### Community 27 - "Visor de fotos y muro prellenado"
Cohesion: 0.10
Nodes (19): fs/promises, GET(), GET(), DEFAULTS, GET(), getAll(), PUT(), DELETE() (+11 more)

### Community 28 - "CRM de clientes y servicios"
Cohesion: 0.08
Nodes (21): Column: is_complementary (integer, default 0), Column: is_primary (integer, default 1), Column: service_items (JSON array), Concept: anchorServiceId (first complementary if no primary), Concept: maxContiguousMins (hard block contract), Feature 8 - API Changes (slots, appointments, services, production-photos), Feature 6 - Cancellation Archive (service_items, service_name, service_price), Feature 2 - Booking Combination Helper (resolveBookingServices) (+13 more)

### Community 29 - "Tablas de pagos y facturas"
Cohesion: 0.08
Nodes (25): drizzle-kit, eslint, eslint-config-next, jsdom, devDependencies, drizzle-kit, eslint, eslint-config-next (+17 more)

### Community 30 - "Script de rebuild de graphify"
Cohesion: 0.13
Nodes (21): POST(), POST(), GalleryItem, MONTHS, Service, signInGoogle(), Slot, WEEKDAYS (+13 more)

### Community 31 - "UI de cuentas por cobrar"
Cohesion: 0.15
Nodes (15): nextConfig, next, metadata, metadata, robots(), sitemap(), buildRobots(), buildSitemap() (+7 more)

### Community 32 - "Rutas admin y registro de uso"
Cohesion: 0.12
Nodes (18): submit(), BlockoutDialog(), submit(), Props, TIME_OPTIONS, Client, NewAppointmentDialog(), submit() (+10 more)

### Community 33 - "Seed de datos financieros"
Cohesion: 0.12
Nodes (13): next/auth/react, next/link, NavItem, AdminLayout(), LoginForm(), AdminShell(), NAV_ITEMS, GoogleSignInButton() (+5 more)

### Community 34 - "Stack, autenticación y lista de espera"
Cohesion: 0.20
Nodes (21): Path, main(), graphify: reconstruccion incremental del grafo de conocimiento. Corre la parte…, Recupera o reetiqueta las comunidades que quedaron como 'Community N'., Ruta de extraction-spec.md del paquete graphify instalado., run(), spec_path(), step_ast() (+13 more)

### Community 35 - "Cuentas por pagar y P&L"
Cohesion: 0.14
Nodes (17): Appointment, Blockout, DashboardContent(), handleCancel(), refreshAll(), shiftWeek(), datesOfWeek(), fmtDate() (+9 more)

### Community 36 - "Agenda del día y semana"
Cohesion: 0.12
Nodes (11): InventoryContent(), addUseLine(), confirmReopen(), toggleExhausted(), BillFormDialog(), addItem(), BillPayload, fmtDateInput() (+3 more)

### Community 37 - "Seguridad de dependencias y BCV"
Cohesion: 0.09
Nodes (18): acrylicId, ADMIN_ID, bankUsd, bankVes, bill1, bill1Items, bill1Total, bill2 (+10 more)

### Community 38 - "Validación de subidas por magic bytes"
Cohesion: 0.18
Nodes (21): Bancos: catalogo de cuentas para origen/destino de pagos, no conciliacion, Tabla bank_accounts (cuentas bancarias), BillFormDialog (alta y edicion de factura con lineas de inventario), Tabla bill_items (lineas de factura de inventario), Tabla bills (facturas de compra y gastos, type inventory o fixed), Cuentas por pagar = facturas de insumos + gastos fijos en una tabla unica bills, Spec Compras, Cuentas por Pagar, Inventario y Estados Financieros (2026-08-09), Tabla expense_categories (categorias de gasto) (+13 more)

### Community 39 - "Dependencias de producción"
Cohesion: 0.12
Nodes (13): InventoryItem, Movement, Service, UseLine, EditCostDialog(), Props, CategoryChips(), CategoryChipsProps (+5 more)

### Community 40 - "Eliminación de clientes y servicios"
Cohesion: 0.16
Nodes (14): GalleryItem, GET(), AppointmentSummaryRow, comparePurchaseRows(), pickGroup(), PurchaseSummary, PurchaseSummaryItem, PurchaseSummaryRow (+6 more)

### Community 41 - "Sesiones de curso"
Cohesion: 0.10
Nodes (13): Appointment, Photo, ProfileContent(), ProfileUser, Props, Receipt, StatementItem, UpcomingAppointment (+5 more)

### Community 42 - "Scripts npm"
Cohesion: 0.16
Nodes (14): CompleteAppointmentDialog(), confirm(), Props, RegisterPaymentDialog(), submit(), allocatePayments(), kindFor(), PAYMENT_EPS (+6 more)

### Community 43 - "Header y layouts públicos"
Cohesion: 0.10
Nodes (14): Database, db, items, pays, row, better/sqlite3, db, sqlite3 (+6 more)

### Community 44 - "Pruebas jsdom del visor"
Cohesion: 0.10
Nodes (20): scripts, build, db:backfill:allocations, db:backfill:media, db:backfill:rates, db:generate, db:migrate, db:reset (+12 more)

### Community 45 - "Servicio realizado y citas pendientes"
Cohesion: 0.11
Nodes (19): @auth/drizzle-adapter, bcryptjs, better-sqlite3, drizzle-orm, google-auth-library, next, next-auth, dependencies (+11 more)

### Community 46 - "Permisos por administrador"
Cohesion: 0.15
Nodes (19): Proteccion de usuarios con role admin (403), DELETE /api/clients/[id], DELETE /api/services/[id], schema.appointments, Cancelar cita desde la agenda con confirmacion, ClientCRMPanel (eliminar cliente + prop onDeleted), ClientsContent (eliminar cliente desde la lista), ConfirmDialog (+11 more)

### Community 47 - "MVP de reserva y muro"
Cohesion: 0.15
Nodes (19): AppointmentCard (badge Curso - N alumnos), GET /api/appointments (isGroup + studentCount), schema.courseEnrollments (alumnos por sesion, unique appointment+client), /api/course-sessions/[id]/enrollments (POST/DELETE alumno pre-completar), /api/course-sessions (POST crear sesion, GET listar con saldo por alumno), CourseSessionDialog, DashboardContent (bloque grupo + boton nueva sesion de curso), Migracion drizzle/00NN_*.sql (db:generate + db:migrate) (+11 more)

### Community 48 - "UI de cuentas por pagar"
Cohesion: 0.12
Nodes (19): Resumen — filtro por mes, ingresos mes actual, clientes pendientes/atendidos, Diseño: Pestaña Resumen — filtro por mes, ingresos mes actual, clientes pendientes/atendidos, Archivos modificados: `route.ts` (filtro `month`) y `DashboardContent.tsx` (vista `summary`), Clientes Atendidos (citas completadas del mes: `status = 'completed'`), Clientes Pendientes (citas no completadas del mes: `pending` o `confirmed`), Ingresos estimados del mes (suma de precios de servicios dentro del mes seleccionado), Filtro por mes (`month=YYYY-MM`) en `GET /api/appointments`, Selector de mes (`<select>`) generado dinámicamente (pasados y futuros, ±12 meses) (+11 more)

### Community 49 - "Capturas de pago y códigos"
Cohesion: 0.12
Nodes (13): react/dom/client, DEFAULT_VIEWPORT, FakeResizeObserver, lightboxImage(), loadImage(), NATURAL, ObserverRecord, observers (+5 more)

### Community 50 - "Categorías de esmalte y agotado"
Cohesion: 0.15
Nodes (16): EditableAppointment, EditablePayment, EditPaymentDialog(), submit(), Props, tsToDateStr(), AmountPatch, CurrentAmounts (+8 more)

### Community 51 - "Cancelación hard-delete y reseñas"
Cohesion: 0.19
Nodes (12): dynamic, HomePage(), metadata, ReviewPage(), ReviewForm(), ReviewFormProps, DEFAULTS, getBrandSettings() (+4 more)

### Community 52 - "Estado financiero de compras"
Cohesion: 0.12
Nodes (17): seqId determinista por orden cronológico, No usar date-fns; usar new Date + toLocaleDateString, Fechas en America/Caracas UTC-4 fijo, clientName (nombre real), dateFormatted DD/MM/AA, kind (Servicio/pago/abono), rate (tasa del día), seqId S00001/A00001/P00001 (+9 more)

### Community 53 - "Edición de costo y saldo del CRM"
Cohesion: 0.16
Nodes (17): 3-Step Booking Wizard (service, date/time, photo+confirm), Inspiration Wall: Cursor-Paginated Grid with Filter Pills, appointment_photos Table (1:N Reference Photos), handleConfirm Hardening in BookingWizard (try/catch, finally reset), Dashboard Day/Week Calendar View with Reprogramar, Booking Step 3 Inspiration Model Picker, CompleteAppointmentDialog (Multi-Photo Final Upload), All Final Photos Auto-Published to the Wall (+9 more)

### Community 54 - "Página de política de privacidad"
Cohesion: 0.12
Nodes (17): AccountsPayableContent.tsx (Por pagar, Pagos realizados, Bancos), NAV_ITEMS del layout admin (entradas Compras, Cuentas por pagar, Inventario, Financieros), FinancialsContent.tsx (P&L mensual con desglose por servicio y categoria), GET /api/financials/pnl?month=YYYY-MM, POST /api/supplier-payments (abono a factura y recálculo de estado), recomputeBillStatus() en src/lib/bills.ts (pending, partial, paid desde suma de pagos), SupplierPaymentDialog (registro de pago a proveedor en USD o Bs), GET /api/financials/pnl que devuelve recaudacion y produccion (+9 more)

### Community 55 - "Landing pública y reseñas"
Cohesion: 0.18
Nodes (17): BalancesContent.tsx con pestana Pagos recibidos (aprobar o rechazar capturas), Capturas (foto) como evidencia: obligatorias en pagos a proveedores y recibos del cliente, El codigo de producto pasa a ser la PK de inventory_items y es distinto del codigo de barras, DELETE /api/payment-receipts/[id] (solo pending; borra el payment ligado), Spec Mejoras en compras, inventario, pagos recibidos y permisos (2026-08-11), Flujo: el admin aprueba o rechaza la captura y se inserta el pago en payments, Flujo: el cliente reporta su pago en Bs con captura desde su perfil, GET /api/payment-receipts (admin ve todas, cliente solo las suyas) (+9 more)

### Community 56 - "Pasaporte de uñas del CRM"
Cohesion: 0.20
Nodes (17): El agotado es automatico (usesConsumed mayor o igual a maxUses) y manual (boton Marcar agotado), Tabla appointment_usage (uso de productos por cita, unico por cita e item), Categoria y subcategoria aplican solo a productos tipo esmalte, Si el codigo de producto viene vacio se genera ascendentemente con prefijo PRD, CompleteAppointmentDialog con seccion Productos usados (esmaltes) por categoria y subcategoria, Spec Codigo automatico, edicion de facturas, usos por cita y agotado (2026-08-27), Bug: PurchasesContent.openEdit no llamaba setShowForm y el dialogo de edicion nunca abria, InventoryContent.tsx con categoria, subcategoria, max usos, badge Agotado y Marcar agotado (+9 more)

### Community 57 - "UI de compras"
Cohesion: 0.19
Nodes (13): DELETE(), PATCH(), RouteParams, DELETE(), PATCH(), RouteParams, GET(), paidAtToDateStr() (+5 more)

### Community 58 - "Utilidades del archivo de producción"
Cohesion: 0.20
Nodes (16): applyPaidToClient(userId) - totalRevenue = recaudado, /api/appointments/[id] (completar y cancelar), Backfill de completion_date / financial_status en datos heredados, CompleteAppointmentDialog (estado financiero y opcion dejar pendiente), service_purchases.completion_date (doble fecha vs payments.paid_at), computeFinancialStatus(totalPaid, price), src/lib/financial-status.ts, getOpenPurchases(userId) (+8 more)

### Community 59 - "Disponibilidad y slots"
Cohesion: 0.18
Nodes (16): PATCH /api/inventory/items/[id] (category, subcategory, maxUses), AddServiceDialog.tsx (cliente, servicio, fecha, precio editable y notas), applyCostAdjustment() en src/lib/inventory.ts (actualiza avg_cost y deja fila cost_adjust en el kardex), applyPaidToClient(userId) en src/lib/financial-status.ts (recalcula lo recaudado del cliente), Spec Tres features pequenos: reference opcional, servicio ya realizado y edicion de avg_cost (2026-08-28), EditCostDialog.tsx (nuevo costo y motivo obligatorio, minimo 3 caracteres), Feature 2 y el fix del INNER JOIN van en el mismo commit o el CRM queda roto en silencio, Fix critico: el INNER JOIN appointments dejaba fuera del saldo las compras sin cita (+8 more)

### Community 60 - "Tablas de Auth.js y RISC"
Cohesion: 0.13
Nodes (6): drizzle/orm/better/sqlite3, vitest, READERS, TestDb, SeedUser, TestDb

### Community 61 - "Layout admin y filtrado de permisos"
Cohesion: 0.27
Nodes (11): GET(), PUT(), CompleteRegistrationPage(), ProfilePage(), APP_SETTING_KEYS, AppSettingKey, getAppSetting(), isDuplicateDetectionEnabled() (+3 more)

### Community 62 - "Handlers de rutas API y auditoría"
Cohesion: 0.23
Nodes (7): dynamic, PoliticasPage(), PRIVACY_POLICY_DEFAULTS, fmtDate(), renderPrivacyPolicy(), PRIVACY_POLICY_KEY, PrivacyPolicyValues

### Community 63 - "Seed de datos demo"
Cohesion: 0.23
Nodes (7): CondicionesPage(), dynamic, TERMS_OF_SERVICE_DEFAULTS, fmtDate(), renderTermsOfService(), TERMS_OF_SERVICE_KEY, TermsOfServiceValues

### Community 64 - "Endpoints de inventario y recetas"
Cohesion: 0.33
Nodes (13): GET(), buildProductionCaption(), dayKeyFormatter(), dayKeyFormatters, dayKeyFromTimestamp(), dayLabelFromKey(), escapeLikePattern(), foldSearchText() (+5 more)

### Community 65 - "UI de inventario"
Cohesion: 0.16
Nodes (11): Bloque de servicios futuros en BalancesContent, Filtro por defecto pending en balances UI, appointmentsFromItems(), BalanceClient, BalanceItem, BalancesContent(), openEditFromReceipt(), reviewReceipt() (+3 more)

### Community 66 - "UI de inventario"
Cohesion: 0.15
Nodes (15): Archivo de producción (fotos finales de citas completadas), CRM de clientes, Cuentas por cobrar (balances), Cursos y servicios grupales (is_group), Fusionar clientes (admin + auto-servicio), Inventario con kardex y uso por servicio, Log de actividad (auditoría), Media privada (private-uploads) y /api/media (+7 more)

### Community 67 - "Sincronización con Google Calendar"
Cohesion: 0.15
Nodes (10): Bill, CategoriesSection(), create(), Category, fmtDate(), PurchasesContent(), statusPill, Supplier (+2 more)

### Community 68 - "Condiciones de servicio"
Cohesion: 0.15
Nodes (6): GET(), BookingWizard(), changePreselected(), handleJoinWaitlist(), handleSlotSelect(), dateToDayStartTs()

### Community 69 - "Búsqueda sin acentos y archivo"
Cohesion: 0.23
Nodes (10): CompleteRegistrationForm(), Props, levenshtein(), maskPhone(), MatchDb, MAX_NAME_CANDIDATES, NAME_MATCH_THRESHOLD, NameCandidate (+2 more)

### Community 70 - "Compras sin cita y cursos"
Cohesion: 0.16
Nodes (14): Balances Filter by Month and Future Items, Changelog, Client Merge (Admin) with mergeClients, Duplicate Client Detection on Google Registration, Edit and Delete Approved Payments, Inventory Usage Counter (total_uses and uses_consumed), Keep a Changelog, Month Filter in Summary Tab (+6 more)

### Community 71 - "Roles y promoción de admins"
Cohesion: 0.16
Nodes (14): covered_purchase_ids, RegisterPaymentDialog, allocateToPurchases, Enfoque C - Híbrido, clientDueUsd, covered_purchase_ids, Enfoque C — Híbrido, is_complementary (+6 more)

### Community 72 - "Movimientos de stock y recetas"
Cohesion: 0.14
Nodes (12): acrylicId, adminId, classicId, clientId, existingAdmin, existingAppts, existingBlockouts, existingClient (+4 more)

### Community 73 - "Layout raíz y sesión"
Cohesion: 0.22
Nodes (13): InventoryImageViewer, POST /api/upload, PhotoLightbox, download button with slugified filename, fallback for missing/invalid photoUrl, inventory list/grid, inventory_items.photoUrl, keyboard navigation (Esc, arrows, +/-) (+5 more)

### Community 74 - "Configuración de NextAuth"
Cohesion: 0.19
Nodes (13): Implementation Plan: Inventory Specs, PhotoLightbox, Restock resets usesConsumed to 0, Category suggestions API + component, Image lightbox with zoom/pan/download, Phase 1: Max Uses Reset, createInventoryIn(), maxUses reset logic (+5 more)

### Community 75 - "Enlace de cuenta Google"
Cohesion: 0.19
Nodes (10): next/font/google, next/headers, geistMono, geistSans, metadata, RootLayout(), SessionWrapper(), EMPTY (+2 more)

### Community 76 - "Endpoints de tasa BCV"
Cohesion: 0.23
Nodes (10): GET(), generateSlots(), maxContiguousMins(), overlaps(), SlotInput, SlotTime, at(), dayStartTs() (+2 more)

### Community 77 - "Fotos de cita y pasaporte"
Cohesion: 0.31
Nodes (10): isAdminPath(), PROXY_EXCLUDED_SEGMENTS, proxyPathExclusionPattern(), requiresAuth(), shouldRenderTracking(), TRACKING_SCOPE_HEADER, TRACKING_SCOPE_PUBLIC, trackingScopeFor() (+2 more)

### Community 78 - "Disponibilidad, slots y zona horaria"
Cohesion: 0.17
Nodes (10): Etiquetas de analítica: tracking_tags singleton editado solo por superadmin, snippet JS arbitrario ejecutado en el navegador, Autenticación: NextAuth v5 con Google Provider + Credentials (correo/contraseña) y RISC (Cross-Account Protection), Inventario y kardex: inventory_items, inventory_movements, service_products, uso por servicio, agotamiento por usos, Media privada: private-uploads/ fuera de public/, acceso por fila con GET /api/media/[kind]/[file], captura de transferencias y fotos de inventario, Modelo de Datos (Drizzle Schema) con tablas users, services, appointments, service_purchases, payments, inventory_items, etc., Nails App - Sistema de Gestión para Salón de Nail Design, Sistema de pagos y cuentas por cobrar: payments, payment_allocations, service_purchases con estado derivado (pending/partial/paid/void), Permisos de admins con claves (appointments, clients, balances, inventory, gallery, adminUsers, etc.) y superadmin (ADMIN_EMAIL) (+2 more)

### Community 79 - "Cancelación y archivo"
Cohesion: 0.21
Nodes (12): applyManualMovement() en src/lib/inventory.ts (salida y ajuste manual de stock), estUsos = stock / suma de quantity_per_service (estimacion de duracion de producto), GET /api/inventory/items (stock, avgCost, stockValue, estUsos), InventoryContent.tsx (Existencias, Movimientos, Uso por servicio), Tabla inventory_items (catalogo de insumos con stock y avg_cost), MovementDialog (salida o ajuste de stock con motivo obligatorio), POST /api/inventory/items/[id]/movements (salida o ajuste de stock), PUT /api/service-products (reemplaza el mapeo de productos de un servicio) (+4 more)

### Community 80 - "Sidebar, OAuth y WhatsApp"
Cohesion: 0.17
Nodes (12): Estado financiero por servicio (diseño) — 2026-10-06, Fabiola Toussentt (2×$18, pagó $18 → paid/pending), Karen Chinchilla (2×$10, pagó $17 → partial), Valentina (2×$10 pagados contra 1×$10), GET /api/balances, POST /api/payments (recalcula), clientDueUsd(), computeFinancialStatus (+4 more)

### Community 81 - "Escritura best-effort en Calendar"
Cohesion: 0.38
Nodes (10): syncAppointmentToGoogleCalendars(), createAppointmentAdminEvent(), createAppointmentClientEvent(), createEventOnPrimaryCalendar(), deleteAppointmentEvent(), deleteEventOnPrimaryCalendar(), fetchFreshGoogleToken(), getValidAccessToken() (+2 more)

### Community 82 - "CRM y tarjetas de servicio"
Cohesion: 0.29
Nodes (9): Props, ReschedulePicker(), pickSlot(), getDatePartsInCaracas(), pad(), SALON_TZ, tsToLocalDateStr(), tsToLocalHHMM() (+1 more)

### Community 83 - "Editor de permisos de admins"
Cohesion: 0.23
Nodes (9): LinkableDb, linkGoogleAccount(), LinkGoogleInput, LinkGoogleResult, createTestDb(), seedUser(), TestDb, UserRow (+1 more)

### Community 84 - "Formulario de login"
Cohesion: 0.36
Nodes (10): Filtro por mes, servicios futuros y correcciones en Cuentas por cobrar, Cálculo de fin de mes (último segundo del mes), Servicios futuros (start_time > fin_del_mes), Extensión de GET /api/balances con mes límite, futuro y DISTINCT, Filtro por mes límite (?month=YYYY-MM), Filtro de servicePurchases por start_time <= fin_del_mes, BalanceRow, GET() (+2 more)

### Community 85 - "Plan MVP de 6 fases"
Cohesion: 0.20
Nodes (11): Dashboard Sidebar with Agenda + CRM + complete/cancel actions, Google Calendar Push on Booking Confirm, Google OAuth via NextAuth v5 + ADMIN_EMAIL, WhatsApp Deep Links via wa.me, Admin Roles, Google Calendar & Bug Fixes - Design Document, Root Cause: Auth.js v5 env var mismatch (AUTH_GOOGLE_ID), Maintenance Rule (AGENTS.md + CHANGELOG + README in same commit), /profile Shows Pending + Confirmed Appointments (+3 more)

### Community 86 - "Seguridad de subidas"
Cohesion: 0.25
Nodes (11): Best-Effort Calendar Writes (booking never blocked by Google), calendar.ts Google Calendar Integration (create/update/delete per user), googleEventIdClient + googleEventIdAdmin (Mirror Events), OAuth Refresh Token Flow on account Table, Appointment Rescheduling (PATCH startTime), DELETE /api/appointments/[id] (Archive + Hard Delete), PATCH Rejects status='cancelled' (400), ProfileContent.handleCancel Switched to DELETE (+3 more)

### Community 87 - "CXC desde el agendado"
Cohesion: 0.24
Nodes (11): ClientCRMPanel with Photo Carousel and Editable Contact, /api/clients CRUD (List, Create, Patch) for Admin, ClientsContent (/dashboard/clients), PhotoCarousel Component, ServiceCard Carousel of Service Photos (Home), Balance/Payments Section in ClientCRMPanel, RegisterPaymentDialog ($ or Bs with BCV rate), DashboardContent.handleCancel Switched to DELETE (+3 more)

### Community 88 - "Permisos granulares por módulo"
Cohesion: 0.29
Nodes (7): allocateToPurchases(), AllocationPayment, AllocationPurchase, comparePayments(), comparePurchases(), PurchaseAllocation, round2()

### Community 89 - "Pruebas de auditoría y conexión"
Cohesion: 0.29
Nodes (10): GET /api/balances (deuda + items), BalancesContent (desglose por item + filtro por estado financiero), CXC desde el agendado (la deuda nace al reservar), Desacople Evento (appointments) vs Transaccion Economica (service_purchases), Plan: Cursos grupales + CXC desde el agendado + P&L base de caja, profile/page.tsx (statementItems y balanceUsd no-void), ProfileContent (Mi estado de cuenta), service_purchases.financial_status (pending|partial|paid|void) (+2 more)

### Community 90 - "Agenda del día y semana"
Cohesion: 0.27
Nodes (10): AdminUsersContent.tsx (editor de permisos con checkboxes por modulo), canAdjustInventory(session) (permiso extra para ajustes de stock), getPermissions(session) en src/lib/authz.ts, hasPermission(session, perm) en src/lib/authz.ts, La navegacion del dashboard se filtra en el servidor segun los permisos del admin, PATCH /api/admins (guarda users.permissions del admin seleccionado), Los permisos NO van en el token JWT: hasPermission consulta la DB por request, users.permissions es un JSON array; null o vacio equivale a acceso total para no bloquear admins existentes (+2 more)

### Community 91 - "Diseño MVP de 5 tablas"
Cohesion: 0.29
Nodes (10): activity_logs, BalancesContent, clientDueUsd, Editar y borrar pagos aprobados, EditPaymentDialog, payment_allocations, payment_receipts, payments (+2 more)

### Community 92 - "Overrides de dependencias"
Cohesion: 0.36
Nodes (9): createInventoryIn(), Fresh maxUses cycle per batch, inventory_items table schema, Inventory Max Uses Reset on Restock, isExhausted, maxUses, recordUsage(), Stock accumulation on restock (+1 more)

### Community 93 - "Página de actividad y guardas"
Cohesion: 0.24
Nodes (8): ACTION_LABELS, ACTION_STYLES, ActivityItem, ActivityLogContent(), ENTITY_LABELS, formatDate(), FragmentRow(), ActivityPage()

### Community 94 - "UI de inventario"
Cohesion: 0.22
Nodes (5): CompletedAppointmentDialog(), Props, FinalPhoto, GalleryPublishControl(), Props

### Community 95 - "UI de servicios"
Cohesion: 0.38
Nodes (7): InventoryImageViewer(), InventoryImageViewerProps, fileExtension(), isSameOriginUrl(), KNOWN_EXTENSIONS, photoDownloadName(), slugifyPhotoName()

### Community 96 - "MVP de panel y permisos"
Cohesion: 0.31
Nodes (9): BalancesContent Component, Balances Endpoint /api/balances, Chronological Combined Table View, clientDueUsd Function, Movement Kind Derivation, payment_allocations Table, payments Table, service_purchases Table (+1 more)

### Community 97 - "Estrategia de verificación"
Cohesion: 0.28
Nodes (9): Nails MVP - Design Document, Core 5-Table Schema (users, services, appointments, waitlist, blockouts), Folder Structure (route groups public/client/admin), Configurable Salon Name (NEXT_PUBLIC_SALON_NAME), MVP Tech Stack (Next.js 15, Drizzle SQLite, NextAuth v5), service_photos Table (Photos per Service), ServicesContent with Per-Service Photo Manager, DELETE /api/services/[id] (In-Use Guard) (+1 more)

### Community 98 - "Slots, blockouts y horario"
Cohesion: 0.22
Nodes (9): Bug 2: cita con complementarios duplica filas, Bug 1: curso grupal con N alumnos duplica tarjetas, Estrategia A: GROUP BY con group_concat, Estrategia B: subquery correlacionada con DISTINCT, Estrategia C: segunda query + fusión en JS (elegida), Invariante: una fila por cita, leftJoin a service_purchases en GET /api/appointments, service_purchases fan-out en lectura de citas (+1 more)

### Community 99 - "API de cuentas por cobrar"
Cohesion: 0.22
Nodes (8): name, overrides, brace-expansion@<1.1.18, brace-expansion@>=5.0.0 <5.0.9, js-yaml, nanoid, private, version

### Community 100 - "UI de actividad y condiciones"
Cohesion: 0.22
Nodes (7): next/auth, next/auth/providers/facebook, next/auth/providers/google, @auth/core/jwt, JWT, next-auth, Session

### Community 101 - "Editor de navegación pública"
Cohesion: 0.33
Nodes (7): ClientLayout(), getBrandData(), getNavItems(), getBrandData(), getNavItems(), PublicLayout(), Header()

### Community 102 - "Helpers de Calendar por cita"
Cohesion: 0.32
Nodes (8): slots.ts Pure Availability Function, availability.ts isSlotAvailable (Single Source of Truth), BlockoutDialog, /api/blockouts CRUD (No Available Time Blocks), NewAppointmentDialog (Walk-in Booking), slots.ts generateSlots + getWorkingHoursForDate, Admin-Created Appointments for Walk-ins (clientId field), working_hours Table (Per Weekday Open/Close)

### Community 103 - "Esquema del P&L"
Cohesion: 0.39
Nodes (8): GET /api/balances (Clients with balanceUsd > 0), BalancesContent (/dashboard/balances), Payment Section inside CompleteAppointmentDialog, Live Balance Rule (no separate accounting ledger), payments Table (Accounts Receivable Payments), /api/payments CRUD (Admin), service_purchases.service_price as Balance Basis, Orphan Payments Allowed (appointment_id -> NULL)

### Community 104 - "Editor de horario"
Cohesion: 0.25
Nodes (8): Backups & Restore System, Drizzle Schema Backups, Google Drive Integration, Manual / Automatic Backups, Multiplatform Node Core, Backups Permission, Restoration with Confirmation, Route Validation & Audit

### Community 105 - "Reprogramar citas"
Cohesion: 0.25
Nodes (8): allocateToPurchases, db:backfill:allocations, Fabiola / Wanda correction cases, FIFO Allocation Rule, payment_allocations table, recomputeFinancialStatus, service_purchases derived financial_status, statusFromAllocated

### Community 106 - "Formulario legal del admin"
Cohesion: 0.25
Nodes (8): GET /api/payments, BalancesContent, Pestaña Pagos cargados por admin en Balances, /dashboard/balances, DELETE /api/payments/[id], PATCH /api/payments/[id], balances permission, service_purchases allocaciones

### Community 107 - "UI de actividad y condiciones"
Cohesion: 0.29
Nodes (8): BalancesContent (UI de mes, bloque futuros, orden filtro, texto), Filtro de cuentas por cobrar por mes, futureItems (servicios futuros del usuario), monthFilter (filtro por mes límite YYYY-MM), GET /api/balances (agrega monthFilter, futureItems, corrige unpaid), SQL startTime <= endOfMonth(<param>), statusFilter por defecto 'pending' y orden de botones, Corrección de unpaidAppointments con DISTINCT appointment_id

### Community 108 - "API de ajustes legales"
Cohesion: 0.29
Nodes (5): defaultMonth, FinancialsContent(), PnLBreakdownItem, PnLResult, FinancialsPage()

### Community 109 - "API de condiciones de servicio"
Cohesion: 0.25
Nodes (4): Day, DAY_LABELS, SettingsContent(), TIME_OPTIONS

### Community 110 - "API de ajustes de marca"
Cohesion: 0.25
Nodes (6): Client, CourseSessionDialog(), submit(), Props, Service, Slot

### Community 111 - "Diálogos de blockout"
Cohesion: 0.43
Nodes (7): schema.bills + expenseCategories (gastos), GET /api/financials/pnl, FinancialsContent (paneles Recaudacion y Produccion), getPnL(month) (src/lib/financials.ts), schema.payments (paid_at, amountUsd), P&L Produccion (devengado, por completion_date), P&L Recaudacion (base de caja, por payments.paid_at)

### Community 112 - "Feature de audit log"
Cohesion: 0.29
Nodes (7): Fix de fan-out de service_purchases (sin LEFT JOIN), PurchaseSummaryItem, PurchaseSummaryRow, remainingCombination, RemainingPurchase, DELETE /api/appointments/[id]/services, Quitar servicio suelto sin cancelar cita

### Community 113 - "Fotos de cita 1:N"
Cohesion: 0.29
Nodes (7): Selector de citas sin pagos vinculados — Implementation Plan, appointmentId, fetch /api/balances, fetch /api/payments, POST /api/payments, RegisterPaymentDialog, Selector de citas sin pagos vinculados

### Community 114 - "Guardas de Patch de cita"
Cohesion: 0.43
Nodes (7): GET /api/inventory/items/categories, CategoryChips Component, Client-side Search Experience (tag input), DISTINCT SQL Queries for Categories/Subcategories, Prevent Obvious Duplicates (case/accent insensitive), Inventory Category/Subcategory Suggestions on Create/Edit, Normalization with foldSearchText

### Community 116 - "Kardex y costo promedio"
Cohesion: 0.48
Nodes (5): createMergeTestDb(), TestDb, seedClient(), seedService(), setup()

### Community 117 - "Configuración de ESLint"
Cohesion: 0.33
Nodes (5): cols, Database, db, hasCol, tables

### Community 118 - "Editor de permisos de admins"
Cohesion: 0.33
Nodes (5): colInfo, Database, db, hasCol, row

### Community 119 - "UI de inventario"
Cohesion: 0.33
Nodes (6): allocateToPurchases, db:backfill:allocations script, FIFO allocation engine, allocatePayments reference, recomputeFinancialStatus, service_purchases financial_status

### Community 121 - "Scraper de la tasa BCV"
Cohesion: 0.33
Nodes (3): EMPTY, LegalContent(), Values

### Community 122 - "Scripts de seed y comandos"
Cohesion: 0.33
Nodes (3): EMPTY, TermsContent(), Values

### Community 124 - "Utilidades de formato"
Cohesion: 0.40
Nodes (4): GET(), optStr(), PUT(), PutBody

### Community 125 - "Navegación pública editable"
Cohesion: 0.40
Nodes (4): GET(), optStr(), PUT(), PutBody

### Community 126 - "Tabla legal_settings"
Cohesion: 0.40
Nodes (4): cols, Database, db, hasCol

### Community 127 - "Migración brand_settings"
Cohesion: 0.40
Nodes (5): PATCH /api/appointments/[id], Guarda: no cancelar citas completed/cancelled (400), Smoke test manual del dev server (Task 9), Verificacion por typecheck + lint + smoke manual (repo sin tests), Verificacion manual final (dev server) + build

### Community 128 - "Migración nav_items"
Cohesion: 0.40
Nodes (5): Combinaciones de servicios (principal + complementarios), Servicio complementario, maxContiguousMins, Servicio principal, resolveBookingServices

### Community 129 - "Migración risc_events"
Cohesion: 0.50
Nodes (5): /api/backup/run (POST) ejecución manual con spawn, src/lib/backup-manifest.ts (manifest.json y latest.json), scripts/backup/lib/db-backup.ts (better-sqlite3.backup), scripts/backup/lib/files-copy.ts (copiar uploads completos), scripts/backup/backup-runner.ts (ejecución manual/scheduled)

### Community 130 - "Configuración de Drizzle Kit"
Cohesion: 0.40
Nodes (5): /api/backup/settings (GET/PUT) ajustes singleton, backup_settings (singleton schema de ajustes de respaldo), permiso backups (PERMISSION_KEYS / guard auth), AdminUsersContent.tsx (modificado con pestaña Respaldar/restaurar), BackupRestoreSection.tsx (estado, manual, config, historial, modal)

### Community 131 - "Dependencia tsx"
Cohesion: 0.40
Nodes (5): Pestaña Pagos cargados por admin en Balances, BalancesContent, EditPaymentDialog, GET /api/payments, Reparto (appliedUsd / creditUsd / kind / allocations)

### Community 132 - "Tipos de React DOM"
Cohesion: 0.70
Nodes (5): /api/admins Routes (GET, POST, DELETE) - Superadmin Only, authz.ts Helpers (getSessionUserRole, isAdmin, isSuperAdmin), Middleware vs. Server-Component Authorization Decision, users.role Column (client | admin), Movement Count Guard (appointments, payments, waitlist)

### Community 133 - "Configuración de PostCSS"
Cohesion: 0.50
Nodes (5): createInventoryIn() en src/lib/inventory.ts (entrada con recálculo de costo promedio), DELETE /api/bills/[id] (revierte el stock de la factura si no tiene pagos), Inventario nivel 2: kardex + costo promedio ponderado, Tabla inventory_movements (kardex: in, out, adjust), reverseBillMovements() en src/lib/inventory.ts (revierte entradas in de una factura)

### Community 134 - "Skill graphify"
Cohesion: 0.50
Nodes (5): Decision - service_purchases es 1:N y cada lectura debe hablar de una cita con N servicios, Feature 1 - summarizePurchases expone los items de la cita, Feature 2 - Portal de cliente: una fila por cita, Feature 3 - DELETE /api/appointments/[id]/services?purchaseId=, Feature 4 - UI para quitar un servicio

### Community 135 - "Reglas de PowerShell en Windows"
Cohesion: 0.50
Nodes (5): Citas sin pagos vinculados (appointments con payments.appointment_id vacío), Enfoque A (diseño aprobado), POST /api/payments con appointmentId, RegisterPaymentDialog (archivo modificado), Selector de citas sin pagos vinculados en RegisterPaymentDialog

### Community 136 - "Formulario de registro completo"
Cohesion: 0.40
Nodes (4): eslintConfig, eslint/config, eslint/config/next/core/web/vitals, eslint/config/next/typescript

### Community 138 - "Servicios ordenados por precio"
Cohesion: 0.80
Nodes (3): DEV_FALLBACK_ORIGIN, normalizeSiteUrl(), resolveSiteUrl()

### Community 139 - "Spec de muro y CRM"
Cohesion: 0.50
Nodes (3): Database, db, row

### Community 140 - "Spec de walk-ins y horario"
Cohesion: 0.50
Nodes (3): db, rows, sqlite3

### Community 141 - "Spec de borrado duro"
Cohesion: 0.50
Nodes (4): /api/backup/restore (POST) restauración con confirmación RESTAURAR, scripts/backup/lib/files-restore.ts (restaurar uploads sobrescribiendo), scripts/backup/restore-runner.ts (restauración con validación), Validación de rutas sin .. fuera de base backups

### Community 142 - "Migración 0002"
Cohesion: 0.50
Nodes (3): categoryNames, existingCategories, services

### Community 143 - "Migración 0004"
Cohesion: 0.67
Nodes (3): No ejecutar db:setup ni migraciones, src/app/api/balances/route.ts, Tarea 1: Generar seqId y formatear date en endpoint

### Community 144 - "Migración 0011"
Cohesion: 0.67
Nodes (3): /api/backup/test-drive (POST) verificación rclone, driveScope configurable (db | dbImages) para rclone, scripts/backup/lib/rclone.ts (wrapper rclone con timeout y captura)

### Community 145 - "Migración legal_content"
Cohesion: 1.00
Nodes (3): bcv.ts fetchBcvRate (HTML scrape of bcv.org.ve), exchange_rates Table (Daily BCV Rate Cache), getTodayRate (Cache-or-Scrape)

## Ambiguous Edges - Review These
- `getTodayRate()` → `GET /api/exchange-rate (tasa del dia)`  [AMBIGUOUS]
  docs/superpowers/plans/2026-08-08-admin-appointments-receivables.md · relation: conceptually_related_to
- `getTodayRate()` → `GET/POST /api/payments`  [AMBIGUOUS]
  docs/superpowers/plans/2026-08-08-admin-appointments-receivables.md · relation: conceptually_related_to
- `hasPermission(session, perm) en src/lib/authz.ts` → `GET/POST /api/payment-receipts`  [AMBIGUOUS]
  docs/superpowers/plans/2026-08-11-improvements.md · relation: calls
- `payment_receipts (tabla de capturas de pago de clientes)` → `src/db/seed-client-demo.ts (captura pendiente opcional)`  [AMBIGUOUS]
  docs/superpowers/plans/2026-08-11-improvements.md · relation: shares_data_with
- `canAdjustInventory(session) (permiso extra para ajustes de stock)` → `PATCH /api/inventory/items/[id] extendido con avgCost y costNotes (gate canAdjustInventory)`  [AMBIGUOUS]
  docs/superpowers/specs/2026-08-28-three-features-design.md · relation: references
- `legalSettings (legal_settings) Singleton Table` → `AuditEntity Union Type (23 Module Names)`  [AMBIGUOUS]
  docs/superpowers/specs/2026-09-23-activity-log-design.md · relation: conceptually_related_to

## Knowledge Gaps
- **646 isolated node(s):** `Database`, `db`, `cols`, `hasCol`, `Database` (+641 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **51 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `getTodayRate()` and `GET /api/exchange-rate (tasa del dia)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `getTodayRate()` and `GET/POST /api/payments`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `hasPermission(session, perm) en src/lib/authz.ts` and `GET/POST /api/payment-receipts`?**
  _Edge tagged AMBIGUOUS (relation: calls) - confidence is low._
- **What is the exact relationship between `payment_receipts (tabla de capturas de pago de clientes)` and `src/db/seed-client-demo.ts (captura pendiente opcional)`?**
  _Edge tagged AMBIGUOUS (relation: shares_data_with) - confidence is low._
- **What is the exact relationship between `canAdjustInventory(session) (permiso extra para ajustes de stock)` and `PATCH /api/inventory/items/[id] extendido con avgCost y costNotes (gate canAdjustInventory)`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `legalSettings (legal_settings) Singleton Table` and `AuditEntity Union Type (23 Module Names)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **Why does `react` connect `Configuración de TypeScript` to `Permisos, navegación y cuentas por cobrar`, `Handlers de rutas API y auditoría`, `Archivo de producción de fotos`, `Cursos grupales y CXC por alumno`, `Handlers de rutas API y auditoría`, `Script de rebuild de graphify`, `Rutas admin y registro de uso`, `Seed de datos financieros`, `Cuentas por pagar y P&L`, `Agenda del día y semana`, `Dependencias de producción`, `Sesiones de curso`, `Scripts npm`, `Capturas de pago y códigos`, `Categorías de esmalte y agotado`, `Cancelación hard-delete y reseñas`, `UI de inventario`, `Sincronización con Google Calendar`, `Búsqueda sin acentos y archivo`, `CRM y tarjetas de servicio`, `Página de actividad y guardas`, `UI de inventario`, `UI de servicios`, `API de ajustes legales`, `API de condiciones de servicio`, `API de ajustes de marca`, `Seed base de datos`, `Scraper de la tasa BCV`, `Scripts de seed y comandos`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._