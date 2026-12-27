// Local, disposable test database only. Never send customer data or make a charge.
import assert from "node:assert/strict"
import { existsSync } from "node:fs"

const key = process.env.PUBLIC_MEDUSA_PUBLISHABLE_KEY
assert.ok(key?.startsWith("pk_"), "Falta la clave pública de la base de prueba")
async function store(path, body, expected = 200, method = body ? "POST" : "GET") {
  const response = await fetch("http://127.0.0.1:9000/store/" + path, {
    method,
    headers: { "x-publishable-api-key": key, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  })
  assert.equal(response.status, expected, path + " HTTP " + response.status)
  return response.json()
}

const season = await store("neni/temporada")
assert.deepEqual(Object.keys(season), ["unavailable"])
assert.ok(Array.isArray(season.unavailable) && season.unavailable.every(handle => typeof handle === "string"))
const privatePlan = await fetch("http://127.0.0.1:9000/admin/neni/produccion", { redirect: "error" })
assert.equal(privatePlan.status, 401)
assert.ok(Array.isArray((await store("neni/reviews")).ratings))
assert.ok(Array.isArray((await store("neni/instagram")).photos))
await store("neni/reviews", { rating: 5, status: "published" }, 400)
const { regions } = await store("regions")
const region = regions.find(r => r.name === "Chile" && r.currency_code === "clp")
assert.ok(region)
const { products } = await store(`products?limit=100&region_id=${region.id}&fields=*variants.calculated_price,%2Bmetadata,*images`)
assert.ok(products.length >= 17)
for (const product of products) {
  assert.ok(product.variants[0].calculated_price.calculated_amount > 0)
  assert.ok(product.thumbnail || product.images?.length || existsSync("apps/storefront/public" + product.metadata?.image_1), product.handle)
}
const { cart } = await store("carts", { region_id: region.id })
const path = "carts/" + cart.id
const data = { cart_id: cart.id, first_name: "Prueba", last_name: "Local",
  phone: "+56900000000", email: "test@example.invalid", requested_date: new Date(Date.now()+86400000).toISOString().slice(0,10),
  fulfillment_method: "pickup" }
await store("neni/checkout", data, 400)
const variant = products.find(p => p.handle === "ophelia").variants[0]
await store(path + "/line-items", { variant_id: variant.id, quantity: 1 })
await store("neni/checkout", { ...data, total: 1 }, 400)
if (process.argv.includes("--lab")) {
  const promo = path + "/promotions"
  const body = { promo_codes: ["AMOR10"] }
  await store(promo, { promo_codes: ["NOPRUEBA000"] }, 400)
  const { cart: discounted } = await store(promo, body)
  assert.equal(discounted.total, 37800)
  assert.equal(discounted.discount_total, 4200)
  assert.ok(discounted.promotions.some(p => p.code === "AMOR10"))
  const { cart: cleared } = await store(promo, body, 200, "DELETE")
  assert.equal(cleared.total, 42000)
  console.log("Cupón de preventa aplicado y retirado en Medusa")
}
await store("neni/checkout", { ...data, fulfillment_method: "delivery",
  delivery_address: { city: "Santiago", address_1: "Prueba 123", recipient_name: "Sol Flores", recipient_phone: "+56900000001" } })
const delivery = (await store(path)).cart
assert.equal(delivery.shipping_address.city, "Santiago")
assert.equal(delivery.shipping_address.first_name, "Sol Flores")
assert.equal(delivery.shipping_address.phone, "+56900000001")
assert.equal(delivery.metadata.neni_checkout.phone, data.phone)
await store("neni/checkout", { ...data, gift_message: "Con cariño" })
const saved = (await store(path)).cart
assert.equal(saved.metadata.neni_checkout.fulfillment_method, "pickup")
assert.equal(saved.metadata.neni_checkout.gift_message, "Con cariño")
assert.ok(!saved.shipping_address?.address_1)
assert.ok(!saved.metadata.neni_checkout.recipient_name)
assert.equal(saved.total, 42000)
await store("payment-collections", { cart_id: cart.id }, 503)
await store(path + "/complete", {}, 503)
assert.ok(!(await store(path)).cart.completed_at)
console.log("Catálogo, CLP, carrito, despacho, retiro y bloqueo de cobro verificados")
