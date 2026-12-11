CREATE TABLE `service_purchase_photos` (
	`id` text PRIMARY KEY NOT NULL,
	`purchase_id` text NOT NULL,
	`url` text NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`kind` text DEFAULT 'final' NOT NULL,
	`created_at` integer,
	FOREIGN KEY (`purchase_id`) REFERENCES `service_purchases`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `service_purchase_usage` (
	`id` text PRIMARY KEY NOT NULL,
	`purchase_id` text NOT NULL,
	`inventory_item_id` text NOT NULL,
	`quantity` real DEFAULT 1 NOT NULL,
	FOREIGN KEY (`purchase_id`) REFERENCES `service_purchases`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`inventory_item_id`) REFERENCES `inventory_items`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `service_purchase_usage_unique_idx` ON `service_purchase_usage` (`purchase_id`,`inventory_item_id`);--> statement-breakpoint
ALTER TABLE `promotions` ADD `max_rewards_per_client` integer;--> statement-breakpoint
ALTER TABLE `promotions` ADD `code_prefix` text;--> statement-breakpoint
ALTER TABLE `promotions` ADD `code_max_uses` integer;--> statement-breakpoint
ALTER TABLE `promotions` ADD `code_max_uses_per_client` integer;--> statement-breakpoint
ALTER TABLE `promotions` ADD `code_expires_on` text;