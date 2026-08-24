ALTER TABLE `orders` ADD `payment_provider` text DEFAULT 'razorpay' NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `payment_status` text DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD `razorpay_order_id` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `razorpay_payment_id` text;--> statement-breakpoint
ALTER TABLE `orders` ADD `razorpay_signature` text;