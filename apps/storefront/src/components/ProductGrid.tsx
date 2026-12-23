import { useEffect, useRef, useState, type CSSProperties } from "react"
import { fallbackTone, toneFromImage, type FloralTone } from "../lib/floralPalette"
import {
  formatCLP, getProductImage, getProductPrice, getProductVariantId,
  getProducts, type MedusaProduct,
} from "../lib/medusa"
import { slideDuration, useBouquetGallery } from "./useBouquetGallery"
import { useCart } from "./CartContext"

const localPhotoCounts = new Map([
  ["alegra", 3], ["cucu-mix", 5], ["girasoles", 2],
  ["jardin-mix", 3], ["ophelia", 3], ["pink-neni", 2],
])

function productPhotos(product: MedusaProduct) {
  const primary = getProductImage(product)
  const photos = new Set<string>()
  if (primary) photos.add(primary)
  if (product.metadata?.image_2) photos.add(product.metadata.image_2)
  // Supplement local photo sets only. Keep the Medusa cover and alternate first.
  const name = primary?.match(/^\/images\/products\/([a-z-]+)-\d\.jpeg$/)?.[1]
  if (name) {
    const count = localPhotoCounts.get(name) ?? 0
    for (let i = 1; i <= count; i++) photos.add(`/images/products/${name}-${i}.jpeg`)
  }
  return [...photos]
}

export default function ProductGrid() {
  const [products, setProducts] = useState<MedusaProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<MedusaProduct | null>(null)
  const quickImages = selected ? productPhotos(selected) : []
  const gallery = useBouquetGallery(selected?.handle, quickImages.length)
  const [tones, setTones] = useState<Record<string, FloralTone>>({})
  const dialogRef = useRef<HTMLDialogElement>(null)
  const openerRef = useRef<HTMLButtonElement | null>(null)
  const { addItem, busy, error: cartError } = useCart()

  useEffect(() => {
    let active = true
    getProducts().then(result => {
      if (active) {
        setProducts(result)
        setError(null)
      }
    }).catch(err => {
      if (active) setError(err instanceof Error ? err.message : "No fue posible cargar el catálogo.")
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const syncToUrl = () => {
      const handle = new URL(window.location.href).searchParams.get("producto")
      setSelected(products.find(item => item.handle === handle) ?? null)
    }
    syncToUrl()
    window.addEventListener("popstate", syncToUrl)
    return () => window.removeEventListener("popstate", syncToUrl)
  }, [products])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (selected && !dialog.open) dialog.showModal()
    if (!selected && dialog.open) dialog.close()
    dialog.querySelector(".neni-quick-dialog__content")?.scrollTo(0, 0)
  }, [selected])

  function openProduct(product: MedusaProduct, trigger: HTMLButtonElement) {
    openerRef.current = trigger
    const url = new URL(window.location.href)
    url.searchParams.set("producto", product.handle)
    window.history.pushState({ ...window.history.state, neniQuickView: true }, "", url)
    setSelected(product)
  }

  function closeProduct() {
    if (window.history.state?.neniQuickView) {
      window.history.back()
    } else {
      const url = new URL(window.location.href)
      url.searchParams.delete("producto")
      window.history.replaceState(window.history.state, "", url)
      setSelected(null)
    }
    openerRef.current?.focus({ preventScroll: true })
  }

  function captureTone(src: string, image: HTMLImageElement) {
    const tone = toneFromImage(image)
    if (tone) setTones(prev => prev[src] === tone ? prev : { ...prev, [src]: tone })
  }

  function toneStyle(product: MedusaProduct, src = getProductImage(product)): CSSProperties {
    const tone = (src && tones[src]) || fallbackTone(product.handle, src)
    return tone ? { "--flower-wash": tone.wash, "--flower-ink": tone.ink, "--flower-frame": tone.frame } as CSSProperties : {}
  }

  const selectedPrice = selected ? getProductPrice(selected) : undefined

  if (loading) return <p className="catalog-feedback" role="status">Estamos preparando las flores del taller…</p>
  if (error) return <p className="catalog-feedback" role="alert">No pudimos cargar el catálogo desde el taller. Verifica la conexión con Medusa y vuelve a intentarlo.</p>
  if (!products.length) return <p className="catalog-feedback">Pronto florecerán nuevos diseños por aquí.</p>

  return (
    <>
      {cartError && <p className="catalog-feedback" role="alert">{cartError}</p>}
      <div className="products-grid">
        {products.map((product, index) => {
          const [image, secondary] = productPhotos(product)
          const price = getProductPrice(product)
          const variantId = getProductVariantId(product)
          return (
            <article key={product.id} className="product-card" data-product-handle={product.handle} style={toneStyle(product)}>
              <div className="product-card__visual">
                <button type="button" className="product-card__media"
                  aria-haspopup="dialog" aria-label={`Ver detalles de ${product.title}`}
                  onClick={event => openProduct(product, event.currentTarget)}>
                  {image && <img src={image} alt={product.title} loading="lazy" decoding="async"
                    onLoad={event => captureTone(image, event.currentTarget)} />}
                  {secondary && <img className="product-card__secondary" src={secondary}
                    alt="" loading="lazy" decoding="async"
                    onError={event => { event.currentTarget.style.display = "none" }} />}
                  <span className="product-card__edition">{index < 3 ? "DESTACADO DEL TALLER" : "HECHO A MANO"}</span>
                  <span className="product-card__preview">Ver este diseño <span aria-hidden="true" className="link-arrow" /></span>
                </button>
              </div>
              <div className="product-card__content">
                <h3>{product.title}</h3>
                {product.metadata?.composition && <p className="composition">{product.metadata.composition}</p>}
                {product.description && <p className="product-card__description">{product.description}</p>}
                <div className="product-card__footer">
                  <strong>{price === undefined ? "Consultar" : formatCLP(price)}</strong>
                  <button type="button" disabled={!variantId || busy}
                    onClick={() => { if (variantId) void addItem(variantId, 1) }}>
                    {busy ? "Agregando…" : "Agregar +"}
                  </button>
                </div>
              </div>
            </article>
          )
        })}
      </div>
      <dialog ref={dialogRef} className="neni-dialog neni-quick-dialog" data-floral-scene style={selected ? toneStyle(selected, quickImages[gallery.index]) : {}}
        aria-labelledby="neni-quick-title"
        onClose={() => { if (selected) closeProduct() }}
        onClick={event => { if (event.target === dialogRef.current) dialogRef.current?.close() }}>
        <canvas className="floral-scene__canvas" aria-hidden="true" />
        {selected && (
          <>
            <div className="neni-dialog__header">
              <span className="section-kicker">UN DISEÑO DEL TALLER</span>
              <button type="button" className="neni-dialog__close" aria-label="Cerrar detalle" autoFocus
                onClick={() => dialogRef.current?.close()}>
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                  <path d="M4 4L14 14M14 4L4 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div className="neni-quick-dialog__content">
              <div className="neni-quick-dialog__gallery">
                <div className="neni-quick-dialog__frame">
                  {quickImages.map((image, index) => (
                    <img key={image} src={image} aria-hidden={index !== gallery.index}
                      alt={`${selected.title}, fotografía ${index + 1} de ${quickImages.length}`}
                      onLoad={event => captureTone(image, event.currentTarget)} />
                  ))}
                  {quickImages.length > 1 && (
                    <button type="button" className="gallery-play" onClick={gallery.toggle}
                      aria-label={gallery.playing ? "Pausar fotografías" : "Reproducir fotografías"}>
                      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
                        <circle cx="13" cy="13" r="11" fill="none" stroke="currentColor" opacity=".25" />
                        {gallery.playing && <circle key={gallery.index} className="gallery-progress"
                          style={{ animationDuration: slideDuration + "ms" }} cx="13" cy="13" r="11"
                          pathLength="1" fill="none" stroke="currentColor" strokeWidth="1.5" />}
                        <path fill="currentColor" d={gallery.playing ? "M9 8h3v10H9zM14 8h3v10h-3z" : "M10 7.5 18 13 10 18.5Z"} />
                      </svg>
                      <span aria-hidden="true">{gallery.index + 1} / {quickImages.length}</span>
                    </button>
                  )}
                </div>
                {quickImages.length > 1 && (
                  <div className="neni-quick-dialog__thumbnails" aria-label="Fotografías del diseño">
                    {quickImages.map((image, index) => (
                      <button key={image} type="button" aria-label={`Ver fotografía ${index + 1} de ${quickImages.length}`} aria-pressed={gallery.index === index} onClick={() => gallery.select(index)}>
                        <img src={image} alt="" loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="neni-quick-dialog__text">
                <h2 id="neni-quick-title">{selected.title}</h2>
                {selected.metadata?.composition && <p className="composition">{selected.metadata.composition}</p>}
                {selected.description && <p>{selected.description}</p>}
                <strong>{formatCLP(selectedPrice)}{selectedPrice !== undefined && <small> CLP</small>}</strong>
                <button type="button" disabled={!getProductVariantId(selected) || busy} onClick={() => {
                  const variant = getProductVariantId(selected)
                  if (variant) void addItem(variant, 1)
                }}>{busy ? "Agregando…" : "Agregar al carrito +"}</button>
              </div>
              <img className="neni-quick-dialog__ornament" src="/images/botanical/acuarela/bruma.svg" alt="" aria-hidden="true" />
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
