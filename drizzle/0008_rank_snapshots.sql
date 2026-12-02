ALTER TABLE "launches" ADD COLUMN "final_rank" integer;--> statement-breakpoint
ALTER TABLE "launches" ADD COLUMN "final_upvotes" integer;--> statement-breakpoint
ALTER TABLE "launches" ADD COLUMN "finalized_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "launches_week_finalized_idx" ON "launches" USING btree ("year","week","finalized_at");