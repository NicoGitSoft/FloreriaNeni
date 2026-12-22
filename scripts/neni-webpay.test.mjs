import test from "node:test"
import assert from "node:assert/strict"
import { authorizeOnce } from "./neni-webpay-test.mjs"

const expected = { amount: 1000, token: "fixture", buyOrder: "N01", sessionId: "S01" }
const ok = { status: "AUTHORIZED", amount: 1000, response_code: 0, buy_order: "N01", session_id: "S01" }
test("retorno inválido y retornos simultáneos", async () => {
  let calls = 0
  const confirm = authorizeOnce({ async commit() { calls++; return ok } }, expected)
  assert.throws(() => confirm("otro"))
  assert.equal(calls, 0)
  assert.deepEqual(await Promise.all([confirm("fixture"), confirm("fixture")]), [true, true])
  assert.equal(calls, 1)
})
for (const change of [{ amount: 1 }, { status: "FAILED" }, { response_code: -1 }, { buy_order: "otro" }, { session_id: "otra" }]) {
  test("rechaza diferencia de " + Object.keys(change)[0], async () => {
    const confirm = authorizeOnce({ async commit() { return { ...ok, ...change } } }, expected)
    assert.equal(await confirm("fixture"), false)
  })
}
test("consulta el estado tras un timeout sin volver a cobrar", async () => {
  const confirm = authorizeOnce({ async commit() { throw new Error("timeout") }, async status() { return ok } }, expected)
  assert.equal(await confirm("fixture"), true)
})
