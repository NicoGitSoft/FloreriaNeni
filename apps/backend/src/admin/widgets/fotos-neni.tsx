import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { useState } from "react"

type Product = {
  id: string
  thumbnail?: string | null
  images?: unknown[]
  metadata?: Record<string, unknown> | null
}

const FotosNeni = ({ data }: { data: Product }) => {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const manual = Boolean(data.thumbnail || data.images?.length)
  const studio = /\/products\/(girasoles-1|rosas-rojas-5u|rosas-rosadas-eucalipto-5u|tulipanes)\.jpeg$/.test(String(data.metadata?.image_1))
  const original = String(data.metadata?.fotos_originales) === "true"

  async function switchPhotos() {
    setBusy(true)
    setError(false)
    try {
      const result = await fetch("/admin/products/" + data.id, {
        credentials: "include", method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metadata: { fotos_originales: String(!original) } }),
      })
      if (!result.ok) throw new Error()
      window.location.reload()
    } catch {
      setError(true)
      setBusy(false)
    }
  }

  return <section className="bg-ui-bg-base shadow-elevation-card-rest rounded-xl p-6">
    <h2 className="text-lg font-medium">Fotografías de Neni</h2>
    <p className="my-2 text-ui-fg-subtle">
      {manual ? "La tienda muestra tus archivos de Medusa, primero la portada y luego las demás fotos." :
        studio ? "Galería actual del catálogo · " + (original ? "Original" : "Estudio IA") :
        "Puedes subir fotografías y elegir una portada desde la sección de imágenes del producto."}
    </p>
    {studio && !manual && <button type="button" className="text-ui-fg-interactive" disabled={busy} onClick={switchPhotos}>
      {busy ? "Guardando…" : original ? "Volver a las fotos de estudio IA" : "Mostrar las fotos originales"}
    </button>}
    {studio && manual && <p>Al quitar las imágenes y la portada de Medusa volverás a la galería del catálogo.</p>}
    {error && <p role="alert">No se pudo cambiar la galería. Comprueba tu sesión y vuelve a intentarlo.</p>}
  </section>
}

export const config = defineWidgetConfig({ zone: "product.details.after" })
export default FotosNeni
