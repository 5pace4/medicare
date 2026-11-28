CREATE TABLE `dose_events` (
	`id` text PRIMARY KEY NOT NULL,
	`schedule_id` text,
	`medication_id` text,
	`medication_name_snapshot` text NOT NULL,
	`dose_amount_snapshot` text NOT NULL,
	`scheduled_at` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`acted_at` integer,
	`snoozed_until` integer,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`schedule_id`) REFERENCES `schedules`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`medication_id`) REFERENCES `medications`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `dose_events_scheduled_idx` ON `dose_events` (`scheduled_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `dose_events_schedule_time_uq` ON `dose_events` (`schedule_id`,`scheduled_at`);--> statement-breakpoint
CREATE INDEX `dose_events_med_scheduled_idx` ON `dose_events` (`medication_id`,`scheduled_at`);--> statement-breakpoint
CREATE TABLE `medications` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`form` text DEFAULT 'tablet' NOT NULL,
	`strength_value` text,
	`strength_unit` text,
	`notes` text,
	`color` text,
	`stock_count` integer,
	`archived_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `notif_state` (
	`key` text PRIMARY KEY NOT NULL,
	`value_json` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `schedules` (
	`id` text PRIMARY KEY NOT NULL,
	`medication_id` text NOT NULL,
	`times_json` text NOT NULL,
	`repeat_type` text NOT NULL,
	`repeat_interval` integer DEFAULT 1 NOT NULL,
	`weekdays_json` text NOT NULL,
	`dose_amount` text DEFAULT '1' NOT NULL,
	`dose_unit` text,
	`meal_relation` text DEFAULT 'none' NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`medication_id`) REFERENCES `medications`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `schedules_medication_idx` ON `schedules` (`medication_id`);--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value_json` text NOT NULL
);
