ALTER TABLE "comment_images" ADD COLUMN "position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX "comment_images_comment_idx" ON "comment_images" USING btree ("comment_id");