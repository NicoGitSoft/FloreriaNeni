import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"
import assert from "node:assert/strict"

const root = "apps/storefront/dist-vitrina"
const files = readdirSync(root, { recursive: true }).filter(file => statSync(join(root, file)).isFile())
const html = readFileSync(join(root, "index.html"), "utf8")
const products = [...html.matchAll(/data-product-handle="([^"]+)"/g)].map(match => match[1])
assert.ok(products.length && new Set(products).size === products.length, "Faltan ramos o hay identificadores repetidos")
assert.match(html, /data-static-gallery="true"/)
assert.match(html, /https:\/\/wa\.me\//)
assert.doesNotMatch(html, /href="\/checkout|class="cart-trigger"/)
for (const page of ["checkout", "opinar"]) {
  assert.match(readFileSync(join(root, page, "index.html"), "utf8"), /url=\/#flores/)
}
assert.ok(files.length <= 20000, "Se superó el límite de archivos de Pages Free.")
if (files.length > 1000) console.warn("Para más de 1.000 archivos utiliza Wrangler en lugar del panel.")
for (const file of files) {
  const path = join(root, file)
  assert.ok(statSync(path).size <= 25 * 1024 * 1024, "Supera el límite de Pages " + file)
  assert.doesNotMatch(file, /(^|\/)\.env|\.(?:dump|pem|key|bak|sql|age)$/i)
  if (/\.(?:js|html|json)$/.test(file)) {
    const localApi = /pk_[a-z0-9]{10,}|https?:\/\/(?:localhost|127\.0\.0\.1):\d+/i
    assert.ok(!localApi.test(readFileSync(path, "utf8")), "Revisa la referencia a la API local en " + file)
  }
}
console.log("Vitrina verificada · " + products.length + " ramos y " + files.length + " archivos")
console.log(products.join(", "))
