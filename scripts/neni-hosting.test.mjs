import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { estimate } from "./neni-costos.mjs"

test("campaña y semana se modelan por separado, sin sumar pedidos dos veces", () => {
  const model = estimate({})
  assert.equal(model.weekly, 75)
  assert.equal(model.weeklyVisitors, 60)
  assert.equal(model.campaign, 2500)
  assert.equal(model.arrivals, 50)
  assert.equal(model.active, 10)
  assert.equal(estimate({ evento: 0 }).weekly, 75)
  assert.equal(estimate({ web: 0 }).campaign, 0)
})

test("el dominio se paga una vez por año y la pauta solo en su escenario", () => {
  const { plans, ads } = estimate({})
  assert.equal(ads, 1095000)
  assert.equal(plans[0].three, 29970)
  assert.equal(plans[0].annualWithAds, 1104990)
  assert.equal(plans[3].hosting, 29274)
  assert.equal(plans[4].annualWithAds, 1463790)
  assert.equal(plans[4].extraOrders, 4)
  assert.equal(estimate({ recargo: 0, dolar: 1000 }).plans[2].hosting, 20000)
  assert.equal(estimate({ dias: 0 }).perOrder, null)
})

test("las tasas y los divisores deben ser válidos", () => {
  for (const data of [{ conversion: 0 }, { web: 110 }, { dias: -1 }, { aporte: 0 }, { dolar: NaN }]) {
    assert.throws(() => estimate(data))
  }
})

test("la calculadora incluye el modelo y no requiere scripts externos", () => {
  const html = execFileSync(process.execPath, ["scripts/neni-costos.mjs", "--html"], { encoding: "utf8" })
  assert.ok(html.includes(estimate.toString()))
  assert.doesNotMatch(html, /<script[^>]+src=/)
})

test("el perfil de producción no publica puertos y conserva las fotos", () => {
  const compose = readFileSync("infra/prod/compose.prod.yaml", "utf8")
  assert.doesNotMatch(compose, /^\s*(ports:|network_mode:\s*host)/m)
  assert.match(compose, /neni_media_prod:\/app\/apps\/backend\/\.medusa\/server\/static/)
  assert.match(compose, /profiles: \["tunnel"\]/)
  const proxy = readFileSync("infra/prod/Caddyfile", "utf8")
  assert.match(proxy, /@store path \/store\/\* \/health\n/)
  assert.match(proxy, /respond 404/)
})
