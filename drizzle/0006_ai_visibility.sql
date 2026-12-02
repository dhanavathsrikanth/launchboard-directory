CREATE TABLE "product_agent_daily" (
	"product_id" uuid NOT NULL,
	"day" text NOT NULL,
	"channel" text NOT NULL,
	"agent_family" text NOT NULL,
	"intent" text NOT NULL,
	"hits" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_agent_daily_product_id_day_channel_agent_family_intent_pk" PRIMARY KEY("product_id","day","channel","agent_family","intent")
);
--> statement-breakpoint
CREATE TABLE "product_agent_queries" (
	"product_id" uuid NOT NULL,
	"day" text NOT NULL,
	"channel" text NOT NULL,
	"query_norm" text NOT NULL,
	"hits" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "product_agent_queries_product_id_day_channel_query_norm_pk" PRIMARY KEY("product_id","day","channel","query_norm")
);
--> statement-breakpoint
CREATE TABLE "product_readiness_audits" (
	"product_id" uuid PRIMARY KEY NOT NULL,
	"listing_score" integer NOT NULL,
	"onsite_score" integer DEFAULT 0 NOT NULL,
	"total_score" integer NOT NULL,
	"breakdown" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"onsite_checks" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"audited_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "product_agent_daily" ADD CONSTRAINT "product_agent_daily_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_agent_queries" ADD CONSTRAINT "product_agent_queries_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_readiness_audits" ADD CONSTRAINT "product_readiness_audits_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_agent_daily_day_idx" ON "product_agent_daily" USING btree ("day");--> statement-breakpoint
CREATE INDEX "product_agent_queries_product_day_idx" ON "product_agent_queries" USING btree ("product_id","day");