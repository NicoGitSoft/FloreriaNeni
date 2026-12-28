import { access } from "node:fs/promises"
import { getProducts, getSeason, productPhotos, type MedusaProduct } from "./medusa"
import { previewPhoto } from "./productPhotos"

export type Showcase = { date: string; products: MedusaProduct[] }

// Astro runs this only at build time. Publish an allowlist, never a raw API response.
export async function buildShowcase(): Promise<Showcase> {
  const [catalog, { unavailable }] = await Promise.all([getProducts(true), getSeason()])
  const hidden = (process.env.NENI_OCULTAR ?? "").split(",").map(s => s.trim()).filter(Boolean)
  for (const handle of hidden) {
    if (!catalog.some(product => product.handle === handle)) throw new Error("Ramo desconocido en NENI_OCULTAR " + handle)
  }
  const products: MedusaProduct[] = []
  for (const product of catalog) {
    if (unavailable.includes(product.handle) || hidden.includes(product.handle)) continue
    const price = product.variants?.[0]?.calculated_price
    const amount = price?.calculated_amount
    if (price?.currency_code !== "clp" || !amount || !Number.isSafeInteger(amount) || amount < 0) {
      throw new Error("Revisa el precio CLP de " + product.handle)
    }
    const photos = productPhotos(product)
    if (!photos.length) throw new Error("Falta foto de " + product.handle)
    for (const url of photos) {
      // A file hosted on the laptop would break as soon as the workshop closes.
      if (!/^\/images\/(?:[\w-]+\/)*[\w-]+\.(?:jpe?g|webp|png|avif)$/i.test(url)) {
        throw new Error("Copia las fotos de " + product.handle + " a public/images antes de publicar")
      }
      await access("public" + url)
      await access("public" + previewPhoto(url))
    }
    products.push({
      id: product.handle, handle: product.handle, title: product.title,
      description: product.description, metadata: { composition: product.metadata?.composition },
      images: photos.map(url => ({ url })),
      variants: [{ id: "", title: "", calculated_price: { calculated_amount: amount, currency_code: "clp" } }],
    })
  }
  if (!products.length) throw new Error("No hay ramos para publicar en la vitrina.")
  const date = new Date().toLocaleDateString("es-CL", { timeZone: "America/Santiago", dateStyle: "long" })
  return { date, products }
}
