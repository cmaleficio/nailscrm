CREATE TABLE `client_rewards` (
	`id` text PRIMARY KEY NOT NULL,
	`client_id` text NOT NULL,
	`promotion_id` text NOT NULL,
	`cycle_index` integer NOT NULL,
	`discount_type` text NOT NULL,
	`discount_value` real NOT NULL,
	`max_discount_usd` real,
	`min_purchase_usd` real,
	`service_ids` text,
	`trigger_value` real,
	`earned_at` integer,
	`expires_at` integer,
	`voided_at` integer,
	`voided_by` text,
	`void_reason` text,
	FOREIGN KEY (`client_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`promotion_id`) REFERENCES `promotions`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`voided_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `client_rewards_unique_idx` ON `client_rewards` (`promotion_id`,`client_id`,`cycle_index`);--> statement-breakpoint
CREATE INDEX `client_rewards_client_idx` ON `client_rewards` (`client_id`);--> statement-breakpoint
CREATE INDEX `client_rewards_promotion_idx` ON `client_rewards` (`promotion_id`);--> statement-breakpoint
CREATE TABLE `promotion_codes` (
	`id` text PRIMARY KEY NOT NULL,
	`promotion_id` text NOT NULL,
	`code` text NOT NULL,
	`client_id` text,
	`max_uses` integer,
	`max_uses_per_client` integer DEFAULT 1,
	`expires_on` text,
	`is_active` integer DEFAULT 1,
	`note` text,
	`created_by` text,
	`created_at` integer,
	FOREIGN KEY (`promotion_id`) REFERENCES `promotions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`client_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `promotion_codes_code_unique` ON `promotion_codes` (`code`);--> statement-breakpoint
CREATE INDEX `promotion_codes_promotion_idx` ON `promotion_codes` (`promotion_id`);--> statement-breakpoint
CREATE INDEX `promotion_codes_client_idx` ON `promotion_codes` (`client_id`);--> statement-breakpoint
CREATE TABLE `promotion_redemptions` (
	`id` text PRIMARY KEY NOT NULL,
	`promotion_id` text NOT NULL,
	`source` text NOT NULL,
	`code_id` text,
	`reward_id` text,
	`client_id` text NOT NULL,
	`appointment_id` text,
	`purchase_id` text NOT NULL,
	`list_price_usd` real NOT NULL,
	`discount_usd` real NOT NULL,
	`created_by` text,
	`created_at` integer,
	FOREIGN KEY (`promotion_id`) REFERENCES `promotions`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`code_id`) REFERENCES `promotion_codes`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`reward_id`) REFERENCES `client_rewards`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`client_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`appointment_id`) REFERENCES `appointments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`purchase_id`) REFERENCES `service_purchases`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `promotion_redemptions_unique_idx` ON `promotion_redemptions` (`purchase_id`,`promotion_id`);--> statement-breakpoint
CREATE INDEX `promotion_redemptions_client_idx` ON `promotion_redemptions` (`client_id`);--> statement-breakpoint
CREATE INDEX `promotion_redemptions_promotion_idx` ON `promotion_redemptions` (`promotion_id`);--> statement-breakpoint
CREATE INDEX `promotion_redemptions_code_idx` ON `promotion_redemptions` (`code_id`);--> statement-breakpoint
CREATE INDEX `promotion_redemptions_reward_idx` ON `promotion_redemptions` (`reward_id`);--> statement-breakpoint
CREATE TABLE `promotion_services` (
	`promotion_id` text NOT NULL,
	`service_id` text NOT NULL,
	PRIMARY KEY(`promotion_id`, `service_id`),
	FOREIGN KEY (`promotion_id`) REFERENCES `promotions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `promotions` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`kind` text NOT NULL,
	`discount_type` text NOT NULL,
	`discount_value` real NOT NULL,
	`max_discount_usd` real,
	`min_purchase_usd` real,
	`starts_on` text,
	`ends_on` text,
	`weekdays` text,
	`threshold` real,
	`count_history` integer DEFAULT 0,
	`reward_valid_days` integer,
	`service_scope` text DEFAULT 'all' NOT NULL,
	`stackable` integer DEFAULT 0,
	`priority` integer DEFAULT 0,
	`is_active` integer DEFAULT 1,
	`created_by` text,
	`created_at` integer,
	`updated_at` integer,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `promotions_kind_idx` ON `promotions` (`kind`);--> statement-breakpoint
ALTER TABLE `appointments` ADD `review_status` text;--> statement-breakpoint
ALTER TABLE `payments` ADD `covered_purchase_ids` text;--> statement-breakpoint
ALTER TABLE `service_purchases` ADD `list_price` real;--> statement-breakpoint
ALTER TABLE `service_purchases` ADD `discount_usd` real DEFAULT 0 NOT NULL;