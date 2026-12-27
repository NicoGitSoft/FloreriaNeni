import type { MedusaProduct } from "./medusa"

const localPhotoCounts = new Map([
  ["alegra", 3], ["cucu-mix", 5], ["girasoles", 2],
  ["jardin-mix", 3], ["ophelia", 3], ["pink-neni", 2],
])

// Only known seed photographs have a matching studio master and lightweight preview.
const studio = new Map<string, string>()
const singles = [
  "12-rosas", "borgona", "camille", "corona-real", "der-kuss", "love-bomb", "musa",
  "rosas-rojas-5u", "rosas-rosadas-eucalipto-5u", "silvestre-atardecer", "tulipanes",
]
const series = Array.from(localPhotoCounts, ([name, count]) =>
  Array.from({ length: count }, (_, i) => name + "-" + (i + 1))
)
for (const name of [...singles, ...series.flat()]) {
  studio.set(`/images/products/${name}.jpeg`, `/images/products/estudio/${name}_IA.webp`)
}

export function previewPhoto(url: string) {
  return url.replace(/^\/images\/products\/estudio\//, "/images/products/vitrina/")
}

// Medusa Local File may report localhost even when opened via a phone or proxy.
function mediaUrl(url: string, backend: string) {
  return url.replace(/^(?:https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?)?\/static\//i,
    () => backend + "/static/")
}

export function galleryPhotos(product: MedusaProduct, backend: string) {
  const media = [...(product.images ?? [])].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
  const native = [product.thumbnail, ...media.map(item => item.url)]
    .filter((url): url is string => !!url)
  if (native.length) return [...new Set(native.map(url => mediaUrl(url, backend)))]

  // Only the original seed uses local filenames. Never guess extra photos for uploaded media.
  const photos = new Set<string>()
  const primary = product.metadata?.image_1
  if (primary) photos.add(primary)
  if (product.metadata?.image_2) photos.add(product.metadata.image_2)
  const name = primary?.match(/^\/images\/products\/([a-z-]+)-\d\.jpeg$/)?.[1]
  const count = name ? localPhotoCounts.get(name) ?? 0 : 0
  for (let i = 1; i <= count; i++) photos.add(`/images/products/${name}-${i}.jpeg`)
  if (String(product.metadata?.fotos_originales) === "true") return [...photos]
  return [...photos].map(url => studio.get(url) ?? url)
}
