CREATE TABLE `appointment_questions` (
	`id` text PRIMARY KEY NOT NULL,
	`appointment_id` text NOT NULL,
	`text` text NOT NULL,
	`asked` integer DEFAULT false NOT NULL,
	`answer` text,
	`position` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`appointment_id`) REFERENCES `appointments`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `appointment_questions_appointment_idx` ON `appointment_questions` (`appointment_id`);--> statement-breakpoint
CREATE TABLE `appointment_symptoms` (
	`id` text PRIMARY KEY NOT NULL,
	`appointment_id` text,
	`text` text NOT NULL,
	`severity` text DEFAULT 'mild' NOT NULL,
	`started_on` text NOT NULL,
	`position` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`appointment_id`) REFERENCES `appointments`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `appointment_symptoms_appointment_idx` ON `appointment_symptoms` (`appointment_id`);--> statement-breakpoint
CREATE TABLE `appointments` (
	`id` text PRIMARY KEY NOT NULL,
	`doctor_name` text NOT NULL,
	`specialty` text,
	`location` text,
	`phone` text,
	`reason` text,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`notes` text,
	`visit_notes` text,
	`status` text DEFAULT 'upcoming' NOT NULL,
	`reminders_json` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `appointments_date_idx` ON `appointments` (`date`);