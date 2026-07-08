ALTER TABLE `garbage_reports` ADD `tracking_id` text;--> statement-breakpoint
ALTER TABLE `garbage_reports` ADD `category` text DEFAULT 'Other' NOT NULL;--> statement-breakpoint
ALTER TABLE `garbage_reports` ADD `description` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `garbage_reports` ADD `status` text DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE `garbage_reports` ADD `ai_category` text;--> statement-breakpoint
ALTER TABLE `garbage_reports` ADD `ai_confidence` real;--> statement-breakpoint
ALTER TABLE `garbage_reports` ADD `ai_severity` text;--> statement-breakpoint
ALTER TABLE `garbage_reports` ADD `impact_message` text;
