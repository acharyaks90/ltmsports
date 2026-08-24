CREATE TABLE `coupons` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`discount_type` text NOT NULL,
	`discount_value` integer NOT NULL,
	`min_subtotal` integer DEFAULT 0 NOT NULL,
	`max_discount` integer,
	`starts_at` integer,
	`expires_at` integer,
	`max_redemptions` integer,
	`redemption_count` integer DEFAULT 0 NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	CONSTRAINT "coupons_discount_value_positive" CHECK("coupons"."discount_value" > 0),
	CONSTRAINT "coupons_discount_type_range" CHECK("coupons"."discount_type" != 'percent' OR "coupons"."discount_value" <= 100),
	CONSTRAINT "coupons_min_subtotal_nonnegative" CHECK("coupons"."min_subtotal" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `coupons_code_unique` ON `coupons` (`code`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_orders` (
	`id` text PRIMARY KEY NOT NULL,
	`public_token_hash` text NOT NULL,
	`session_id` text,
	`user_id` text,
	`order_number` text NOT NULL,
	`status` text DEFAULT 'confirmed' NOT NULL,
	`guest_name` text NOT NULL,
	`guest_email` text NOT NULL,
	`guest_phone` text NOT NULL,
	`address_line_1` text NOT NULL,
	`address_line_2` text DEFAULT '' NOT NULL,
	`city` text NOT NULL,
	`state` text NOT NULL,
	`postal_code` text NOT NULL,
	`subtotal` integer NOT NULL,
	`delivery` integer DEFAULT 0 NOT NULL,
	`coupon_code` text,
	`discount` integer DEFAULT 0 NOT NULL,
	`total` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `anonymous_sessions`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "orders_totals_nonnegative" CHECK("__new_orders"."subtotal" >= 0 AND "__new_orders"."delivery" >= 0 AND "__new_orders"."discount" >= 0 AND "__new_orders"."total" >= 0)
);
--> statement-breakpoint
INSERT INTO `__new_orders`("id", "public_token_hash", "session_id", "user_id", "order_number", "status", "guest_name", "guest_email", "guest_phone", "address_line_1", "address_line_2", "city", "state", "postal_code", "subtotal", "delivery", "coupon_code", "discount", "total", "created_at", "updated_at") SELECT "id", "public_token_hash", "session_id", "user_id", "order_number", "status", "guest_name", "guest_email", "guest_phone", "address_line_1", "address_line_2", "city", "state", "postal_code", "subtotal", "delivery", NULL, 0, "total", "created_at", "updated_at" FROM `orders`;--> statement-breakpoint
DROP TABLE `orders`;--> statement-breakpoint
ALTER TABLE `__new_orders` RENAME TO `orders`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `orders_public_token_unique` ON `orders` (`public_token_hash`);--> statement-breakpoint
CREATE UNIQUE INDEX `orders_number_unique` ON `orders` (`order_number`);--> statement-breakpoint
CREATE INDEX `orders_session_idx` ON `orders` (`session_id`);--> statement-breakpoint
CREATE INDEX `orders_user_idx` ON `orders` (`user_id`);--> statement-breakpoint
ALTER TABLE `carts` ADD `coupon_id` text REFERENCES coupons(id);