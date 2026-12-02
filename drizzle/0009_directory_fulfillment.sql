CREATE TABLE "directory_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"request_id" uuid,
	"product_id" uuid,
	"directory_slug" text,
	"directory_name" text NOT NULL,
	"directory_url" text NOT NULL,
	"reference_dr" integer,
	"status" text DEFAULT 'queued' NOT NULL,
	"live_url" text,
	"link_found" boolean,
	"link_followed" boolean,
	"verified_at" timestamp with time zone,
	"note" text DEFAULT '' NOT NULL,
	"submitted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "product_id" uuid;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "target_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "admin_summary" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "directory_submissions" ADD CONSTRAINT "directory_submissions_request_id_service_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."service_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "directory_submissions" ADD CONSTRAINT "directory_submissions_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "directory_submissions_user_idx" ON "directory_submissions" USING btree ("user_id","request_id");--> statement-breakpoint
CREATE INDEX "directory_submissions_request_idx" ON "directory_submissions" USING btree ("request_id");--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;