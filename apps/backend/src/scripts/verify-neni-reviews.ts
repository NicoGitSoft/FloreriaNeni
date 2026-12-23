import assert from "node:assert/strict"
import { randomBytes, randomUUID } from "node:crypto"
import { MedusaError } from "@medusajs/framework/utils"
import type { ExecArgs } from "@medusajs/framework/types"
import { POST as submit, GET as list } from "../api/store/neni/reviews/route"
import { POST as decide, GET as queue } from "../api/admin/neni/reviews/route"
import { REVIEWS } from "../modules/reviews"
import { signInvitation } from "../modules/reviews/invitation"
import type ReviewService from "../modules/reviews/service"

// Exercise the real Medusa module and PostgreSQL, with no public sales channel or email.
export default async function verifyReviews({ container }: ExecArgs) {
  if (process.env.NODE_ENV === "production" || process.env.NENI_ORDER_EMAILS === "true") {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Usar solo con la base de desarrollo y los correos desactivados.")
  }
  const key = randomBytes(32).toString("hex")
  process.env.NENI_REVIEW_SIGNING_KEY = key
  const service = container.resolve<ReviewService>(REVIEWS)
  const channel = randomUUID()
  const product = randomUUID()
  const created: string[] = []
  async function invite(expires: number) {
    const row = await service.createNeniReviews({
      order_id: randomUUID(), product_id: product, channel_id: channel,
      product_title: "Ramo de prueba", expires_at: new Date(Date.now() + expires),
    })
    created.push(row.id)
    return row.id
  }

  async function call(handler: typeof submit | typeof list | typeof decide | typeof queue,
    body = {}, query = {}, salesChannel: string = channel) {
    let result: { code: number; data: any } | undefined
    const res = {
      code: 200,
      setHeader() {},
      status(value: number) { this.code = value; return this },
      json(data: unknown) { result = { code: this.code, data } },
    }
    await handler({
      scope: container, body, query, publishable_key_context: { sales_channel_ids: [salesChannel] },
    } as never, res as never)
    assert.ok(result)
    return result
  }
  try {
    const id = await invite(60000)
    const input = { token: signInvitation(id, key), rating: 4, comment: "Con mucho cariño" }
    const expired = await invite(-60000)
    assert.equal((await call(submit, { ...input, token: signInvitation(expired, key) })).code, 410)
    assert.equal((await call(submit, input, {}, "different")).code, 410)
    assert.equal((await call(decide, { id, status: "published" })).code, 409)
    const responses = await Promise.all([call(submit, input), call(submit, input)])
    assert.deepEqual(responses.map(r => r.code).sort(), [201, 410])
    assert.deepEqual((await call(list)).data.ratings, [])
    const pending = await call(queue)
    assert.ok(pending.data.reviews.some((row: { id: string }) => row.id === id))
    assert.equal((await call(decide, { id, status: "published" })).code, 200)
    assert.deepEqual((await call(list)).data.ratings, [{ product_id: product, average: 4, count: 1 }])
    assert.deepEqual((await call(list, {}, {}, "different")).data.ratings, [])
    assert.deepEqual((await call(list, {}, { product_id: product })).data.reviews,
      [{ rating: 4, comment: input.comment }])
    assert.equal((await call(decide, { id, status: "hidden" })).code, 200)
    assert.deepEqual((await call(list)).data.ratings, [])
    console.log("Reseñas verificadas en PostgreSQL. Canal, vencimiento, concurrencia y moderación correctos.")
  } finally {
    if (created.length) await service.deleteNeniReviews(created)
  }
}
