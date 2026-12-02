CREATE TABLE "product_compare_daily" (
	"product_id" uuid NOT NULL,
	"rival_id" uuid NOT NULL,
	"day" text NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"clicks" integer DEFAULT 0 NOT NULL,
	"rival_clicks" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "product_compare_daily_product_id_rival_id_day_pk" PRIMARY KEY("product_id","rival_id","day")
);
--> statement-breakpoint
CREATE TABLE "product_surface_daily" (
	"product_id" uuid NOT NULL,
	"day" text NOT NULL,
	"kind" text NOT NULL,
	"surface" text NOT NULL,
	"context" text DEFAULT '' NOT NULL,
	"hits" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "product_surface_daily_product_id_day_kind_surface_context_pk" PRIMARY KEY("product_id","day","kind","surface","context")
);
--> statement-breakpoint
ALTER TABLE "product_compare_daily" ADD CONSTRAINT "product_compare_daily_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_compare_daily" ADD CONSTRAINT "product_compare_daily_rival_id_products_id_fk" FOREIGN KEY ("rival_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_surface_daily" ADD CONSTRAINT "product_surface_daily_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_compare_daily_product_day_idx" ON "product_compare_daily" USING btree ("product_id","day");--> statement-breakpoint
CREATE INDEX "product_surface_daily_product_day_idx" ON "product_surface_daily" USING btree ("product_id","day");