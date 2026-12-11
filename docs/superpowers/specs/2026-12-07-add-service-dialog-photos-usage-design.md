# Diseño: Agregar fotos y selección de productos a "Servicio realizado"

## Contexto
El diálogo `AddServiceDialog` (botón "Servicio realizado") permite registrar un servicio sin cita previa. Actualmente solo captura: cliente, servicio, fecha/hora, precio, notas. Falta:
- Subida de fotos del resultado final
- Selección de productos usados (esmaltes) para descontar inventario
- Opción "Publicar en el muro de inspiración"

El problema raíz: las tablas `appointment_photos` y `appointment_usage` requieren `appointmentId`, pero los "servicios realizados" crean `service_purchases` con `appointmentId = null`.

## Solución
Crear tablas paralelas que referencien `service_purchases` directamente:
1. `service_purchase_photos` — fotos finales de servicios realizados
2. `service_purchase_usage` — uso de productos en servicios realizados

## Cambios

### 1. `src/db/schema.ts` — Dos tablas nuevas
```typescript
export const servicePurchasePhotos = sqliteTable("service_purchase_photos", {
  id: text("id").primaryKey(),
  purchaseId: text("purchase_id").notNull().references(() => servicePurchases.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  position: integer("position").notNull().default(0),
  kind: text("kind").notNull().default("final"), // solo 'final' para servicios realizados
  createdAt: integer("created_at"),
});

export const servicePurchaseUsage = sqliteTable("service_purchase_usage", {
  id: text("id").primaryKey(),
  purchaseId: text("purchase_id").notNull().references(() => servicePurchases.id, { onDelete: "cascade" }),
  inventoryItemId: text("inventory_item_id").notNull().references(() => inventoryItems.id),
  quantity: real("quantity").notNull().default(1),
}, (t) => [uniqueIndex("service_purchase_usage_unique_idx").on(t.purchaseId, t.inventoryItemId)]);
```

### 2. `src/lib/inventory.ts` — `recordServicePurchaseUsage()`
Función paralela a `recordUsage()` pero que escribe en `service_purchase_usage` y usa `refType='usage'` con `refId = purchaseId`.

### 3. `src/app/api/purchases/route.ts` — Extender POST
Aceptar campos opcionales: `finalPhotos` (string[]), `usage` ({inventoryItemId, quantity}[]), `shareToGallery` (boolean).
- Crear purchase
- Si `finalPhotos.length > 0`: insertar en `service_purchase_photos`
- Si `usage.length > 0`: insertar en `service_purchase_usage` + llamar `recordServicePurchaseUsage(purchaseId, usage, createdBy)`
- Si `shareToGallery`: ¿qué hacer? Las fotos de `service_purchase_photos` podrían aparecer en el muro público. Opcional: añadir campo `sharedToGallery` en `service_purchases` o en `service_purchase_photos`. Por ahora, guardar en metadata y decidir en la UI del muro.

### 4. `src/components/AddServiceDialog.tsx` — UI completa
Copiar la lógica de `CompleteAppointmentDialog`:
- Subida múltiple de fotos (input file + previews + borrado)
- Checkbox "Publicar en el muro de inspiración"
- Sección "Productos usados (esmaltes)" agrupados por categoría → subcategoría, con checkbox + stepper de cantidad
- En submit: enviar `finalPhotos`, `usage`, `shareToGallery` junto al resto

## Testing
- Verificar que al crear un "servicio realizado" con fotos y uso de productos:
  - Se crea fila en `service_purchases`
  - Fotos en `service_purchase_photos`
  - Uso en `service_purchase_usage`
  - Inventario: stock baja, `uses_consumed` y `totalUses` suben, `is_exhausted` se recalcula
  - Fotos aparecen en perfil del cliente / galería de producción
  - Kardex muestra movimiento `kind='out'` `ref_type='usage'` `ref_id=<purchaseId>`