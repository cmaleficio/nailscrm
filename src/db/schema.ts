import { sqliteTable, text, integer, real, primaryKey, index, uniqueIndex } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").unique().notNull(),
  emailVerified: integer("emailVerified", { mode: "timestamp_ms" }),
  image: text("image"),
  phone: text("phone"),
  address: text("address"),
  passwordHash: text("password_hash"),
  googleId: text("google_id"),
  techNotes: text("tech_notes"),
  totalVisits: integer("total_visits").default(0),
  totalRevenue: real("total_revenue").default(0),
  role: text("role").notNull().default("client"),
  permissions: text("permissions"),
  lockedAt: integer("locked_at"),
  lockedReason: text("locked_reason"),
  createdAt: integer("created_at"),
});

export const accounts = sqliteTable("account", {
  userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").$type<"oauth" | "oidc" | "email">().notNull(),
  provider: text("provider").notNull(),
  providerAccountId: text("providerAccountId").notNull(),
  refresh_token: text("refresh_token"),
  access_token: text("access_token"),
  expires_at: integer("expires_at"),
  token_type: text("token_type"),
  scope: text("scope"),
  id_token: text("id_token"),
  session_state: text("session_state"),
}, (account) => ({
  compositePk: primaryKey({ columns: [account.provider, account.providerAccountId] }),
}));

export const sessions = sqliteTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
});

export const verificationTokens = sqliteTable("verificationToken", {
  identifier: text("identifier").notNull(),
  token: text("token").notNull(),
  expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
}, (vt) => ({
  compositePk: primaryKey({ columns: [vt.identifier, vt.token] }),
}));

export const services = sqliteTable("services", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  price: real("price").notNull(),
  durationMins: integer("duration_mins").notNull(),
  isActive: integer("is_active").default(1),
  isGroup: integer("is_group").notNull().default(0),
  isComplementary: integer("is_complementary").notNull().default(0),
});

export const appointments = sqliteTable(
  "appointments",
  {
    id: text("id").primaryKey(),
    clientId: text("client_id").notNull().references(() => users.id),
    serviceId: text("service_id").notNull().references(() => services.id),
    startTime: integer("start_time"),
    endTime: integer("end_time"),
    status: text("status").default("pending"),
    referencePhotoUrl: text("reference_photo_url"),
    finalPhotoUrl: text("final_photo_url"),
    sharedToGallery: integer("shared_to_gallery").default(0),
    reviewRating: integer("review_rating"),
    reviewText: text("review_text"),
    /**
     * Estado de moderación de la reseña: 'pending' (recién enviada por la
     * clienta), 'approved' (visible en el muro público y /reviews) o
     * 'rejected' (ocultada por el admin). La columna `is_approved` (0/1) que
     * existió antes se quedó corta: no distinguía pendiente de rechazada.
     * El ALTER la dejó en la base de datos como columna huérfana; ya no se
     * lee ni se escribe.
     */
    reviewStatus: text("review_status"),
    googleEventIdClient: text("google_event_id_client"),
    googleEventIdAdmin: text("google_event_id_admin"),
    createdAt: integer("created_at"),
  },
  (t) => [
    index("appointments_client_id_idx").on(t.clientId),
    index("appointments_start_time_idx").on(t.startTime),
  ]
);

export const appointmentPhotos = sqliteTable("appointment_photos", {
  id: text("id").primaryKey(),
  appointmentId: text("appointment_id").notNull().references(() => appointments.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  position: integer("position").notNull().default(0),
  createdAt: integer("created_at"),
  kind: text("kind").notNull().default("reference"),
});

export const servicePhotos = sqliteTable("service_photos", {
  id: text("id").primaryKey(),
  serviceId: text("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  position: integer("position").notNull().default(0),
  createdAt: integer("created_at"),
});

export const galleryPhotos = sqliteTable("gallery_photos", {
  id: text("id").primaryKey(),
  url: text("url").notNull(),
  serviceId: text("service_id").references(() => services.id),
  caption: text("caption"),
  position: integer("position").notNull().default(0),
  createdBy: text("created_by").references(() => users.id),
  createdAt: integer("created_at"),
});

export const servicePurchases = sqliteTable("service_purchases", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  appointmentId: text("appointment_id").references(() => appointments.id, { onDelete: "cascade" }),
  serviceId: text("service_id").references(() => services.id),
  serviceName: text("service_name").notNull(),
  serviceDescription: text("service_description"),
  servicePrice: real("service_price").notNull(),
  listPrice: real("list_price"),
  discountUsd: real("discount_usd").notNull().default(0),
  serviceDurationMins: integer("service_duration_mins").notNull(),
  isPrimary: integer("is_primary").notNull().default(1),
  financialStatus: text("financial_status")
    .$type<"pending" | "partial" | "paid" | "void">()
    .notNull()
    .default("pending"),
  completionDate: integer("completion_date"),
  createdAt: integer("created_at"),
}, (t) => [
  index("service_purchases_user_idx").on(t.userId),
  index("service_purchases_appointment_idx").on(t.appointmentId),
]);

export const waitlist = sqliteTable("waitlist", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull().references(() => users.id),
  preferredDate: integer("preferred_date"),
  notified: integer("notified").default(0),
  createdAt: integer("created_at"),
});

export const blockouts = sqliteTable("blockouts", {
  id: text("id").primaryKey(),
  startTime: integer("start_time"),
  endTime: integer("end_time"),
  reason: text("reason"),
});

export const workingHours = sqliteTable("working_hours", {
  dayOfWeek: integer("day_of_week").primaryKey(),
  isOpen: integer("is_open").notNull().default(1),
  startTime: text("start_time").notNull().default("09:00"),
  endTime: text("end_time").notNull().default("18:00"),
});

export const payments = sqliteTable(
  "payments",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    appointmentId: text("appointment_id").references(() => appointments.id, {
      onDelete: "set null",
    }),
    amountUsd: real("amount_usd").notNull(),
    currency: text("currency").$type<"USD" | "VES">().notNull().default("USD"),
    amountVes: real("amount_ves"),
    rate: real("rate"),
    reference: text("reference"),
    photoUrl: text("photo_url"),
    paidAt: integer("paid_at"),
    notes: text("notes"),
    coveredPurchaseIds: text("covered_purchase_ids"),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    createdAt: integer("created_at"),
  },
  (t) => [
    index("payments_user_idx").on(t.userId),
    index("payments_appointment_idx").on(t.appointmentId),
  ]
);

export const paymentAllocations = sqliteTable(
  "payment_allocations",
  {
    id: text("id").primaryKey(),
    paymentId: text("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "cascade" }),
    purchaseId: text("purchase_id")
      .notNull()
      .references(() => servicePurchases.id, { onDelete: "cascade" }),
    amountUsd: real("amount_usd").notNull(),
    createdAt: integer("created_at"),
  },
  (t) => [
    uniqueIndex("payment_allocations_unique").on(t.paymentId, t.purchaseId),
    index("payment_allocations_purchase_idx").on(t.purchaseId),
  ]
);

export const exchangeRates = sqliteTable("exchange_rates", {
  id: text("id").primaryKey(),
  date: text("date").unique().notNull(),
  rate: real("rate").notNull(),
  source: text("source").$type<"bcv" | "manual">().notNull().default("bcv"),
  createdAt: integer("created_at"),
});

export const suppliers = sqliteTable("suppliers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  notes: text("notes"),
  createdAt: integer("created_at"),
});

export const expenseCategories = sqliteTable("expense_categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  isActive: integer("is_active").notNull().default(1),
  createdAt: integer("created_at"),
});

export const bankAccounts = sqliteTable("bank_accounts", {
  id: text("id").primaryKey(),
  bankName: text("bank_name").notNull(),
  accountType: text("account_type").$type<"savings" | "checking" | "cash">().notNull().default("savings"),
  accountNumber: text("account_number"),
  currency: text("currency").$type<"USD" | "VES">().notNull().default("USD"),
  isActive: integer("is_active").notNull().default(1),
  notes: text("notes"),
  createdAt: integer("created_at"),
});

export const inventoryItems = sqliteTable("inventory_items", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  unit: text("unit").notNull().default("unidad"),
  stock: real("stock").notNull().default(0),
  avgCost: real("avg_cost").notNull().default(0),
  minStock: real("min_stock").notNull().default(0),
  isActive: integer("is_active").notNull().default(1),
  notes: text("notes"),
  barcode: text("barcode"),
  photoUrl: text("photo_url"),
  category: text("category"),
  subcategory: text("subcategory"),
  maxUses: integer("max_uses"),
  usesConsumed: integer("uses_consumed").notNull().default(0),
  totalUses: integer("total_uses").notNull().default(0),
  isExhausted: integer("is_exhausted").notNull().default(0),
  createdAt: integer("created_at"),
});

export const inventoryMovements = sqliteTable(
  "inventory_movements",
  {
    id: text("id").primaryKey(),
    inventoryItemId: text("inventory_item_id").notNull().references(() => inventoryItems.id),
    kind: text("kind").$type<"in" | "out" | "adjust" | "cost_adjust">().notNull(),
    quantity: real("quantity").notNull(),
    unitCostUsd: real("unit_cost_usd"),
    refType: text("ref_type").$type<"bill" | "manual" | "usage">().notNull().default("manual"),
    refId: text("ref_id"),
    notes: text("notes"),
    createdBy: text("created_by").notNull().references(() => users.id),
    createdAt: integer("created_at"),
  },
  (t) => [index("inventory_movements_item_idx").on(t.inventoryItemId)]
);

export const bills = sqliteTable(
  "bills",
  {
    id: text("id").primaryKey(),
    supplierId: text("supplier_id").references(() => suppliers.id),
    categoryId: text("category_id").references(() => expenseCategories.id),
    invoiceNumber: text("invoice_number"),
    type: text("type").$type<"inventory" | "fixed">().notNull().default("inventory"),
    billDate: integer("bill_date"),
    dueDate: integer("due_date"),
    currency: text("currency").$type<"USD" | "VES">().notNull().default("USD"),
    amountVes: real("amount_ves"),
    rate: real("rate"),
    totalUsd: real("total_usd").notNull(),
    status: text("status").$type<"pending" | "partial" | "paid">().notNull().default("pending"),
    notes: text("notes"),
    createdBy: text("created_by").notNull().references(() => users.id),
    createdAt: integer("created_at"),
  },
  (t) => [
    index("bills_bill_date_idx").on(t.billDate),
    index("bills_status_idx").on(t.status),
    index("bills_supplier_idx").on(t.supplierId),
  ]
);

export const billItems = sqliteTable(
  "bill_items",
  {
    id: text("id").primaryKey(),
    billId: text("bill_id").notNull().references(() => bills.id, { onDelete: "cascade" }),
    inventoryItemId: text("inventory_item_id").references(() => inventoryItems.id),
    description: text("description"),
    quantity: real("quantity").notNull(),
    unitCostUsd: real("unit_cost_usd").notNull(),
    totalUsd: real("total_usd").notNull(),
  },
  (t) => [index("bill_items_bill_idx").on(t.billId)]
);

export const supplierPayments = sqliteTable(
  "supplier_payments",
  {
    id: text("id").primaryKey(),
    billId: text("bill_id").notNull().references(() => bills.id),
    bankAccountId: text("bank_account_id").references(() => bankAccounts.id),
    amountUsd: real("amount_usd").notNull(),
    currency: text("currency").$type<"USD" | "VES">().notNull().default("USD"),
    amountVes: real("amount_ves"),
    rate: real("rate"),
    paymentDate: integer("payment_date"),
    reference: text("reference"),
    photoUrl: text("photo_url"),
    notes: text("notes"),
    createdBy: text("created_by").notNull().references(() => users.id),
    createdAt: integer("created_at"),
  },
  (t) => [index("supplier_payments_bill_idx").on(t.billId)]
);

export const serviceProducts = sqliteTable(
  "service_products",
  {
    id: text("id").primaryKey(),
    serviceId: text("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
    inventoryItemId: text("inventory_item_id").notNull().references(() => inventoryItems.id),
    quantityPerService: real("quantity_per_service").notNull(),
  },
  (t) => [uniqueIndex("service_products_unique_idx").on(t.serviceId, t.inventoryItemId)]
);

export const cancelledAppointments = sqliteTable(
  "cancelled_appointments",
  {
    id: text("id").primaryKey(),
    appointmentId: text("appointment_id"),
    clientId: text("client_id").notNull().references(() => users.id),
    serviceId: text("service_id").references(() => services.id),
    serviceName: text("service_name").notNull(),
    servicePrice: real("service_price").notNull().default(0),
    serviceItems: text("service_items"),
    startTime: integer("start_time"),
    endTime: integer("end_time"),
    referencePhotoUrls: text("reference_photo_urls"),
    cancelledBy: text("cancelled_by").notNull().references(() => users.id),
    cancelledAt: integer("cancelled_at").notNull(),
    reason: text("reason"),
  },
  (t) => [
    index("cancelled_appointments_client_idx").on(t.clientId),
    index("cancelled_appointments_cancelled_at_idx").on(t.cancelledAt),
  ]
);

export const paymentReceipts = sqliteTable(
  "payment_receipts",
  {
    id: text("id").primaryKey(),
    clientId: text("client_id").notNull().references(() => users.id),
    appointmentId: text("appointment_id").references(() => appointments.id),
    amountVes: real("amount_ves").notNull(),
    rate: real("rate").notNull(),
    amountUsd: real("amount_usd").notNull(),
    photoUrl: text("photo_url").notNull(),
    status: text("status").$type<"pending" | "approved" | "rejected">().notNull().default("pending"),
    reviewedBy: text("reviewed_by").references(() => users.id),
    reviewedAt: integer("reviewed_at"),
    reviewNotes: text("review_notes"),
    paymentId: text("payment_id").references(() => payments.id),
    createdAt: integer("created_at"),
  },
  (t) => [
    index("payment_receipts_client_idx").on(t.clientId),
    index("payment_receipts_status_idx").on(t.status),
  ]
);

export const brandSettings = sqliteTable("brand_settings", {
  key: text("key").primaryKey(),
  value: text("value"),
});

export const appointmentUsage = sqliteTable(
  "appointment_usage",
  {
    id: text("id").primaryKey(),
  appointmentId: text("appointment_id").references(() => appointments.id, { onDelete: "cascade" }),
    inventoryItemId: text("inventory_item_id").notNull().references(() => inventoryItems.id),
    quantity: real("quantity").notNull().default(1),
  },
  (t) => [uniqueIndex("appointment_usage_unique_idx").on(t.appointmentId, t.inventoryItemId)]
);

export const servicePurchasePhotos = sqliteTable("service_purchase_photos", {
  id: text("id").primaryKey(),
  purchaseId: text("purchase_id").notNull().references(() => servicePurchases.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  position: integer("position").notNull().default(0),
  kind: text("kind").notNull().default("final"),
  createdAt: integer("created_at"),
});

export const servicePurchaseUsage = sqliteTable(
  "service_purchase_usage",
  {
    id: text("id").primaryKey(),
    purchaseId: text("purchase_id").notNull().references(() => servicePurchases.id, { onDelete: "cascade" }),
    inventoryItemId: text("inventory_item_id").notNull().references(() => inventoryItems.id),
    quantity: real("quantity").notNull().default(1),
  },
  (t) => [uniqueIndex("service_purchase_usage_unique_idx").on(t.purchaseId, t.inventoryItemId)]
);

export const courseEnrollments = sqliteTable(
  "course_enrollments",
  {
    id: text("id").primaryKey(),
    appointmentId: text("appointment_id")
      .notNull()
      .references(() => appointments.id, { onDelete: "cascade" }),
    clientId: text("client_id").notNull().references(() => users.id),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    uniqueIndex("course_enrollments_unique_idx").on(t.appointmentId, t.clientId),
    index("course_enrollments_client_idx").on(t.clientId),
  ]
);

export const legalSettings = sqliteTable("legal_settings", {
  key: text("key").primaryKey(),
  companyName: text("company_name").notNull(),
  siteUrl: text("site_url").notNull(),
  effectiveDate: text("effective_date").notNull(),
  country: text("country").notNull(),
  governingLaw: text("governing_law").notNull(),
  contactEmail: text("contact_email").notNull(),
  contactPhone: text("contact_phone"),
  contactUrl: text("contact_url"),
  contactAddress: text("contact_address").notNull(),
  content: text("content"),
  updatedAt: integer("updated_at").notNull(),
  updatedBy: text("updated_by").references(() => users.id),
});

export const navItems = sqliteTable("nav_items", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  href: text("href").notNull(),
  position: integer("position").notNull().default(0),
  isActive: integer("is_active").notNull().default(1),
  openInNewTab: integer("open_in_new_tab").notNull().default(0),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

/**
 * Snippet de etiquetas de analÃ­tica que se inyecta en las pÃ¡ginas pÃºblicas.
 * Singleton con key = "head". Solo lo edita el superadmin porque es inyecciÃ³n
 * de JS arbitrario (ver src/lib/tracking-tags.ts).
 */
export const trackingTags = sqliteTable("tracking_tags", {
  key: text("key").primaryKey(),
  snippet: text("snippet").notNull().default(""),
  isEnabled: integer("is_enabled").notNull().default(1),
  updatedAt: integer("updated_at").notNull(),
  updatedBy: text("updated_by").references(() => users.id),
});

/**
 * Ajustes globales del salÃ³n (clave/valor). Singleton por clave:
 * hoy solo "detectDuplicateClients" (Â¿Ya eres cliente? en el
 * registro con Google). Ver src/lib/app-settings.ts.
 */
export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at").notNull(),
  updatedBy: text("updated_by").references(() => users.id),
});

export const riscEvents = sqliteTable("risc_events", {
  jti: text("jti").primaryKey(),
  eventType: text("event_type").notNull(),
  subjectSub: text("subject_sub"),
  receivedAt: integer("received_at").notNull(),
});

export const activityLogs = sqliteTable(
  "activity_logs",
  {
    id: text("id").primaryKey(),
    actorId: text("actor_id").references(() => users.id),
    actorName: text("actor_name"),
    entity: text("entity").notNull(),
    action: text("action").notNull(),
    entityId: text("entity_id"),
    label: text("label").notNull(),
    metadata: text("metadata"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [
    index("activity_logs_created_at_idx").on(t.createdAt),
    index("activity_logs_actor_idx").on(t.actorId),
    index("activity_logs_entity_idx").on(t.entity),
  ]
);

export const backupSettings = sqliteTable("backup_settings", {
  key: text("key").primaryKey(),
  enabled: integer("enabled").notNull().default(0),
  frequency: text("frequency").notNull().default("daily"),
  hour: integer("hour").notNull().default(21),
  minute: integer("minute").notNull().default(0),
  dayOfWeek: integer("day_of_week"),
  dayOfMonth: integer("day_of_month"),
  driveScope: text("drive_scope").notNull().default("db"),
  rcloneRemote: text("rclone_remote").default(""),
  driveFolder: text("drive_folder").default(""),
  lastRunAt: integer("last_run_at"),
  lastStatus: text("last_status"),
  lastRunId: text("last_run_id"),
  updatedAt: integer("updated_at").notNull(),
  updatedBy: text("updated_by").references(() => users.id),
  notifyOnFailure: integer("notify_on_failure").default(0),
});

export const backupRuns = sqliteTable("backup_runs", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  frequency: text("frequency"),
  driveScope: text("drive_scope"),
  status: text("status").notNull(),
  startedAt: integer("started_at").notNull(),
  finishedAt: integer("finished_at"),
  backupPath: text("backup_path"),
  dbZipPath: text("db_zip_path"),
  dbSizeBytes: integer("db_size_bytes"),
  publicSizeBytes: integer("public_size_bytes"),
  privateSizeBytes: integer("private_size_bytes"),
  driveUploaded: integer("drive_uploaded").default(0),
  drivePath: text("drive_path"),
  error: text("error"),
  durationMs: integer("duration_ms"),
  triggeredBy: text("triggered_by").references(() => users.id),
});

/**
 * Promociones y descuentos
 */
export const promotions = sqliteTable(
  "promotions",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    kind: text("kind")
      .$type<"date" | "code" | "loyalty_visits" | "loyalty_spend">()
      .notNull(),
    discountType: text("discount_type").$type<"percent" | "fixed">().notNull(),
    discountValue: real("discount_value").notNull(),
    maxDiscountUsd: real("max_discount_usd"),
    minPurchaseUsd: real("min_purchase_usd"),
    startsOn: text("starts_on"),
    endsOn: text("ends_on"),
    weekdays: text("weekdays"),
    // threshold sirve para los dos tipos de lealtad: visits (entero) y spend (real)
    threshold: real("threshold"),
    countHistory: integer("count_history").default(0),
    rewardValidDays: integer("reward_valid_days"),
    maxRewardsPerClient: integer("max_rewards_per_client"),
    // Campos para tipo 'code'
    codePrefix: text("code_prefix"),
    codeMaxUses: integer("code_max_uses"),
    codeMaxUsesPerClient: integer("code_max_uses_per_client"),
    codeExpiresOn: text("code_expires_on"),
    serviceScope: text("service_scope").notNull().default("all"),
    stackable: integer("stackable").default(0),
    priority: integer("priority").default(0),
    isActive: integer("is_active").default(1),
    createdBy: text("created_by").references(() => users.id),
    createdAt: integer("created_at"),
    updatedAt: integer("updated_at"),
  },
  (t) => [index("promotions_kind_idx").on(t.kind)]
);

export const promotionServices = sqliteTable(
  "promotion_services",
  {
    promotionId: text("promotion_id")
      .notNull()
      .references(() => promotions.id, { onDelete: "cascade" }),
    serviceId: text("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.promotionId, t.serviceId] })]
);

export const promotionCodes = sqliteTable(
  "promotion_codes",
  {
    id: text("id").primaryKey(),
    promotionId: text("promotion_id")
      .notNull()
      .references(() => promotions.id, { onDelete: "cascade" }),
    code: text("code").notNull().unique(),
    clientId: text("client_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    maxUses: integer("max_uses"),
    maxUsesPerClient: integer("max_uses_per_client").default(1),
    expiresOn: text("expires_on"),
    isActive: integer("is_active").default(1),
    note: text("note"),
    createdBy: text("created_by").references(() => users.id),
    createdAt: integer("created_at"),
  },
  (t) => [
    index("promotion_codes_promotion_idx").on(t.promotionId),
    index("promotion_codes_client_idx").on(t.clientId),
  ]
);

export const clientRewards = sqliteTable(
  "client_rewards",
  {
    id: text("id").primaryKey(),
    clientId: text("client_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    promotionId: text("promotion_id")
      .notNull()
      .references(() => promotions.id, { onDelete: "restrict" }),
    cycleIndex: integer("cycle_index").notNull(),
    discountType: text("discount_type").$type<"percent" | "fixed">().notNull(),
    discountValue: real("discount_value").notNull(),
    maxDiscountUsd: real("max_discount_usd"),
    minPurchaseUsd: real("min_purchase_usd"),
    serviceIds: text("service_ids"),
    triggerValue: real("trigger_value"),
    earnedAt: integer("earned_at"),
    expiresAt: integer("expires_at"),
    voidedAt: integer("voided_at"),
    voidedBy: text("voided_by").references(() => users.id),
    voidReason: text("void_reason"),
  },
  (t) => [
    uniqueIndex("client_rewards_unique_idx").on(
      t.promotionId,
      t.clientId,
      t.cycleIndex
    ),
    index("client_rewards_client_idx").on(t.clientId),
    index("client_rewards_promotion_idx").on(t.promotionId),
  ]
);

export const promotionRedemptions = sqliteTable(
  "promotion_redemptions",
  {
    id: text("id").primaryKey(),
    promotionId: text("promotion_id")
      .notNull()
      .references(() => promotions.id, { onDelete: "restrict" }),
    source: text("source").$type<"date" | "code" | "reward">().notNull(),
    codeId: text("code_id").references(() => promotionCodes.id, {
      onDelete: "restrict",
    }),
    rewardId: text("reward_id").references(() => clientRewards.id, {
      onDelete: "restrict",
    }),
    clientId: text("client_id")
      .notNull()
      .references(() => users.id),
    appointmentId: text("appointment_id").references(() => appointments.id, {
      onDelete: "cascade",
    }),
    purchaseId: text("purchase_id")
      .notNull()
      .references(() => servicePurchases.id, { onDelete: "cascade" }),
    listPriceUsd: real("list_price_usd").notNull(),
    discountUsd: real("discount_usd").notNull(),
    createdBy: text("created_by").references(() => users.id),
    createdAt: integer("created_at"),
  },
  (t) => [
    uniqueIndex("promotion_redemptions_unique_idx").on(
      t.purchaseId,
      t.promotionId
    ),
    index("promotion_redemptions_client_idx").on(t.clientId),
    index("promotion_redemptions_promotion_idx").on(t.promotionId),
    index("promotion_redemptions_code_idx").on(t.codeId),
    index("promotion_redemptions_reward_idx").on(t.rewardId),
  ]
);
