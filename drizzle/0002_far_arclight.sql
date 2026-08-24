ALTER TABLE `carts` ADD `user_id` text REFERENCES users(id);--> statement-breakpoint
CREATE INDEX `carts_user_status_idx` ON `carts` (`user_id`,`status`);--> statement-breakpoint
ALTER TABLE `orders` ADD `user_id` text REFERENCES users(id);--> statement-breakpoint
CREATE INDEX `orders_user_idx` ON `orders` (`user_id`);