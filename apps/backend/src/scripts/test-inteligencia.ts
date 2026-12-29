import { strict as assert } from "node:assert"
import { randomUUID } from "node:crypto"
import type { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { connect, expire, ingest, batch, live } from "../modules/inteligencia/events"
import { once, digest } from "../modules/inteligencia/telegram"
import { report } from "../modules/inteligencia/panel"
import { dayShift, range } from "../modules/inteligencia/period"
import { changeStock, readStock } from "../modules/production/inventario"
import { sku } from "../modules/production/recetario"
import { getChileCivilDate } from "../api/store/neni/checkout/validation"

// Solo en una base desechable creada para esta prueba. No simula cobros ni llama a proveedores.
export default async function testInsights({ container }: ExecArgs) {
  const url = new URL(process.env.DATABASE_URL!)
  const db = connect(container)
  assert(!live() && ["127.0.0.1", "localhost"].includes(url.hostname) && url.pathname === "/neni_kpi_lab")
  assert.equal((await db.raw("select current_database() as name")).rows[0].name, "neni_kpi_lab")
  for (const [day, hours] of [
    ["2026-09-06", 23],
    ["2026-04-04", 25],
  ] as const) {
    const boundary = range(day, day)
    const { rows } = await db.raw(
      `select count(*) as n from generate_series(
      '2026-04-01'::timestamptz,'2026-09-10'::timestamptz,interval '1 hour') t
      where ${boundary.sql("t")}`,
      boundary.params,
    )
    assert.equal(Number(rows[0].n), hours)
  }
  const channel = (await db("sales_channel").where({ name: "Neni Web" }).first()).id
  const today = getChileCivilDate(),
    period = range(dayShift(today, -27), today)
  const item = (await readStock(container))!.records[0]
  const key = item.material.key
  const moves = () => db("neni_stock_log").where({ sku: sku(key) })
  const count = async () => Number((await moves().count("* as n"))[0].n)
  const initial = await count()
  const packCLP = 21_000
  const receive = { action: "receive" as const, key, lot: "LAB471", packs: 1, price: packCLP }
  const change = async () => ({ revision: (await readStock(container))!.revision, change: receive })
  if (!initial) {
    const input = await change()
    const results = await Promise.all([
      changeStock(container, "lab", input),
      changeStock(container, "lab", input),
    ])
    assert.equal(results.filter(Boolean).length, 1)
    assert.equal(await count(), 1)
    // Si la segunda escritura falla, el movimiento y el saldo de la primera también se deshacen.
    const level = (await readStock(container))!.records[0].level
    const before = await count()
    await assert.rejects(
      db.transaction(async (trx) => {
        const write = () =>
          trx.raw(
            `update inventory_level set stocked_quantity=stocked_quantity+1,
        metadata=jsonb_set(metadata,'{taller,history,0}',metadata #> '{taller,history,0}' ||
          jsonb_build_object('previous',metadata #>> '{taller,history,0,operation}','operation',?::text,'delta',1))
        where id=?`,
            [randomUUID(), level.id],
          )
        await write()
        assert.equal(Number((await moves().transacting(trx).count("* as n"))[0].n), before + 1)
        throw Error("fallo parcial")
      }),
      /fallo parcial/,
    )
    assert.equal(await count(), before)
    assert.equal(
      Number((await readStock(container))!.records[0].level.stocked_quantity),
      Number(level.stocked_quantity),
    )
  }
  for (let i = await count(); i < 101; i++) {
    const input = await change()
    assert(
      await changeStock(container, "lab", {
        revision: input.revision,
        change:
          i % 2
            ? { action: "count", key, units: item.material.stock, reason: "Conteo de laboratorio" }
            : receive,
      }),
    )
  }
  const last = await readStock(container)
  assert.equal(last!.records[0].history.length, 100)
  assert((await count()) > 100)
  assert(await moves().where({ lot: "LAB471", unit_cost: 840 }).first())
  if (!(await moves().where({ action: "waste" }).first())) {
    assert(
      await changeStock(container, "lab", {
        revision: last!.revision,
        change: { action: "waste", key, reason: "Prueba", units: 2 },
      }),
    )
  }
  const orders = container.resolve(Modules.ORDER)
  for (const [i, offset] of [26, 24, 21, 19, 16, 12, 9, 8, 6, 4, 2, 1, 0].entries()) {
    const tag = "kpi-" + i
    if (await db("order").whereRaw("metadata->>'fixture'=?", [tag]).first()) continue
    const pink = i % 3 !== 0
    const order = await orders.createOrders({
      sales_channel_id: channel,
      currency_code: "clp",
      metadata: { fixture: tag },
      items: [
        {
          title: pink ? "Pink Neni" : "Tulipanes",
          product_handle: pink ? "pink-neni" : "tulipanes",
          quantity: 1 + (i % 3),
          unit_price: pink ? 20000 : 26000,
        },
      ],
    })
    await db("order")
      .where({ id: order.id })
      .update({ created_at: dayShift(today, -offset) + "T12:00:00Z" })
    const line = await db("order_item").where({ order_id: order.id }).first()
    const qty = Number(line.quantity)
    await db("neni_line_cost").insert({
      order_id: order.id,
      item_id: line.item_id,
      version: line.version,
      materials: qty * 10500,
      wrap: 900 * qty,
      labor: 3000 * qty,
      fee: 450 * qty,
      shipping: 0,
    })
  }
  const data = batch.parse({
    events: [
      {
        id: randomUUID(),
        session: randomUUID(),
        seq: 1,
        v: 1,
        at: Date.now(),
        device: "mobile",
        source: "direct",
        detail: { kind: "cart" },
      },
    ],
  })
  await Promise.all([ingest(db, "control", data), ingest(db, "control", data)])
  assert.equal((await db("neni_event").where({ id: data.events[0].id })).length, 1)
  const other = await report(container, "control", period, today)
  assert.equal(other.current.commerce.count, 0)
  assert.equal(other.current.commerce.net, null)
  assert.equal(other.shop, null)
  assert.equal(other.current.traffic.sessions, 1)
  await db("neni_event").where({ channel: "control" }).update({ received: "2020-01-01" })
  await db("neni_daily").where({ channel: "control" }).update({ day: "2020-01-01" })
  await expire(db, 30, 12)
  for (const t of ["neni_event", "neni_daily"]) assert(!(await db(t).where({ channel: "control" }).first()))
  let queries = 0
  const increment = () => queries++
  db.on("query", increment)
  const cpu = process.cpuUsage(),
    start = performance.now()
  const dashboard = await report(container, channel, period, today)
  const ms = Math.round(performance.now() - start)
  const elapsed = process.cpuUsage(cpu)
  db.off("query", increment)
  const session = await db("neni_event")
    .where({ channel, kind: "delivery" })
    .whereRaw("detail->>'result'='saved'")
    .orderBy("occurred", "desc")
    .first("session_id")
  if (session) {
    const rows = await db("neni_event").where({ channel, session_id: session.session_id }).orderBy("seq")
    const touches = rows.map((r) => r.detail)
    assert.equal(rows.length, new Set(rows.map((r) => r.id)).size)
    assert.equal(touches.filter((t) => t.mode === "auto").length, 2)
    assert.equal(touches.filter((t) => t.mode === "thumbnail").length, 1)
    assert.equal(touches.filter((t) => t.action === "add" && t.result === "success").length, 2)
    assert.equal(touches.filter((t) => t.action === "remove" && t.result === "success").length, 1)
    assert(!JSON.stringify(rows).includes("PRIVADO-KPI"))
    assert(dashboard.current.traffic.funnel.every((f) => f.ordered > 0))
    assert(dashboard.baskets.preferences > 0)
  }
  assert.equal(dashboard.current.commerce.count, 13)
  assert.equal(dashboard.current.commerce.net, 530000)
  assert.equal(dashboard.current.commerce.items.length, 2)
  assert(dashboard.current.commerce.contribution! > 0)
  assert(dashboard.shop!.waste > 0)
  let messages = 0
  const reportText = digest(dashboard)
  assert(!/PRIVADO-KPI|@|https?:|cart_|session_id|customer/.test(reportText))
  const dry = async () => {
    messages++
  }
  const run = randomUUID()
  await Promise.all([once(db, run, today, false, dry), once(db, run, today, false, dry)])
  assert.equal(messages, 1)
  await assert.rejects(
    once(db, run, "2026-01-01", false, async () => {
      throw Error("resultado incierto")
    }),
  )
  assert.equal(await once(db, run, "2026-01-01", false, dry), false)
  assert.equal(messages, 1)
  await db("neni_digest").where({ channel: run, state: "failed" }).update({ updated: "2020-01-01" })
  assert(await once(db, run, "2026-01-01", true, dry))
  assert.equal(messages, 2)
  console.log(
    "KPI OK",
    JSON.stringify({
      ms,
      cpuMs: (elapsed.system + elapsed.user) / 1000,
      rssMiB: Math.round(process.memoryUsage().rss / 1048576),
      queries,
      movements: await count(),
      net: dashboard.current.commerce.net,
    }),
  )
}
