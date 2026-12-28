CREATE TABLE `workout_points` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`workout_id` text NOT NULL,
	`t` integer NOT NULL,
	`lat` real NOT NULL,
	`lon` real NOT NULL,
	`accuracy` real,
	`altitude` real,
	FOREIGN KEY (`workout_id`) REFERENCES `workouts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `workout_points_workout_idx` ON `workout_points` (`workout_id`,`t`);--> statement-breakpoint
CREATE TABLE `workouts` (
	`id` text PRIMARY KEY NOT NULL,
	`sport` text NOT NULL,
	`status` text DEFAULT 'recording' NOT NULL,
	`started_at` integer NOT NULL,
	`ended_at` integer,
	`paused_ms` integer DEFAULT 0 NOT NULL,
	`paused_at` integer,
	`distance_m` integer DEFAULT 0 NOT NULL,
	`moving_ms` integer DEFAULT 0 NOT NULL,
	`ascent_m` integer DEFAULT 0 NOT NULL,
	`note` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `workouts_started_idx` ON `workouts` (`started_at`);