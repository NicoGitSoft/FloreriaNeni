import type { MedusaContainer } from "@medusajs/framework/types"
import { connect, enabled, live, settings, type DB } from "./events"
import { navigation } from "./behavior"
import { sales, carts } from "./sales"
import { previous, dayShift, type Range } from "./period"
import { readStock } from "../production/inventario"
import { sku } from "../production/recetario"
import { produce, summary } from "../production/produccion"

// El módulo actual de insumos se autodefine como lab-1. Nunca mezclarlo con datos de venta.
async function workshop(scope: MedusaContainer, db: DB, period: Range, today: string, product?: string) {
  if (live()) return null
  const snapshot = await readStock(scope)
  if (!snapshot) return null
  const { rows } = await db.raw(
    `select sku,action,count(*) n,sum(amount) amount,sum(abs(units)) units,
    bool_or(legacy) legacy, bool_or(estimated is not false) estimated
    from neni_stock_log where ${period.sql("occurred")} group by sku,action`,
    period.params,
  )
  const items = snapshot.records.map(({ material: m }) => {
    const history = rows.filter((r) => r.sku === sku(m.key))
    const lost = history.find((r) => r.action === "waste")
    const received = history.find((r) => r.action === "receive")
    const used = history.find((r) => r.action === "make")
    const free = Math.max(0, m.stock - m.reserved)
    return {
      name: m.name,
      unit: m.unit,
      stock: m.stock,
      free,
      pack: m.pack,
      loss: m.loss,
      used: Number(used?.units ?? 0),
      waste: Number(lost?.units ?? 0),
      amount: Number(lost?.amount ?? 0),
      spent: Number(received?.amount ?? 0),
      days: used?.units > 0 ? (free * period.days) / Number(used.units) : null,
    }
  })
  const recipes = summary(snapshot.stock, today)
    .filter((r) => !product || r.handle === product)
    .map((r) => {
      const plan = produce(snapshot.stock, {
        date: today,
        lines: [{ qty: 1, handle: r.handle, options: {} }],
      })
      const needs = plan.rows
        .filter((row) => row.missing > 0 || !row.active)
        .map((row) => ({
          name: snapshot.stock[row.key].name,
          packs: row.packs,
          available: row.active,
          missing: row.missing,
        }))
      return {
        handle: r.handle,
        title: r.title,
        value: r.value,
        available: r.available,
        budget: r.budget,
        blocked: r.blocked,
        needs,
      }
    })
  const prior = previous(period)
  const {
    rows: [earlier],
  } = await db.raw(
    `select sum(amount) filter(where action='waste') waste,
    sum(amount) filter(where action='receive') spent from neni_stock_log where ${prior.sql("occurred")}`,
    prior.params,
  )
  return {
    items,
    recipes,
    earlier: { spent: Number(earlier.spent ?? 0), waste: Number(earlier.waste ?? 0) },
    legacy: rows.some((r) => r.legacy),
    movements: rows.reduce((a, r) => a + Number(r.n), 0),
    spent: items.reduce((a, b) => a + b.spent, 0),
    waste: items.reduce((a, b) => a + b.amount, 0),
  }
}

export async function report(
  scope: MedusaContainer,
  channel: string,
  period: Range,
  today: string,
  device?: string,
  product?: string,
) {
  const db = connect(scope)
  const policy = settings(scope)
  const before = previous(period)
  const forPeriod = async (p: Range) => {
    const [commerce, traffic] = await Promise.all([
      sales(db, p, channel, product),
      navigation(db, p, channel, device, product),
    ])
    return {
      commerce,
      traffic,
      from: p.from,
      to: p.to,
      partial: p.from <= dayShift(today, -policy.retentionDays),
    }
  }
  const [current, prior, baskets, shop] = await Promise.all([
    forPeriod(period),
    forPeriod(before),
    carts(db, period, channel),
    db("sales_channel")
      .where({ id: channel, name: "Neni Web" })
      .first("id")
      .then((row) => (row ? workshop(scope, db, period, today, product) : null)),
  ])
  return {
    current,
    prior,
    baskets,
    shop,
    enabled: enabled(),
    lab: !live(),
    days: policy.retentionDays,
    months: policy.retentionMonths,
    generated: new Date().toISOString(),
    today,
    channel,
    product,
    device,
  }
}
export type Dashboard = Awaited<ReturnType<typeof report>> & {
  channels: { id: string; name: string }[]
  products: { handle: string; title: string }[]
}
