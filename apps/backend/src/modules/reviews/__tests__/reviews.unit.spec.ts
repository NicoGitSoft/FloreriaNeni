import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import orderEmails from "../../../subscribers/order-emails"
import { REVIEWS } from ".."
import { responseSchema, signInvitation, verifyInvitation } from "../invitation"
import { WorkshopEmail } from "../../workshop-email"

const secret = "test".repeat(10)
const origin = "https://laboratorio.example.org"
const order = {
  id: "order_mock", display_id: 12, status: "completed", email: "buyer@example.invalid",
  currency_code: "clp", sales_channel_id: "sc_mock", total: 60000, shipping_total: 0,
  metadata: { neni_checkout: { requested_date: "2030-01-01", fulfillment_method: "pickup" } },
  items: [1, 2].map(quantity => ({ title: "Pink Neni", product_id: "prod_mock", quantity, total: quantity * 20000 })),
}
const createNotifications = jest.fn()
const graph = jest.fn()
const createNeniReviews = jest.fn()
const listNeniReviews = jest.fn()
const dependencies = {
  [ContainerRegistrationKeys.QUERY]: { graph },
  [Modules.NOTIFICATION]: { createNotifications },
  [REVIEWS]: { listNeniReviews, createNeniReviews },
}
const trigger = (name: string) => orderEmails({
  event: { name, data: { id: order.id } },
  container: { resolve: (key: string) => dependencies[key] },
} as unknown as Parameters<typeof orderEmails>[0])

beforeEach(() => {
  jest.clearAllMocks()
  jest.replaceProperty(process, "env", {
    NENI_ORDER_EMAILS: "true", NENI_REVIEW_SIGNING_KEY: secret, NENI_STOREFRONT_ORIGIN: origin,
  })
  graph.mockResolvedValue({ data: [order] })
  listNeniReviews.mockResolvedValue([])
  createNeniReviews.mockImplementation(input => ({ ...input, id: "invite_1", status: "invited" }))
})
afterEach(() => { jest.restoreAllMocks() })

it("leaves notifications off by default", async () => {
  process.env.NENI_ORDER_EMAILS = "false"
  await trigger("order.placed")
  expect(graph).not.toHaveBeenCalled()
})

it("confirms order lines, totals and delivery without asking for a review", async () => {
  await trigger("order.placed")
  const notification = createNotifications.mock.calls[0][0]
  expect(notification.to).toBe(order.email)
  expect(notification.data.text).toContain("2 × Pink Neni")
  expect(notification.data.text).toContain("60.000")
  expect(notification.data.text).toContain("Retiro en Metro")
  expect(notification.data.text).toContain("2030-01-01")
  expect(notification.data.text).not.toContain("/opinar/")
  expect(createNeniReviews).not.toHaveBeenCalled()
})

it("deduplicates products and retries, binding the invitation to the order and channel", async () => {
  await trigger("order.completed")
  const invitation = createNeniReviews.mock.results[0].value
  expect(invitation).toMatchObject({ order_id: order.id, product_id: "prod_mock", channel_id: order.sales_channel_id })
  expect(invitation.expires_at.getTime() - Date.now()).toBeGreaterThan(29 * 86400000)
  listNeniReviews.mockResolvedValue([invitation])
  await trigger("order.completed")
  expect(createNeniReviews).toHaveBeenCalledTimes(1)
  expect(createNotifications.mock.calls[0][0]).toEqual(createNotifications.mock.calls[1][0])
  expect(createNotifications.mock.calls[0][0].data.text).toContain(origin + "/opinar/#" + signInvitation(invitation.id, secret))
  listNeniReviews.mockResolvedValue([{ ...invitation, status: "pending" }])
  await trigger("order.completed")
  expect(createNotifications).toHaveBeenCalledTimes(2)
})

it("skips cancelled orders, uncompleted orders and expired invitations", async () => {
  for (const status of ["canceled", "pending"]) {
    graph.mockResolvedValueOnce({ data: [{ ...order, status }] })
    await trigger("order.completed")
  }
  listNeniReviews.mockResolvedValue([{ product_id: "prod_mock", status: "invited", expires_at: new Date(0) }])
  await trigger("order.completed")
  expect(createNotifications).not.toHaveBeenCalled()
})

it("rejects changed links, out-of-range ratings and publication attempts", () => {
  const token = signInvitation("invite_1", secret)
  expect(verifyInvitation(token, secret)).toBe("invite_1")
  expect(verifyInvitation(token.replace("invite_1", "invite_2"), secret)).toBeNull()
  expect(verifyInvitation(token)).toBeNull()
  const input = { token, rating: 4, comment: "Hermoso" }
  expect(responseSchema.safeParse(input).success).toBe(true)
  for (const invalid of [{ status: "published" }, { rating: 6 }, { rating: 0 }, { rating: 2.5 }, { comment: "x".repeat(601) }]) {
    expect(responseSchema.safeParse({ ...input, ...invalid }).success).toBe(false)
  }
})

it("issues a single idempotent request to the mail provider with mocked transport", async () => {
  const send = jest.spyOn(global, "fetch").mockResolvedValue(Response.json({ id: "mock" }))
  process.env.NENI_RESEND_API_KEY = "mock"
  process.env.NENI_EMAIL_FROM = "taller@example.invalid"
  await trigger("order.placed")
  const notice = createNotifications.mock.calls[0][0]
  await expect(new WorkshopEmail().send(notice)).resolves.toEqual({ id: "mock" })
  expect(send).toHaveBeenCalledWith("https://api.resend.com/emails", expect.objectContaining({
    headers: expect.objectContaining({ "Idempotency-Key": notice.idempotency_key }),
  }))
})
