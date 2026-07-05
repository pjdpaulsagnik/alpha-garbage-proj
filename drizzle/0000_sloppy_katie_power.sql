CREATE TABLE `garbage_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`image_path` text NOT NULL,
	`latitude` real NOT NULL,
	`longitude` real NOT NULL,
	`timestamp` text NOT NULL,
	`synced` integer DEFAULT false NOT NULL
);
