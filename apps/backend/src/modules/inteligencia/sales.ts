import { allowed, type DB } from "./events"
import type { Range } from "./period"
import { dayShift } from "./period"
import { ratio } from "./behavior"

type Line = {
  id: string
  day: string
  status: string
  handle: string
  title: string
  qty: string
  returned: string
  price: string
  discount: string
  customer: string | null
  captured: string
  refunded: string
  codes: string[]
  inclusive: boolean
  costs: (number | null)[] | null
}
export function lineTotals(qty: number, price: number, discount: number, returned: number) {
  const amount = Math.max(0, qty * price - discount)
  const reversed = qty ? Math.round((amount * Math.min(qty, Math.max(0, returned))) / qty) : 0
  return { net: amount - reversed, reversed }
}
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)
export function salesMetrics(lines: Line[], period: Range, restricted: boolean) {
  const valid = lines.filter((l) => l.status !== "canceled")
  const ids = new Set(lines.map((l) => l.id))
  const orders = new Map(valid.map((l) => [l.id, l]))
  const buyers = new Map<string, { last: string; first: string; orders: number; net: number }>()
  const products = new Map<
    string,
    { title: string; units: number; net: number; discount: number; reversed: number; cost: number | null }
  >()
  const daily = Array.from({ length: period.days }, (_, i) => ({
    day: dayShift(period.from, i),
    net: 0,
    orders: 0,
  }))
  const dates = new Map(daily.map((d) => [d.day, d]))
  const codes = allowed(process.env.NENI_ANALYTICS_CAMPAIGNS || "AMOR10")
  const attribution = new Map<string, { orders: number; net: number }>()
  const orderSource = new Map<string, string>()
  const coupons = new Map<string, number>()
  for (const l of orders.values()) {
    dates.get(l.day)!.orders++
    for (const code of l.codes ?? []) coupons.set(code, (coupons.get(code) ?? 0) + 1)
    const matches = (l.codes ?? []).filter((code) => codes.includes(code))
    const source = matches.length === 1 ? matches[0] : "Sin atribución única"
    orderSource.set(l.id, source)
    const attributed = attribution.get(source) ?? { orders: 0, net: 0 }
    attributed.orders++
    attribution.set(source, attributed)
    if (l.customer) {
      const b = buyers.get(l.customer) ?? { last: l.day, first: l.day, orders: 0, net: 0 }
      if (l.day > b.last) b.last = l.day
      if (l.day < b.first) b.first = l.day
      b.orders++
      buyers.set(l.customer, b)
    }
  }
  for (const l of valid) {
    const { net, reversed } = lineTotals(+l.qty, +l.price, +l.discount, +l.returned)
    dates.get(l.day)!.net += net
    attribution.get(orderSource.get(l.id)!)!.net += net
    const id = l.handle || l.title
    const p = products.get(id) ?? { title: l.title, units: 0, net: 0, discount: 0, reversed: 0, cost: 0 }
    p.units += Math.max(0, +l.qty - Number(l.returned))
    p.net += net
    p.discount += Number(l.discount)
    p.reversed += reversed
    p.cost =
      p.cost !== null && l.costs?.length === 5 && l.costs.every((c) => typeof c === "number" && c >= 0)
        ? p.cost + sum(l.costs as number[])
        : null
    products.set(id, p)
    if (l.customer) buyers.get(l.customer)!.net += net
  }
  const items = [...products]
    .map(([handle, p]) => ({ ...p, handle, contribution: p.cost === null ? null : p.net - p.cost }))
    .sort((a, b) => b.net - a.net)
  const total = orders.size ? sum(items.map((p) => p.net)) : null
  const accounts = [...buyers.values()]
  const repeat = accounts.filter((b) => b.orders >= 2).length
  const monetary = (field: "captured" | "refunded") =>
    restricted || !ids.size ? null : sum([...new Map(lines.map((l) => [l.id, +l[field]])).values()])
  // Grupos agregados solo para cuentas reales. No enviar identificadores al navegador.
  const segments =
    accounts.length >= 20 && period.days >= 28
      ? [false, true].flatMap((repeated) => {
          const group = accounts.filter((b) => b.orders > 1 === repeated)
          if (group.length < 5) return []
          return [
            {
              label: repeated ? "Recompra" : "Una compra",
              n: group.length,
              recency:
                sum(group.map((b) => (Date.parse(period.to) - Date.parse(b.last)) / 86400000)) / group.length,
              frequency: sum(group.map((b) => b.orders)) / group.length,
              value: sum(group.map((b) => b.net)) / group.length,
            },
          ]
        })
      : []
  // Cohortes observadas, sin inferir adquisiciones previas al inicio del período.
  const months = new Map<string, { month: string; n: number; later: number }>()
  if (accounts.length >= 20 && period.days >= 56)
    for (const b of accounts) {
      const month = b.first.slice(0, 7)
      if (month >= period.to.slice(0, 7)) continue
      const row = months.get(month) ?? { month, n: 0, later: 0 }
      row.n++
      if (b.last.slice(0, 7) > month) row.later++
      months.set(month, row)
    }
  const cohorts = [...months.values()].filter((g) => g.n >= 5).sort((a, b) => a.month.localeCompare(b.month))
  return {
    cohorts,
    net: total,
    count: orders.size,
    cancelled: ids.size - orders.size,
    ticket: ratio(total ?? 0, orders.size),
    contribution:
      total !== null && items.every((i) => i.cost !== null) ? total - sum(items.map((p) => p.cost!)) : null,
    reversed: sum(items.map((i) => i.reversed)),
    captured: monetary("captured"),
    refunded: monetary("refunded"),
    taxIncluded: valid.filter((l) => l.inclusive).length,
    lines: valid.length,
    attribution: [...attribution].map(([code, r]) => ({ code, ...r })),
    coupons: [...coupons].map(([code, n]) => ({ code, n })),
    buyers: accounts.length,
    repeat,
    segments,
    daily,
    items,
  }
}

export async function sales(db: DB, period: Range, channel: string, product?: string) {
  // Medusa 2.21 conserva versiones históricas de order_item. Una fila por línea vigente.
  const result = await db.raw(
    `
    select o.id, to_char(o.created_at at time zone 'America/Santiago','YYYY-MM-DD') as day,
      o.status, l.product_handle as handle, coalesce(l.product_title,l.title) as title,
      i.quantity as qty,coalesce(i.unit_price,l.unit_price) as price,i.return_received_quantity as returned,
      l.is_tax_inclusive inclusive,c.id as customer,
      coalesce((select sum(a.amount) from order_line_item_adjustment a
        where a.item_id=i.item_id and a.deleted_at is null and a.version=i.version),0) discount,
      coalesce((select sum(x.amount) from order_payment_collection pc
        join payment p on p.payment_collection_id=pc.payment_collection_id and p.deleted_at is null
        join capture x on x.payment_id=p.id and x.deleted_at is null
        where pc.order_id=o.id and pc.deleted_at is null),0) captured,
      coalesce((select sum(x.amount) from order_payment_collection pc
        join payment p on p.payment_collection_id=pc.payment_collection_id and p.deleted_at is null
        join refund x on x.payment_id=p.id and x.deleted_at is null
        where pc.order_id=o.id and pc.deleted_at is null),0) refunded,
      array(select distinct p.code from order_promotion op join promotion p on p.id=op.promotion_id
        where op.order_id=o.id and op.deleted_at is null and p.code is not null) codes,
      jsonb_build_array(cost.materials,cost.wrap,cost.labor,cost.fee,cost.shipping) costs
    from "order" o join order_item i on i.order_id=o.id and i.version=o.version and i.deleted_at is null
    join order_line_item l on i.item_id=l.id and l.deleted_at is null
    left join neni_line_cost cost on cost.order_id=o.id and cost.item_id=i.item_id and cost.version=o.version
    left join customer c on c.id=o.customer_id and c.has_account and c.deleted_at is null
    where o.sales_channel_id=? and not o.is_draft_order and o.currency_code='clp' and o.deleted_at is null
    and o.status in ('pending','completed','canceled') and ${period.sql("o.created_at")}
    ${product ? "and l.product_handle=?" : ""} limit 10001`,
    [channel, ...period.params, ...(product ? [product] : [])],
  )
  const overflow = result.rows.length > 10000
  return { ...salesMetrics(overflow ? [] : result.rows, period, !!product), overflow }
}

export async function carts(db: DB, period: Range, channel: string) {
  // Clasificar en el servidor, sin enviar ID de carrito o comprador a analítica.
  const { rows } = await db.raw(
    `with activity as (
    select c.id, c.completed_at, (c.metadata #>> '{neni_checkout,fulfillment_method}') in ('pickup','delivery') as saved, greatest(c.updated_at,max(li.updated_at)) as latest,
      count(li.id) filter (where li.deleted_at is null and li.quantity>0) as n,
      min(o.created_at) as ordered, max(li.updated_at) as changed
    from cart c left join cart_line_item li on li.cart_id=c.id
    left join order_cart oc on oc.cart_id=c.id and oc.deleted_at is null
    left join "order" o on o.id=oc.order_id and o.sales_channel_id=c.sales_channel_id
      and o.deleted_at is null and not o.is_draft_order and o.status in ('pending','completed')
    where c.sales_channel_id=? and c.deleted_at is null and ${period.sql("c.created_at")}
    group by c.id)
    select count(*) filter(where saved) preferences, count(*) filter(where ordered is not null) converted,
      count(*) filter(where ordered is not null and changed is not null and ordered>=changed+interval '24 hours') recovered,
      count(*) filter(where ordered is null and n=0 and changed is not null) emptied,
      count(*) filter(where ordered is null and n>0 and latest>now()-interval '24 hours') pending,
      count(*) filter(where ordered is null and n>0 and latest<=now()-interval '24 hours') stale
    from activity`,
    [channel, ...period.params],
  )
  return {
    preferences: Number(rows[0].preferences),
    converted: Number(rows[0].converted),
    empty: Number(rows[0].emptied),
    pending: Number(rows[0].pending),
    stale: Number(rows[0].stale),
    recovered: Number(rows[0].recovered),
  }
}
