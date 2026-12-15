ALTER TABLE "ticket_types" ADD COLUMN "supporter" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "hold_items" ADD COLUMN "supporter_amount" integer;