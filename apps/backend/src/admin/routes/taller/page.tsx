import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Link } from "react-router-dom"
import { useState } from "react"
import example from "../../../modules/production/example.json"
import type { planDay } from "../../../modules/production/plan"

const money = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" })
type Plan = ReturnType<typeof planDay>

const Workshop = () => {
  const [source, setSource] = useState(JSON.stringify(example, null, 2))
  const [result, setResult] = useState<Plan>()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  function edit(value: string) {
    setSource(value)
    setResult(undefined)
    setError("")
  }

  async function calculate() {
    setBusy(true)
    setError("")
    setResult(undefined)
    try {
      const body = JSON.stringify(JSON.parse(source))
      const response = await fetch("/admin/neni/plan", {
        method: "POST", credentials: "include", body,
        headers: { "Content-Type": "application/json" },
      })
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(data?.message || "Revisa tu sesión e inténtalo otra vez.")
      }
      setResult(await response.json())
    } catch (e) {
      setError(e instanceof SyntaxError ? "Revisa el formato JSON de la jornada." :
        e instanceof Error ? e.message : "No se pudo calcular.")
    } finally {
      setBusy(false)
    }
  }

  return <section className="neni-plan">
    <style>{`
      .neni-plan{background:#fffaf4;color:#372e2d;padding:clamp(16px,4vw,42px);border-radius:18px;line-height:1.6}
      .neni-plan h1,.neni-plan h2{font:normal 2rem Georgia;color:#703648;margin-bottom:12px}
      .neni-plan h2{font-size:1.45rem;margin-top:24px}
      .neni-plan textarea{display:block;width:100%;font:14px/1.6 monospace;padding:14px;background:white;border:1px solid #ceb8ad;border-radius:8px}
      .neni-plan button{background:#643044;color:white;padding:9px 16px;border-radius:20px;margin:10px 8px 0 0}
      .neni-plan article{border-top:1px solid #ddc9bb;padding:12px 0;break-inside:avoid}
      .neni-plan label{margin-right:16px}
      .neni-plan [role=alert]{font-weight:600;color:#952d23}
      @media print{.neni-plan .controls, .neni-plan button{display:none}}
    `}</style>
    <h1>Jornada del taller</h1>
    <p>Esta simulación de horarios usa datos ficticios. Para calcular compras y descontar existencias, abre <Link className="underline" to="/produccion">Producción e insumos</Link>.</p>
    <div className="controls">
      <p>Reemplaza el ejemplo con tus datos del día, sin nombres ni direcciones. Guarda una copia antes de salir.</p>
      <input type="file" aria-label="Cargar jornada" accept=".json" disabled={busy}
        onChange={async e => {
          const file = e.target.files?.[0]
          if (file) edit(await file.text())
        }} />
      <textarea aria-label="Datos de la jornada en JSON" rows={7} disabled={busy} value={source} onChange={e => edit(e.target.value)} />
      <button type="button" disabled={busy} onClick={calculate}>{busy ? "Calculando…" : "Planificar jornada"}</button>
      <a download="jornada.json" href={"data:application/json;charset=utf-8," + encodeURIComponent(source)}>Guardar copia</a>
      {error && <p role="alert">{error}</p>}
    </div>
    {result && <div>
      <h2>{result.date} · {result.minutes} de {result.capacity} min · {money.format(result.budgetCLP)} en compras proyectadas</h2>
      {result.issues.map(issue => <p role="alert" key={issue}>{issue}</p>)}
      <h2>Compras y merma</h2>
      {result.supplies.map(m => <article key={m.sku}>
        <strong>{m.sku} · {m.unit} · {m.packs ? `Comprar ${m.packs} × ${m.pack} · ${money.format(m.costCLP)}` : "Stock suficiente"}</strong>
        <p>Disponible {m.available} · Se necesita {m.needed} · Faltan {m.missing} · Saldo proyectado {m.remaining}</p>
        <p>Merma registrada {m.wasteUnits} ({money.format(m.wasteCLP)}) · Rendimiento por paquete {m.yieldPerPack}</p>
        {m.waste.map((w,i) => <p key={i}>{w.units} · {w.reason}</p>)}
      </article>)}
      <h2>Preparación y entregas</h2>
      {result.itinerary.map(o => <article key={o.ref}>
        <strong>{o.time} · {o.ref} · {o.method === "pickup" ? "Retiro" : "Despacho"} · {o.zone} · {o.minutes} min</strong>
        <p>{o.items.map(i => i.qty + " × " + i.handle).join(" · ")}</p>
        {o.packing.map(p => <label key={p.sku}><input type="checkbox" /> {p.units} × {p.sku}</label>)}
        <label><input type="checkbox" /> Embalado</label>
        <label><input type="checkbox" /> Entregado</label>
      </article>)}
      <button type="button" onClick={() => window.print()}>Imprimir jornada</button>
    </div>}
  </section>
}
export const config = defineRouteConfig({ label: "Taller" })

export default Workshop
