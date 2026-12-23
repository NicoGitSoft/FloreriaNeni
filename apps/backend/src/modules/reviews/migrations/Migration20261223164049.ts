import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261223164049 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "neni_review" drop constraint if exists "neni_review_order_id_product_id_unique";`);
    this.addSql(`create table if not exists "neni_review" ("id" text not null, "order_id" text not null, "channel_id" text not null, "product_id" text not null, "product_title" text not null, "expires_at" timestamptz not null, "rating" integer null, "comment" text null, "status" text check ("status" in ('invited', 'pending', 'published', 'hidden')) not null default 'invited', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "neni_review_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_neni_review_deleted_at" ON "neni_review" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_neni_review_order_id_product_id_unique" ON "neni_review" ("order_id", "product_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_neni_review_channel_id_status_product_id" ON "neni_review" ("channel_id", "status", "product_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "neni_review" cascade;`);
  }

}
