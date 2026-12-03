ALTER TABLE `dose_events` ADD `kind_snapshot` text DEFAULT 'medicine' NOT NULL;--> statement-breakpoint
ALTER TABLE `medications` ADD `kind` text DEFAULT 'medicine' NOT NULL;