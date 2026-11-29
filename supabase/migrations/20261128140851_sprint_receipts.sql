CREATE TABLE "sprint_receipts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspace_id" uuid NOT NULL,
	"sprint_id" uuid NOT NULL,
	"token" text NOT NULL,
	"receipt" jsonb NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "sprint_receipts_token_format" CHECK ("sprint_receipts"."token" ~ '^[A-Za-z0-9_-]{22,}$')
);
--> statement-breakpoint
ALTER TABLE "sprint_receipts" ADD CONSTRAINT "sprint_receipts_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sprint_receipts" ADD CONSTRAINT "sprint_receipts_sprint_id_sprints_id_fk" FOREIGN KEY ("sprint_id") REFERENCES "public"."sprints"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sprint_receipts" ADD CONSTRAINT "sprint_receipts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "sprint_receipts_token_key" ON "sprint_receipts" USING btree ("token");--> statement-breakpoint
CREATE UNIQUE INDEX "sprint_receipts_live_key" ON "sprint_receipts" USING btree ("sprint_id") WHERE "sprint_receipts"."revoked_at" is null;