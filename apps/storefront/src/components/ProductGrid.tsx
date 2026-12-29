import { track, endView, mediaFields, view } from "../lib/signals"
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react"
import { BouquetReviews, Score } from "./BouquetReviews"
import { previewPhoto } from "../lib/productPhotos"
import { whatsapp } from "../lib/contact"
import { fallbackTone, toneFromImage, type FloralTone } from "../lib/floralPalette"
import {
  formatCLP, productPhotos, getProductImage, getProductPrice, getProductVariantId,
  getProducts, getRatings, getSeason, type ProductRating, type MedusaProduct,
} from "../lib/medusa"
import { useBouquetGallery } from "./useBouquetGallery"
import type { useCart } from "./CartContext"
import type { Showcase } from "../lib/showcase"

const herbarium = "/images/botanical/acuarela/"
const dividers = ["azahar", "malvas", "guirnalda", "amapolas", "jazmin", "nomeolvides", "glicina", "ramillete"]

function CatalogMargins({ count }: { count: number }) {
  // Reserve the gutters for artwork. Short search results need fewer sprigs.
  const left = ["clematide", "amapolas", "enredadera", "cosmos", "campanulas", "bruma", "clematide", "peonia", "sauce"]
  const right = ["enredadera", "malvas", "bruma", "clematide", "jazmin", "nomeolvides", "olivo", "amapolas", "campanulas"]
  const plants = Math.ceil(count / 2)
  return <>{[left, right].map((side, i) =>
    <div className={"botanic-rail " + (i ? "right" : "left")} key={i} aria-hidden="true">
      {side.slice(0, plants).map((name, j) =>
        <div className="rail-plant" key={name + j}>
          <span data-plant={name} />
        </div>)}
    </div>
  )}</>
}

function searchable(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
}

type CatalogProps =
  | { cart: ReturnType<typeof useCart>; showcase?: never }
  | { showcase: Showcase; cart?: never }

export default function ProductGrid({ cart, showcase }: CatalogProps) {
  const [search, setSearch] = useState("")
  const [order, setOrder] = useState("original")
  const [closed, setClosed] = useState<string[]>([])
  const [ratings, setRatings] = useState(new Map<string, ProductRating>())
  const [products, setProducts] = useState<MedusaProduct[]>(showcase?.products ?? [])
  const [loading, setLoading] = useState(!showcase)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<MedusaProduct | null>(null)
  const quickImages = selected ? productPhotos(selected) : []
  const gallery = useBouquetGallery(selected?.handle, quickImages.length)
  const [tones, setTones] = useState<Record<string, FloralTone>>({})
  const dialogRef = useRef<HTMLDialogElement>(null)
  const openerRef = useRef<HTMLButtonElement | null>(null)
  const busy = cart?.busy
  const cartError = cart?.error

  useEffect(() => {
    if (showcase) return
    let active = true
    getSeason().then(data => {
      if (active) setClosed(data.unavailable)
    }).catch(() => { /* Checkout revalidates the requested date. */ })
    getRatings().then(({ ratings }) => {
      if (active) setRatings(new Map(ratings.map(score => [score.product_id, score])))
    }).catch(() => { /* The catalog remains usable when ratings are unavailable. */ })
    getProducts().then(result => {
      if (active) {
        setProducts(result)
        setError(null)
      }
    }).catch(err => {
      if (active) setError(err instanceof Error ? err.message : "No fue posible cargar el catálogo.")
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [showcase])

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
    if (selected && !showcase) {
      window.dispatchEvent(new Event("neni-close-intervals"))
      view({kind:"open",product:selected.handle})
    } else endView()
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

  const query = searchable(search.trim())
  const visible = products.filter(product =>
    searchable([product.title, product.metadata?.composition, product.description].join(" ")).includes(query)
  )
  if (order === "title") visible.sort((a, b) => a.title.localeCompare(b.title, "es-CL"))
  if (order === "asc" || order === "desc") {
    visible.sort((a, b) => {
      const left = getProductPrice(a)
      const right = getProductPrice(b)
      if (left === undefined || right === undefined) return Number(left === undefined) - Number(right === undefined)
      return order === "asc" ? left - right : right - left
    })
  }

  useEffect(()=>{
    if(!query||showcase)return
    const id=window.setTimeout(()=>track({kind:"search",results:visible.length===0?"none":visible.length===1?"one":visible.length<=5?"few":"many"}),600)
    return ()=>clearTimeout(id)
  },[query,visible.length,showcase])

  const selectedScore = selected && ratings.get(selected.id)
  const selectedPrice = selected ? getProductPrice(selected) : undefined

  if (loading) return <p className="catalog-feedback" role="status">Estamos preparando las flores del taller…</p>
  if (error) return <p className="catalog-feedback" role="alert">No pudimos cargar la colección.{" "}
    <a href={whatsapp("Hola, Neni. ¿Qué ramos tienen disponibles?")}>Consultar por WhatsApp</a></p>
  if (!products.length) return <p className="catalog-feedback">Pronto florecerán nuevos diseños por aquí.</p>

  return (
    <>
      {cartError && <p className="catalog-feedback" role="alert">{cartError}</p>}
      <div className="collection-tools">
        <label>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
          </svg>
          <input aria-label="Buscar en la colección" type="search" placeholder="Buscar un ramo o una flor"
            value={search} onChange={event => setSearch(event.target.value)} />
        </label>
        <span role="status">{visible.length === 1 ? "1 diseño" : visible.length + " diseños"}</span>
        <select aria-label="Ordenar colección" value={order} onChange={event => setOrder(event.target.value)}>
          <option value="original">Selección del taller</option>
          <option value="asc">Menor precio primero</option>
          <option value="desc">Mayor precio primero</option>
          <option value="title">Nombre, A a Z</option>
        </select>
      </div>
      {!visible.length && <p className="catalog-feedback">No encontramos ese diseño.{" "}
        <button type="button" onClick={() => setSearch("")}>Ver toda la colección</button></p>}
      <div className="products-grid">
        {visible.map((product, index) => {
          const [image, secondary] = productPhotos(product)
          const score = ratings.get(product.id)
          const price = getProductPrice(product)
          const offSeason = closed.includes(product.handle)
          const variantId = getProductVariantId(product)
          return (
            <Fragment key={product.id}>
              <article className="product-card" data-product-handle={product.handle}
                data-filtered={!!query} data-sort={order==="title"?"name":order} style={toneStyle(product)}>
                <div className="product-card__visual">
                  <button type="button" className="product-card__media"
                    aria-haspopup="dialog" aria-label={`Ver detalles de ${product.title}`}
                    onClick={event => openProduct(product, event.currentTarget)}>
                    {image && <img src={previewPhoto(image)} alt={product.title} loading="lazy" decoding="async"
                      onLoad={event => captureTone(image, event.currentTarget)} />}
                    {secondary && <img className="product-card__secondary" src={previewPhoto(secondary)}
                      alt="" loading="lazy" decoding="async"
                      onError={event => { event.currentTarget.style.display = "none" }} />}
                    <span className="product-card__edition">{products.indexOf(product) < 3 ? "DESTACADO DEL TALLER" : "HECHO A MANO"}</span>
                    <span className="product-card__preview">Ver este diseño <span aria-hidden="true" className="link-arrow" /></span>
                  </button>
                </div>
                <div className="product-card__content">
                  <h3>{product.title}</h3>
                  {score && <Score score={score} />}
                  {product.metadata?.composition && <p className="composition">{product.metadata.composition}</p>}
                  {product.description && <p className="product-card__description">{product.description}</p>}
                  <div className="product-card__footer">
                    <strong>{price === undefined ? "Consultar" : formatCLP(price)}</strong>
                    {showcase ? <a className="showcase-chat" aria-label={`Consultar por ${product.title} en WhatsApp`}
                      href={whatsapp(`Hola, Neni. Me interesa el ramo ${product.title}. ¿Qué fechas tienen disponibles?`)}>Consultar</a> :
                    <button type="button" disabled={offSeason || !variantId || busy}
                      onClick={() => { if (variantId) void cart.addItem(variantId, 1, product.handle) }}>
                      {offSeason ? "Fuera de temporada" : busy ? "Agregando…" : "Agregar +"}
                    </button>}
                  </div>
                </div>
              </article>
              {(index + 1) % 2 === 0 && index + 1 < visible.length && (
                <div className="petal-break" aria-hidden="true">
                  <span data-plant={dividers[Math.floor(index / 2) % dividers.length]} />
                </div>
              )}
            </Fragment>
          )
        })}
        {!query && (
          <a href={herbarium + "coleccion.html"} className="herbarium-link">
            <span className="herbarium-bouquet" aria-hidden="true">
              <span data-plant="malvas" />
              <span data-plant="anemona" />
              <span data-plant="amapolas" />
            </span>
            <span>El herbario de Neni</span>
            <small>Explorar las acuarelas <span className="link-arrow" aria-hidden="true" /></small>
          </a>
        )}
        {visible.length > 0 && <CatalogMargins count={visible.length} />}
      </div>
      <dialog ref={dialogRef} className="neni-dialog neni-quick-dialog" style={selected ? toneStyle(selected, quickImages[gallery.index]) : {}}
        aria-labelledby="neni-quick-title"
        onKeyDown={event => {
          if (quickImages.length < 2 || event.metaKey || event.ctrlKey || event.altKey) return
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault()
            gallery.step(event.key === "ArrowLeft" ? -1 : 1,"keyboard")
          }
        }}
        onClose={() => { if (selected) closeProduct() }}
        onClick={event => { if (event.target === dialogRef.current) dialogRef.current?.close() }}>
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
                    <img key={image} data-bouquet={selected.handle} data-mode={index===gallery.index?gallery.mode:undefined} data-index={index} src={index === gallery.index ? image : previewPhoto(image)} aria-hidden={index !== gallery.index}
                      alt={`${selected.title}, fotografía ${index + 1} de ${quickImages.length}`}
                      onLoad={event => captureTone(image, event.currentTarget)} />
                  ))}
                  {quickImages.length > 1 && (
                    <>
                      <button type="button" className="gallery-step previous" aria-label="Foto anterior"
                        onClick={e => gallery.step(-1, e.detail===0?"keyboard":(e.nativeEvent as PointerEvent).pointerType==="touch"?"tap":"arrow")} />
                      <button type="button" className="gallery-step next" aria-label="Foto siguiente"
                        onClick={e => gallery.step(1, e.detail===0?"keyboard":(e.nativeEvent as PointerEvent).pointerType==="touch"?"tap":"arrow")} />
                    </>
                  )}
                </div>
                {quickImages.length > 1 && (
                  <div className="neni-quick-dialog__thumbnails" aria-label="Fotografías del diseño">
                    {quickImages.map((image, index) => (
                      <button key={image} type="button" aria-pressed={gallery.index === index}
                        aria-label={index === gallery.index
                          ? (gallery.playing ? "Pausar fotografías" : "Reanudar fotografías")
                          : `Ver fotografía ${index + 1} de ${quickImages.length}`}
                        onClick={() => {
                          if(index===gallery.index&&gallery.playing) track({kind:"pause",product:selected.handle,...mediaFields(image,index)})
                          gallery.select(index)
                        }}>
                        <img src={previewPhoto(image)} alt="" loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="neni-quick-dialog__text">
                <h2 id="neni-quick-title">{selected.title}</h2>
                {selected.metadata?.composition && <p className="composition">{selected.metadata.composition}</p>}
                {selected.description && <p>{selected.description}</p>}
                {selectedScore && <BouquetReviews key={selected.id} score={selectedScore} />}
                <strong>{formatCLP(selectedPrice)}{selectedPrice !== undefined && <small> CLP</small>}</strong>
                {cart && <button type="button" disabled={closed.includes(selected.handle) || !getProductVariantId(selected) || busy} onClick={() => {
                  const variant = getProductVariantId(selected)
                  if (variant) void cart.addItem(variant, 1, selected.handle)
                }}>{closed.includes(selected.handle) ? "Fuera de temporada" : busy ? "Agregando…" : "Agregar al carrito +"}</button>}
                <a className="ask-workshop" href={whatsapp(`Hola, Neni. Me gustaría consultar por el ramo ${selected.title}.`)}
                  target="_blank" rel="noopener noreferrer">Consultar este ramo por WhatsApp</a>
              </div>
              <img className="neni-quick-dialog__ornament" src="/images/botanical/acuarela/bruma.svg" alt="" aria-hidden="true" />
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
