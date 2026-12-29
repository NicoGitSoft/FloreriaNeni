import { galleryPhotos } from "./productPhotos"

// In a static export only the server-side build may contact the workshop.
const staticVisitor = !import.meta.env.SSR && import.meta.env.NENI_VITRINA
const backendUrl = staticVisitor ? "" :
  (
    import.meta.env.PUBLIC_MEDUSA_BACKEND_URL ??
    "http://127.0.0.1:9000"
  ).replace(/\/$/, "")

const publishableKey = staticVisitor ? "" :
  import.meta.env.PUBLIC_MEDUSA_PUBLISHABLE_KEY

if (!staticVisitor && !publishableKey) {
  throw new Error(
    "Falta PUBLIC_MEDUSA_PUBLISHABLE_KEY en apps/storefront/.env"
  )
}

const baseHeaders = {
  "x-publishable-api-key": publishableKey,
}

export class StoreError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

type MedusaFetchOptions = {
  method?: "GET" | "POST" | "DELETE"
  body?: unknown
}

async function medusaFetch<T>(
  path: string,
  options: MedusaFetchOptions = {}
): Promise<T> {
  if (staticVisitor) throw new Error("La vitrina funciona sin conexión al taller.")
  const response = await fetch(
    `${backendUrl}${path}`,
    {
      method: options.method ?? "GET",

      headers: {
        ...baseHeaders,
        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),
      },

      signal:
        typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
          ? AbortSignal.timeout(12_000)
          : undefined,

      body:
        options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
    }
  )

  if (!response.ok) {
    const body = await response.json().catch(() => null) as {
      message?: unknown
      errors?: { message?: unknown }[]
    } | null
    const detail =
      (typeof body?.message === "string" && body.message) ||
      (typeof body?.errors?.[0]?.message === "string" && body.errors[0].message) ||
      "No pudimos procesar la solicitud."

    throw new StoreError(response.status, response.status >= 500
      ? "El taller no está disponible en este momento. Vuelve a intentarlo."
      : detail.slice(0, 240))
  }

  const text = await response.text()

  if (!text) {
    return undefined as T
  }

  return JSON.parse(text) as T
}


/* =========================================================
   REGIONS
   ========================================================= */

export type MedusaRegion = {
  id: string
  name: string
  currency_code: string
}

let chileRegionPromise: Promise<MedusaRegion> | null = null

export async function getChileRegion():
Promise<MedusaRegion> {
  if (chileRegionPromise) {
    return chileRegionPromise
  }

  chileRegionPromise = (async () => {
    const data =
      await medusaFetch<{
        regions: MedusaRegion[]
      }>("/store/regions?limit=50")

    const chile =
      data.regions.find(
        region =>
          region.name === "Chile" &&
          region.currency_code === "clp"
      )

    if (!chile) {
      throw new Error(
        "No se encontró la región Chile / CLP en Medusa."
      )
    }

    return chile
  })().catch((err) => {
    chileRegionPromise = null
    throw err
  })

  return chileRegionPromise
}


/* =========================================================
   PRODUCTS
   ========================================================= */

export type MedusaCalculatedPrice = {
  calculated_amount?: number
  currency_code?: string
}

export type MedusaVariant = {
  id: string
  title: string
  sku?: string | null

  calculated_price?:
    MedusaCalculatedPrice
}

export type NeniProductMetadata = {
  composition?: string
  variable_design?: boolean

  image_1?: string
  image_2?: string
  fotos_originales?: boolean | string
}

export type MedusaProduct = {
  id: string
  title: string
  handle: string

  description?: string | null
  thumbnail?: string | null
  images?: { url: string; rank?: number }[] | null

  metadata?:
    NeniProductMetadata | null

  variants?: MedusaVariant[]
}

export async function getProducts(requireComplete = false):
Promise<MedusaProduct[]> {
  const chile =
    await getChileRegion()

  const params =
    new URLSearchParams({
      limit: "100",
      region_id: chile.id,
      country_code: "cl",

      fields:
        "*variants.calculated_price,+metadata,*images",
    })

  const data =
    await medusaFetch<{
      products: MedusaProduct[]
      count: number
    }>(
      `/store/products?${params.toString()}`
    )

  if (requireComplete && data.count !== data.products.length) {
    throw new Error("El catálogo está paginado. Revisa el límite antes de publicar la vitrina.")
  }
  return data.products
}

export function getProductPrice(
  product: MedusaProduct
): number | undefined {
  return product
    .variants?.[0]
    ?.calculated_price
    ?.calculated_amount
}

export function productPhotos(product: MedusaProduct) {
  return galleryPhotos(product, backendUrl)
}

export function getProductImage(product: MedusaProduct): string | undefined {
  return productPhotos(product)[0]
}

export function getProductVariantId(
  product: MedusaProduct
): string | undefined {
  return product.variants?.[0]?.id
}


/* =========================================================
   CART
   ========================================================= */

export type MedusaCartLineItem = {
  product_handle?: string
  id: string

  variant_id?: string

  title?: string
  product_title?: string
  variant_title?: string

  thumbnail?: string | null

  quantity: number

  unit_price?: number
  total?: number
}

export type NeniCheckoutMetadata = {
  fulfillment_method?: "pickup" | "delivery"
  requested_date?: string
  gift_message?: string
  recipient_name?: string
  recipient_phone?: string
  first_name?: string
  last_name?: string
  phone?: string
}

export type MedusaAddress = {
  first_name?: string | null
  last_name?: string | null
  address_1?: string | null
  address_2?: string | null
  city?: string | null
  province?: string | null
  postal_code?: string | null
  country_code?: string | null
  phone?: string | null
}

export type MedusaCart = {
  id: string
  completed_at?: string | null

  region_id?: string
  currency_code?: string
  email?: string | null
  metadata?: (Record<string, unknown> & {
    neni_checkout?: NeniCheckoutMetadata
  }) | null
  shipping_address?: MedusaAddress | null

  items?: MedusaCartLineItem[]

  promotions?: { code: string; is_automatic: boolean }[]
  original_total?: number
  discount_total?: number
  subtotal?: number
  total?: number
}

export type NeniCheckoutInput = {
  first_name: string
  last_name: string
  email: string
  phone: string
  fulfillment_method: "pickup" | "delivery"
  requested_date: string
  gift_message?: string
  delivery_address?: {
    recipient_name?: string
    recipient_phone?: string
    address_1: string
    address_2?: string
    city: string
    province?: string
    postal_code?: string
  }
}

export function getChileTodayForDateInput(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value ?? ""

  return `${part("year")}-${part("month")}-${part("day")}`
}

export async function createCart():
Promise<MedusaCart> {
  const chile =
    await getChileRegion()

  const data =
    await medusaFetch<{
      cart: MedusaCart
    }>(
      "/store/carts",
      {
        method: "POST",

        body: {
          region_id: chile.id,
        },
      }
    )

  return data.cart
}

export async function getCart(
  cartId: string
): Promise<MedusaCart> {
  const data =
    await medusaFetch<{
      cart: MedusaCart
    }>(
      `/store/carts/${encodeURIComponent(cartId)}`
    )

  return data.cart
}

export async function changeCoupon(cartId: string, code: string, remove: boolean) {
  const { cart } = await medusaFetch<{ cart: MedusaCart }>(
    `/store/carts/${encodeURIComponent(cartId)}/promotions`,
    { method: remove ? "DELETE" : "POST", body: { promo_codes: [code] } }
  )
  return cart
}

export async function saveNeniCheckout(
  cartId: string,
  checkout: NeniCheckoutInput
): Promise<MedusaCart> {
  const data = await medusaFetch<{ cart: MedusaCart }>(
    "/store/neni/checkout",
    {
      method: "POST",
      body: {
        cart_id: cartId,
        ...checkout,
      },
    }
  )

  return data.cart
}

export async function addCartItem(
  cartId: string,
  variantId: string,
  quantity: number
): Promise<MedusaCart> {
  await medusaFetch(
    `/store/carts/${encodeURIComponent(cartId)}/line-items`,
    {
      method: "POST",

      body: {
        variant_id: variantId,
        quantity,
      },
    }
  )

  return getCart(cartId)
}

export async function updateCartItem(
  cartId: string,
  lineItemId: string,
  quantity: number
): Promise<MedusaCart> {
  await medusaFetch(
    `/store/carts/${encodeURIComponent(cartId)}/line-items/${encodeURIComponent(lineItemId)}`,
    {
      method: "POST",

      body: {
        quantity,
      },
    }
  )

  return getCart(cartId)
}

export async function removeCartItem(
  cartId: string,
  lineItemId: string
): Promise<MedusaCart> {
  await medusaFetch(
    `/store/carts/${encodeURIComponent(cartId)}/line-items/${encodeURIComponent(lineItemId)}`,
    {
      method: "DELETE",
    }
  )

  return getCart(cartId)
}


/* =========================================================
   FORMATTERS
   ========================================================= */

export function formatCLP(
  amount?: number
): string {
  if (amount === undefined) {
    return "Consultar"
  }

  return new Intl.NumberFormat(
    "es-CL",
    {
      style: "currency",
      currency: "CLP",
      maximumFractionDigits: 0,
    }
  ).format(amount)
}

export function getInstagramPhotos() {
  return medusaFetch<{ photos: { url: string; image: string }[] }>("/store/neni/instagram")
}

export type ProductRating = { demo?: boolean; product_id: string; count: number; average: number }
export type Review = { rating: number; comment: string }

export function getSeason() {
  return medusaFetch<{ unavailable: string[] }>("/store/neni/temporada")
}

export function getRatings() {
  return medusaFetch<{ ratings: ProductRating[] }>("/store/neni/reviews")
}

export function getReviews(productId: string) {
  return medusaFetch<{ reviews: Review[] }>("/store/neni/reviews?product_id=" + encodeURIComponent(productId))
}

export function sendReview(token: string, review: Review) {
  return medusaFetch<{ status: "pending" }>("/store/neni/reviews", {
    method: "POST", body: { token, ...review },
  })
}
