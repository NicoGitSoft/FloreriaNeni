import { Migration } from "@medusajs/framework/mikro-orm/migrations"

// Costos totales de la línea, conciliados por el taller. Sin defaults monetarios.
export class Migration20261230000200 extends Migration {
  override async up() {
    this.addSql(`create table if not exists neni_line_cost(
      order_id text not null, item_id text not null, version integer not null,
      materials integer check(materials>=0), wrap integer check(wrap>=0),
      labor integer check(labor>=0), fee integer check(fee>=0), shipping integer check(shipping>=0),
      primary key(order_id,item_id,version)
    )`)
  }
  override async down() {
    // Conservar datos conciliados al volver a la versión anterior.
  }
}
