import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261230000300 extends Migration {
  override async up() {
    this.addSql(`create table if not exists neni_digest (
      channel text not null, day date not null, state text not null check (state in ('pending','sent','failed')),
      updated timestamptz not null default now(), primary key(channel, day)
    )`)
  }
  override async down() {
    // Conservar marcas de envío para no duplicar avisos al volver a migrar.
  }
}
