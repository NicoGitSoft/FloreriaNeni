import { Migration } from "@medusajs/framework/mikro-orm/migrations"

// El disparador participa de la misma transacción PostgreSQL que el módulo Inventory.
// No hay una segunda escritura después del commit ni eventos de inventario en el navegador.
export class Migration20261230000100 extends Migration {
  override async up() {
    this.addSql(`
      create table if not exists neni_event (
        channel text not null, id uuid not null, session_id uuid not null, seq integer not null,
        occurred timestamptz not null, received timestamptz not null default clock_timestamp(),
        device text not null, source text not null, kind text not null, product text not null default '',
        detail jsonb not null, primary key(channel,id), unique(channel,session_id,seq)
      );
      create index if not exists neni_event_date on neni_event(channel,occurred);
      create index if not exists neni_event_product on neni_event(channel,product,occurred);
      create index if not exists neni_event_expire on neni_event(received);
      create table if not exists neni_daily (
        channel text not null, day date not null, device text not null, source text not null,
        product text not null, kind text not null, n bigint not null, delay_ms bigint not null,
        updated timestamptz default now(), primary key(channel,day,device,source,product,kind)
      );
      create index if not exists neni_daily_expire on neni_daily(day);
      create table if not exists neni_stock_log (
        operation text not null, level_id text not null, sku text not null,
        occurred timestamptz not null, action text not null, units numeric not null,
        amount numeric not null, unit_cost numeric, estimated boolean, balance numeric not null,
        lot text, preparation jsonb, legacy boolean not null default false,
        primary key (level_id,operation)
      );
      create index if not exists neni_stock_log_time on neni_stock_log(occurred,sku);
      create function neni_record_stock() returns trigger language plpgsql as $fn$
      declare
        entry jsonb := new.metadata #> '{taller,history,0}';
        op text := entry->>'operation';
      begin
        if op is null or op is not distinct from (old.metadata #>> '{taller,history,0,operation}') then
          return new;
        end if;
        if coalesce(old.metadata #>> '{taller,history,0,operation}', '') <> entry->>'previous'
           or old.stocked_quantity + (entry->>'delta')::numeric <> new.stocked_quantity then
          raise exception 'Cambio concurrente de inventario. Actualiza el taller.';
        end if;
        insert into neni_stock_log
          (operation,level_id,sku,occurred,action,units,amount,unit_cost,estimated,balance,lot,preparation)
        values (op,new.id,entry->>'sku',(entry->>'date')::timestamptz,entry->>'action',
          (entry->>'delta')::numeric,(entry->>'amount')::numeric,(entry->>'unitCost')::numeric,
          (entry->>'estimated')::boolean,new.stocked_quantity,entry->>'lot',entry->'preparation');
        return new;
      end $fn$;
      create function neni_install_stock_log() returns void language plpgsql as $fn$
      begin
        if to_regclass('inventory_level') is null then return; end if;
        if exists(select 1 from pg_trigger where tgname='neni_inventory_audit' and tgrelid='inventory_level'::regclass) then return; end if;
        lock table inventory_level in share row exclusive mode;
        if exists(select 1 from pg_trigger where tgname='neni_inventory_audit' and tgrelid='inventory_level'::regclass) then return; end if;
        create trigger neni_inventory_audit after update of metadata on inventory_level
          for each row execute function neni_record_stock();
        insert into neni_stock_log(operation,level_id,sku,occurred,action,units,amount,balance,legacy)
        select 'legacy-' || l.id || '-' || h.ord,l.id,i.sku,(h.record->>'date')::timestamptz,
          h.record->>'action',(h.record->>'delta')::numeric,(h.record->>'amount')::numeric,
          (h.record->>'balance')::numeric,true
        from inventory_level l join inventory_item i on i.id=l.inventory_item_id
        cross join lateral jsonb_array_elements(l.metadata #> '{taller,history}') with ordinality h(record,ord)
        where h.record->>'operation' is null and i.sku like 'NENI-TALLER-%' and i.metadata->>'neni_taller'='lab-1'
        on conflict do nothing;
      end $fn$;
      select neni_install_stock_log();
    `)
  }
  override async down() {
    // Un rollback conserva el libro de insumos y los datos de analítica.
    this.addSql(`
      drop trigger if exists neni_inventory_audit on inventory_level;
      drop function if exists neni_install_stock_log();
      drop function if exists neni_record_stock();
    `)
  }
}
