CREATE TABLE "event_discounts" (
	"event_id" uuid NOT NULL,
	"code" text NOT NULL,
	"percent" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "event_discounts_event_id_code_pk" PRIMARY KEY("event_id","code"),
	CONSTRAINT "discount_percent_range" CHECK ("event_discounts"."percent" between 1 and 100)
);
--> statement-breakpoint
ALTER TABLE "holds" ADD COLUMN "discount_code" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "pass_kind" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "discount_code" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "discount_percent" integer;--> statement-breakpoint
ALTER TABLE "event_discounts" ADD CONSTRAINT "event_discounts_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;