import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import type InsightsService from "./service"

export const connect = (scope: MedusaContainer) => scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
export type DB = ReturnType<typeof connect>
export const settings = (scope: MedusaContainer) => scope.resolve<InsightsService>("neniInsights")
export const enabled = () => process.env.NENI_ANALYTICS_ENABLED === "true"
export const live = () => process.env.NENI_ANALYTICS_ENV !== "lab" || process.env.NODE_ENV === "production"
// Impedir que un cambio accidental de bandera publique ejercicios en el panel real.
export function isolated() {
  try {
    const lab = /_(lab|test)$/.test(new URL(process.env.DATABASE_URL!).pathname)
    return live() ? !lab && process.env.NENI_ANALYTICS_ENV !== "lab" : lab
  } catch {
    return false
  }
}
export const allowed = (value?: string) =>
  (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
export const channelNames = () => allowed(process.env.NENI_ANALYTICS_CHANNELS || "Neni Web")
export const devices = z.enum(["mobile", "desktop", "tablet"])
export const sources = z.enum(["direct", "facebook", "instagram", "whatsapp", "google", "other"])
export const handle = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,79}$/)
const number = (min: number, max: number) => z.number().int().min(min).max(max)
const position = {
  row: number(1, 500),
  col: number(1, 32),
  sort: z.enum(["original", "price", "asc", "desc", "name", "other"]),
  filtered: z.boolean(),
}
const duration = number(1, 3600000)
const media = {
  photo: z.string().regex(/^[a-f0-9]{16}$/),
  index: number(1, 100),
  edition: z.enum(["studio", "original", "unknown"]),
}
const interaction = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("expose"), product: handle, ...position, ms: duration }).strict(),
  z.object({ kind: z.literal("open"), product: handle }).strict(),
  z
    .object({
      kind: z.literal("photo"),
      product: handle,
      ...media,
      ms: duration,
      mode: z.enum(["first", "auto", "thumbnail", "arrow", "tap", "keyboard", "resume"]),
    })
    .strict(),
  z.object({ kind: z.literal("pause"), product: handle, ...media }).strict(),
  z
    .object({
      kind: z.literal("scroll"),
      section: z.enum(["catalog", "workshop", "contact", "other"]),
      depth: number(0, 10),
      back: z.boolean(),
      row: number(0, 500),
    })
    .strict(),
  z.object({ kind: z.literal("search"), results: z.enum(["none", "one", "few", "many"]) }).strict(),
  z
    .object({
      kind: z.literal("mutation"),
      product: handle.optional(),
      action: z.enum(["add", "remove", "update"]),
      result: z.enum(["attempt", "success", "network", "refused"]),
      empty: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal("delivery"),
      method: z.enum(["pickup", "delivery"]),
      result: z.enum(["attempt", "saved", "validation", "unavailable", "network", "server"]),
    })
    .strict(),
  z.object({ kind: z.literal("repeat"), action: z.enum(["open", "save", "checkout"]) }).strict(),
  z.object({ kind: z.literal("cart") }).strict(),
  z.object({ kind: z.literal("checkout") }).strict(),
  z.object({ kind: z.literal("whatsapp") }).strict(),
])
const event = z
  .object({
    v: z.literal(1),
    id: z.uuid(),
    session: z.uuid(),
    seq: number(1, 100000),
    at: z.number().int(),
    device: devices,
    source: sources,
    detail: interaction,
  })
  .strict()
export const batch = z
  .object({ events: z.array(event).min(1).max(16) })
  .strict()
  .superRefine(({ events }, ctx) => {
    const now = Date.now()
    events.forEach((e, i) => {
      const prev = events[i - 1]
      if (
        e.at < now - 600000 ||
        e.at > now + 30000 ||
        (prev && (prev.session !== e.session || e.seq <= prev.seq || e.at < prev.at))
      ) {
        ctx.addIssue({ code: "custom", message: "Secuencia inválida", path: ["events", i] })
      }
    })
  })

export async function reject(db: DB, channel: string) {
  await db.raw(
    `insert into neni_daily(channel,day,device,source,product,kind,n,delay_ms)
    values (?, (now() at time zone 'America/Santiago')::date,'-','-','','reject',1,0)
    on conflict(channel,day,device,source,product,kind) do update
    set n=neni_daily.n+1,updated=now()`,
    [channel],
  )
}

// Solo las filas nuevas alimentan el agregado diario. Dos reintentos simultáneos cuentan una vez.
export async function ingest(db: DB, channel: string, input: z.infer<typeof batch>) {
  const rows = input.events.map((e) => ({
    channel,
    id: e.id,
    session_id: e.session,
    seq: e.seq,
    occurred: new Date(e.at).toISOString(),
    device: e.device,
    source: e.source,
    kind: e.detail.kind,
    product: "product" in e.detail ? (e.detail.product ?? "") : "",
    detail: e.detail,
  }))
  await db.raw(
    `with inserted as (
    insert into neni_event(channel,id,session_id,seq,occurred,device,source,kind,product,detail)
    select channel,id,session_id,seq,occurred,device,source,kind,product,detail
    from jsonb_populate_recordset(null::neni_event,?::jsonb)
    on conflict do nothing returning *
  ) insert into neni_daily(channel,day,device,source,product,kind,n,delay_ms)
    select channel,(occurred at time zone 'America/Santiago')::date,device,source,product,kind,
      count(*),sum(greatest(0,extract(epoch from (received-occurred))*1000))::bigint
    from inserted group by 1,2,3,4,5,6 order by 1,2,3,4,5,6
    on conflict(channel,day,device,source,product,kind) do update
    set n=neni_daily.n+excluded.n,delay_ms=neni_daily.delay_ms+excluded.delay_ms,updated=now()`,
    [JSON.stringify(rows)],
  )
}

export async function expire(db: DB, days: number, months: number) {
  await db.raw("delete from neni_event where received < now() - make_interval(days => ?)", [days])
  await db.raw(
    "delete from neni_daily where day < ((now() at time zone 'America/Santiago') - make_interval(months => ?))::date",
    [months],
  )
}
