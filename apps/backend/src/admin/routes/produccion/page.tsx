import { defineRouteConfig } from "@medusajs/admin-sdk"
import { useEffect, useState, type FormEvent } from "react"
import type { Material, Key, Ingredient } from "../../../modules/production/recetario"
import type { Batch, produce, summary } from "../../../modules/production/produccion"
import type { readStock, mutation } from "../../../modules/production/inventario"
import "./taller.css"

type Item = Material & { active: boolean, yield: number }
type Operation = "config" | "count" | "receive" | "waste"
type State = {
  date: string, today: string, revision: string, materials: Item[],
  recipes: ReturnType<typeof summary>, history: NonNullable<Awaited<ReturnType<typeof readStock>>>["history"]
}
type Change = ReturnType<typeof mutation.parse>["change"]
type Result = ReturnType<typeof produce>
type Line = Batch["lines"][number]
const fmt = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" })
const clp = (n: number) => fmt.format(n)
const months = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"]
const actions = { config: "Precio y temporada", receive: "Recibir compra", waste: "Registrar merma", count: "Recontar stock" }
const movements: Record<string, string> = { config: "Ficha", receive: "Entrada", waste: "Merma", count: "Recuento", make: "Preparación" }
const tabs = ["Planificar", "Ramos posibles", "Inventario", "Movimientos"]
const endpoint = "/admin/neni/produccion"
const newLine = (handle: string): Line => ({ handle, qty: 1, options: {} })

async function request<T>(body?: unknown, date?: string): Promise<T> {
  const res = await fetch(endpoint + (date ? "?date=" + encodeURIComponent(date) : ""), {
    credentials: "include", method: body ? "POST" : "GET", cache: "no-store",
    headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) throw new Error(data?.message || "No se pudo consultar el taller. Revisa tu sesión.")
  return data
}

function Editor({ item, save, close, order }: {
  item: Item, save: (change: Change) => void, close: () => void, order?: number
}) {
  const [action, setAction] = useState<Operation>(order ? "receive" : "config")
  const { key, unit, name, format, stock, reserved, price, pack, loss, from, to } = item
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const num = (field: string) => Number(data.get(field))
    if (action === "config") save({ action, key, config: {
      price: num("price"), pack: num("pack"), loss: num("loss"), from: num("from"), to: num("to"),
    } })
    else if (action === "receive") save({ action, key, price: num("price"), packs: num("packs"), lot: String(data.get("lot")||"")||undefined })
    else save({ action, key, units: num("units"), reason: String(data.get("reason")) })
  }
  return <article className="nt-edit">
    <div className="nt-row"><h2>{name}</h2><button onClick={close}>Cerrar</button></div>
    <p>{stock} en taller · {reserved} en reserva · {pack} × {unit} por {format} · {clp(price)} {item.estimate && "(estimado)"}</p>
    <div className="nt-row">{(Object.keys(actions) as Operation[]).map(a =>
      <button key={a} aria-pressed={action === a} onClick={() => setAction(a)}>{actions[a]}</button>)}</div>
    <form key={action} onSubmit={submit}>
      {action === "receive" && <label>Envases recibidos<input name="packs" required type="number" min="1" max="1000" defaultValue={order || 1} /></label>}
      {action === "receive" && <label>Lote del proveedor (opcional)<input name="lot" maxLength={32} pattern={"[A-Za-z0-9_\\-]+"} /></label>}
      {(action === "config" || action === "receive") && <label>CLP por {format}
        <input name="price" required type="number" min="1" max="10000000" defaultValue={price} /></label>}
      {action === "config" && <>
        <label>Unidades por {format}<input type="number" name="pack" min="1" max="10000" required readOnly={format === "mata"} defaultValue={pack} /></label>
        <label>Merma prevista (%)<input type="number" name="loss" min="0" max="99" required defaultValue={loss} /></label>
        {(["from", "to"] as const).map(field => <label key={field}>{field === "from" ? "Temporada desde" : "Hasta"}
          <select name={field} defaultValue={field === "from" ? from : to}>{months.map((m, i) =>
            <option key={m} value={i+1}>{m}</option>)}</select></label>)}
      </>}
      {(action === "waste" || action === "count") && <>
        <label>{action === "waste" ? "Unidades perdidas" : "Total físico contado"} ({unit})
          <input name="units" type="number" required min={action === "count" ? reserved : 1} max={action === "count" ? 1000000 : stock - reserved} /></label>
        <label>Motivo<input name="reason" maxLength={120} required placeholder="Ej. varas quebradas" /></label>
      </>}
      <button className="nt-primary" type="submit">{action === "config" ? "Guardar ficha" : actions[action]}</button>
    </form>
    <small>{action === "receive" ? "Ingresa los envases completos. Luego registra la merma real, si la hubo. El precio queda como referencia." :
      "La merma prevista solo afecta compras futuras. Los recuentos reemplazan el total físico. El año completo va de enero a diciembre."}</small>
  </article>
}

const Production = () => {
  const [data, setData] = useState<State>()
  const [tab, setTab] = useState(0)
  const [lines, setLines] = useState<Line[]>([newLine("rosas-rojas-5u")])
  const [result, setResult] = useState<Result>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [filter, setFilter] = useState("")
  const [edit, setEdit] = useState<{ key: Key, order?: number }>()
  const [confirm, setConfirm] = useState(false)

  const clear = () => { setResult(undefined); setConfirm(false); setError(""); setNotice("") }
  const changeLines = (list: Line[]) => { clear(); setLines(list) }
  function select(index: number) { setTab(index); setEdit(undefined); setConfirm(false); setFilter("") }
  async function run(callback: () => Promise<void>) {
    setBusy(true); setError(""); setNotice("")
    try { await callback() }
    catch (err) { setError(err instanceof Error ? err.message : "Revisa la conexión con Medusa.") }
    finally { setBusy(false) }
  }
  const reload = (date?: string) => run(async () => {
    clear()
    setEdit(undefined)
    setData(await request<State>(undefined, date))
  })
  useEffect(() => { void reload() }, [])
  const items = new Map(data?.materials.map(m => [m.key, m]))
  const names = (values: Ingredient) => (Object.keys(values) as Key[]).map(k =>
    values[k] + " × " + items.get(k)?.name + (items.get(k)?.format === "mata" ? " (" + items.get(k)?.unit + ")" : "")).join(" · ")
  const byHandle = (handle: string) => data!.recipes.find(r => r.handle === handle)!
  const calculate = () => run(async () => {
    clear()
    setResult(await request<Result>({ revision: data!.revision, batch: { date: data!.date, lines } }))
  })
  const save = (change: Change) => run(async () => {
    await request({ revision: data!.revision, change })
    clear()
    setEdit(undefined)
    setNotice(change.action === "make" ? "Preparación registrada. Los materiales ya se descontaron." : "Inventario actualizado. Vuelve a calcular tu lote.")
    setData(await request<State>(undefined, data!.date))
  })
  const query = filter.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  const match = (name: string) => name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(query)

  return <section className="nt" aria-busy={busy}>
    <header><div><small>FLORERÍA NENI　/　LABORATORIO</small><h1>Producción e insumos</h1></div>
      <button disabled={busy} onClick={() => reload(data?.date)}>Actualizar</button>
    </header>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {busy && <p role="status">Consultando el taller…</p>}
    {data && <fieldset disabled={busy}>
      <div className="nt-row nt-nav">
        {tabs.map((name, i) => <button key={name} onClick={() => select(i)} aria-pressed={tab === i}>{name}</button>)}
        {tab !== 3 && <label>Fecha de armado<input type="date" lang="es-CL" required value={data.date} onChange={e => {
          if (e.target.value) void reload(e.target.value)
        }} /></label>}
      </div>
      {tab === 0 && <>
        <h2>¿Qué vas a preparar?</h2>
        <p>Combina hasta 30 ramos. El cálculo comparte las existencias del taller. Solo el registro de una preparación descuenta materiales.</p>
        {lines.map((line, i) => {
          const recipe = byHandle(line.handle)
          const update = (l: Line) => changeLines(lines.map((other, j) => i === j ? l : other))
          return <article key={i}>
            <div className="nt-row">
              <label>Ramo {i+1}<select value={line.handle} onChange={e => update(newLine(e.target.value))}>
                {data.recipes.map(r => <option key={r.handle} value={r.handle}>{r.title}</option>)}</select></label>
              <label>Unidades<input type="number" min="1" max="30" value={line.qty || ""} onChange={e => update({ ...line, qty: Number(e.target.value) })} /></label>
              {recipe.options?.map(o => <label key={o.key}>{recipe.mix === "cone" ? "Follaje" : items.get(o.key)?.name}
                <input type="number" min={o.min} max={o.max} value={line.options[o.key] ?? recipe.fixed[o.key] ?? o.min}
                  onChange={e => update({ ...line, options: { ...line.options, [o.key]: Number(e.target.value) } })} /></label>)}
              {lines.length > 1 && <button onClick={() => changeLines(lines.filter((_, j) => i !== j))}>Quitar</button>}
            </div>
            {recipe.note && <p>{recipe.note}</p>}
          </article>
        })}
        <div className="nt-row">
          <button onClick={() => changeLines([...lines, newLine(data.recipes.find(r => !lines.some(l => l.handle === r.handle))?.handle ?? data.recipes[0].handle)])} disabled={lines.length >= 16}>+ Otro ramo</button>
          <button className="nt-primary" onClick={calculate}>Calcular lote</button>
        </div>
        {result && <div className="nt-result">
          <p className="nt-batch">{data.date.split("-").reverse().join("/")}　·　{lines.map(l => l.qty + " × " + byHandle(l.handle).title).join("　+　")}</p>
          <h2>{result.blocked.length ? "Fuera de temporada" : result.ready ? "Hay materiales para el lote" : "Faltan materiales"}</h2>
          {!!result.blocked.length && <p role="alert">{result.blocked.join(" · ")}. Cambia la fecha. Los importes son parciales.</p>}
          <div className="nt-totals">
            <div>Costo de materiales<b>{clp(result.value)}</b></div>
            <div>Inversión en compras<b>{clp(result.budget)}</b></div>
            <div>Ramos<b>{result.bouquets.length}</b></div>
          </div>
          <p>Solo materiales, sin mano de obra ni despacho. El cálculo de stock no garantiza cupo ni fecha de entrega.</p>
          {!result.ready && <p>Los faltantes se ordenan primero. Para hoy solo cuenta el stock físico disponible.</p>}
          <div className="nt-scroll"><table>
            <thead><tr>{["Insumo", "Necesitas", "Libre", "Falta", "Comprar", "Inversión", "Sobra"].map(t => <th key={t}>{t}</th>)}</tr></thead>
            <tbody>{[...result.rows].sort((a,b) => b.missing-a.missing).map(r => {
              const m = items.get(r.key)!
              return <tr key={r.key}><td>{m.name}{m.estimate ? " *" : ""}<small>{m.unit}</small></td>
                <td>{r.units}</td><td>{r.free}</td><td>{r.active ? r.missing || "—" : "Fuera de temporada"}</td>
                <td>{r.packs ? <><b>{r.packs} × {m.format} de {m.pack}</b>
                  <button onClick={() => { select(2); setEdit({ key: m.key, order: r.packs }); document.querySelector(".nt-nav")?.scrollIntoView({ block: "start" }) }}>Recibir</button></> : "—"}</td>
                <td>{r.packs ? clp(r.cost) : "—"}</td><td>{r.active ? r.left : "—"}</td></tr>
            })}</tbody>
          </table></div>
          <small>* Precio de prueba. Sobra indica el saldo tras la compra prevista y el armado.</small>
          <details><summary>Ver receta asignada a cada ramo</summary>
            {result.bouquets.map((b, i) => <p key={i}><b>{i+1}. {byHandle(b.handle).title}</b> · {names(b.items)}</p>)}
          </details>
          <div className="nt-row">
            <button onClick={() => window.print()}>Imprimir lista</button>
            {result.ready && data.date === data.today && !confirm && <button onClick={() => setConfirm(true)}>Registrar preparación</button>}
            {confirm && <><span>Se descontarán todos los insumos de este lote.</span>
              <button className="nt-primary" onClick={() => save({ action: "make", batch: { date: data.date, lines } })}>Confirmar descuento de stock</button>
              <button onClick={() => setConfirm(false)}>Cancelar</button></>}
          </div>
        </div>}
      </>}
      {tab === 1 && <>
        <h2>Ramos posibles por material</h2>
        <p>Se evalúa cada receta por separado, hasta 30 unidades. Para usar las mismas existencias entre varios diseños, calcula un lote.</p>
        <div className="nt-scroll"><table><thead><tr><th>Diseño</th><th>Posibles</th><th>Costo de uno</th><th>Comprar para uno</th><th /></tr></thead>
          <tbody>{data.recipes.map(r => <tr key={r.handle}>
            <td>{r.title}{!!r.blocked.length && <small>Fuera de temporada · {r.blocked.join(", ")}</small>}</td>
            <td><b>{r.available}{r.available === 30 && "+"}</b></td>
            <td>{r.blocked.length ? "—" : clp(r.value)}</td><td>{r.blocked.length ? "—" : clp(r.budget)}</td>
            <td><button onClick={() => { changeLines([newLine(r.handle)]); select(0) }}>Planificar</button></td>
          </tr>)}</tbody>
        </table></div><p>Silvestre Atardecer sigue pendiente de receta. Los costos incluyen referencias de prueba.</p>
      </>}
      {tab === 2 && <>
        <h2>Inventario del taller</h2>
        <p>{data.materials.length} insumos · {clp(data.materials.reduce((sum,m) => sum + m.stock*m.price/m.pack,0))} en existencias al precio de referencia. * Precio estimado.</p>
        {edit && <Editor key={edit.key} item={items.get(edit.key)!} save={save} close={() => setEdit(undefined)} order={edit.order} />}
      </>}
      {tab >= 2 && <label>Filtrar insumos<input type="search" value={filter} placeholder="Ej. rosa" onChange={e => setFilter(e.target.value)} /></label>}
      {tab === 2 && <div className="nt-scroll"><table>
        <thead><tr>{["Insumo", "Libre", "Reserva", "Envase", "CLP", "Merma", "Temporada", ""].map(t => <th key={t}>{t}</th>)}</tr></thead>
        <tbody>{data.materials.filter(m => match(m.name)).map(m => <tr key={m.key}>
          <td>{m.name}<small>{m.unit}</small></td><td>{m.stock-m.reserved}</td><td>{m.reserved}</td>
          <td>{m.format} × {m.pack}</td><td>{clp(m.price)}{m.estimate && " *"}</td>
          <td>{m.loss}%<small>Rinde {m.yield}</small></td>
          <td>{months[m.from-1]} – {months[m.to-1]}{!m.active && <small>Fuera de temporada</small>}</td>
          <td><button onClick={() => { setEdit({ key: m.key }); document.querySelector(".nt-nav")?.scrollIntoView({ block: "start" }) }}>Editar</button></td>
        </tr>)}</tbody>
      </table></div>}
      {tab === 3 && <>
        <h2>Registro de movimientos</h2>
        <p>Últimos 100 movimientos por insumo · hora de Santiago. Merma en el historial filtrado {clp(data.history.filter(h => h.action === "waste" && match(items.get(h.key)!.name)).reduce((sum,h) => sum + h.amount,0))}</p>
        <div className="nt-scroll"><table>
          <thead><tr>{["Fecha", "Material", "Tipo y motivo", "Cambio", "Saldo", "Valor"].map(t => <th key={t}>{t}</th>)}</tr></thead>
          <tbody>{data.history.filter(h => match(items.get(h.key)!.name)).map((h,i) => <tr key={i}>
            <td>{new Date(h.date).toLocaleString("es-CL", { timeZone: "America/Santiago" })}</td>
            <td>{items.get(h.key)?.name}</td><td>{movements[h.action]}<small>{h.reason}</small></td>
            <td>{h.delta > 0 && "+"}{h.delta}</td><td>{h.balance}</td><td>{clp(h.amount)}</td>
          </tr>)}</tbody>
        </table></div>
      </>}
    </fieldset>}
  </section>
}
export const config = defineRouteConfig({ label: "Producción e insumos" })
export default Production
