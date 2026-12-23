import { defineRouteConfig } from "@medusajs/admin-sdk"
import { useEffect, useState } from "react"

const tabs = { pending: "Pendientes", published: "Publicadas", hidden: "Ocultas" }
type State = keyof typeof tabs
type Review = { id: string; product_title: string; rating: number; comment: string; status: State }
const endpoint = "/admin/neni/reviews"

const Reviews = () => {
  const [status, setStatus] = useState<State>("pending")
  const [offset, setOffset] = useState(0)
  const [version, setVersion] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [page, setPage] = useState<{ reviews: Review[]; count: number }>()

  useEffect(() => {
    const controller = new AbortController()
    setPage(undefined)
    setError("")
    fetch(endpoint + "?status=" + status + "&offset=" + offset, {
      credentials: "include", signal: controller.signal,
    }).then(response => {
      if (!response.ok) throw new Error()
      return response.json()
    }).then(data => {
      if (controller.signal.aborted) return
      if (offset && !data.reviews.length) setOffset(offset - 20)
      else setPage(data)
    }).catch(() => {
      if (!controller.signal.aborted) setError("No se pudieron cargar las reseñas. Revisa tu sesión.")
    })
    return () => controller.abort()
  }, [status, offset, version])

  async function decide(id: string, status: "published" | "hidden") {
    setBusy(true)
    setError("")
    try {
      const response = await fetch(endpoint, {
        credentials: "include", method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      })
      if (!response.ok) throw new Error()
      setVersion(v => v + 1)
    } catch {
      setError("No se guardó el cambio. Actualiza las reseñas e inténtalo nuevamente.")
    } finally {
      setBusy(false)
    }
  }

  return <section className="bg-ui-bg-base shadow-elevation-card-rest rounded-xl p-6">
    <h1 className="text-xl font-medium">Reseñas de los ramos</h1>
    <p className="text-ui-fg-subtle my-2">Solo las publicadas aparecen en la tienda y en la puntuación de cada ramo.</p>
    <div className="flex flex-wrap gap-2 py-3">
      {(Object.keys(tabs) as State[]).map(tab =>
        <button className={status === tab ? "p-2 rounded-lg bg-ui-bg-base-pressed font-medium" : "p-2"}
          key={tab} aria-pressed={status === tab} disabled={busy}
          onClick={() => { setStatus(tab); setOffset(0) }}>{tabs[tab]}</button>)}
      <button className="ml-auto p-2" disabled={busy} onClick={() => setVersion(v => v + 1)}>Actualizar</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {!error && !page && <p role="status">Cargando reseñas…</p>}
    {page && !page.count && <p className="py-4">Sin reseñas en esta sección.</p>}
    {page?.reviews.map(review => <article key={review.id} className="border-t border-ui-border-base py-4">
      <h2 className="font-medium">{review.product_title} · {review.rating} de 5 estrellas</h2>
      <p className="whitespace-pre-wrap break-words py-3">{review.comment || "Sin comentario"}</p>
      <div className="flex gap-4">
        {review.status !== "published" && <button disabled={busy} className="underline" onClick={() => decide(review.id, "published")}>Publicar</button>}
        {review.status !== "hidden" && <button disabled={busy} className="underline" onClick={() => decide(review.id, "hidden")}>Ocultar</button>}
      </div>
    </article>)}
    {page && page.count > 20 && <div className="flex gap-4">
      <button disabled={!offset || busy} onClick={() => setOffset(offset - 20)}>Anterior</button>
      <span>{offset + 1}–{offset + page.reviews.length} de {page.count}</span>
      <button disabled={offset + 20 >= page.count || busy} onClick={() => setOffset(offset + 20)}>Siguiente</button>
    </div>}
  </section>
}

export const config = defineRouteConfig({ label: "Reseñas" })

export default Reviews
