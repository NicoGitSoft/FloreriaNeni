import test from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { execFileSync, spawnSync } from "node:child_process"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createHash } from "node:crypto"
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

test("el dominio se reserva una vez al año y los costos son solo de infraestructura", () => {
  const { plans } = estimate({})
  assert.equal(plans[0].three, 29970)
  assert.equal(plans[3].hosting, 29274)
  assert.equal(plans[3].year, 361278)
  assert.equal(plans[4].three, 1106370)
  assert.equal(estimate({ recargo: 0, dolar: 1000 }).plans[2].hosting, 20000)
  assert.equal(estimate({ extras: 10000 }).plans[1].three, 389970)
})

test("el modelo separa los bytes de Pages, VM e imagen y las dos velocidades", () => {
  const data = estimate({})
  assert.equal(data.pagesGB, 6.625)
  assert.equal(data.backupsGB, 15)
  assert.equal(data.telegramGB, 0.0045)
  assert.equal(data.apiGB, 0.127125)
  assert.equal(data.combinedGB, 35.131625)
  assert.equal(data.originGB, 15.131625)
  assert.equal(data.downloadMinutes, 2000 / 60)
  assert.equal(data.uploadMinutes, 10000 / 60)
  assert.equal(estimate({ sesiones: 0, imagenes: 0, mensajes: 0 }).combinedGB, 15)
  assert.equal(estimate({ fotos: 2 }).photosGB, 5)
})

test("las tasas y los divisores deben ser válidos", () => {
  for (const data of [{ conversion: 0 }, { web: 110 }, { descargas: -1 }, { bajada: 0 }, { dolar: NaN }]) {
    assert.throws(() => estimate(data))
  }
})

test("la calculadora incluye el modelo y no requiere scripts externos", () => {
  const html = execFileSync(process.execPath, ["scripts/neni-costos.mjs", "--html"], { encoding: "utf8" })
  assert.ok(html.includes(estimate.toString()))
  assert.ok(html.split("¿").length > 45)
  assert.doesNotMatch(html, /annualWithAds|pauta|publicidad/i)
  assert.doesNotMatch(html, /<script[^>]+src=/)
})

test("el retiro conserva la última copia válida y rechaza nombres, fechas o contenido incorrectos",
  { skip: process.platform !== "linux" }, t => {
    const folder = mkdtempSync(join(tmpdir(), "neni-retiro-"))
    t.after(() => rmSync(folder, { recursive: true, force: true }))
    // Simular el transporte de SFTP sin llaves ni servicios externos en CI.
    writeFileSync(join(folder, "sftp"), `#!/bin/bash
set -eu
read -ra args
[[ \${args[0]} == get ]]
cp -- "$FIXTURES/\${args[-2]##*/}" "\${args[-1]}"
`, { mode: 0o700 })
    const run = () => spawnSync("bash", [
      "scripts/neni-retirar-copia.sh", "neni-prueba", join(folder, "destino"),
    ], { encoding: "utf8", env: { ...process.env, PATH: folder + ":" + process.env.PATH, FIXTURES: folder } })
    const stamp = new Date().toISOString().slice(0, 19).replace(/[-:]/g, "")
    const valid = "neni-" + stamp + "Z-abcdefgh.tar.age"
    const digest = createHash("sha256").update("abc").digest("hex")
    const manifest = name => writeFileSync(join(folder, "latest"), digest + " 3 " + name + "\n")
    manifest("../otro")
    assert.match(run().stderr, /Nombre de copia inválido/)
    manifest("neni-20000101T120000Z-abcdefgh.tar.age")
    assert.match(run().stderr, /fuera del intervalo/)
    manifest(valid)
    writeFileSync(join(folder, valid), "abc")
    assert.match(run().stdout, /Descarga verificada/)
    assert.match(run().stdout, /ya verificada/)
    for (const content of ["ab", "abd"]) {
      const invalid = valid.replace("abcdefgh", "abcde123")
      manifest(invalid)
      writeFileSync(join(folder, invalid), content)
      assert.match(run().stderr, /cuarentena/)
      assert.equal(readFileSync(join(folder, "destino", valid), "utf8"), "abc")
    }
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
