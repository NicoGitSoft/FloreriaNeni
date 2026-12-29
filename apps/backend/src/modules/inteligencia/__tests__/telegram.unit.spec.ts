import { afterNine, identify, notify } from "../telegram"

describe("Bot privado de Neni, sin salir a internet", () => {
  const original = process.env
  const fake = "99999999:" + "q".repeat(34)
  const nonce = "af".repeat(10)
  beforeEach(() => {
    process.env = {
      ...original,
      NENI_TELEGRAM_TOKEN: fake,
      NENI_TELEGRAM_CHAT_ID: "123456",
      NENI_TELEGRAM_PAIR: nonce,
    }
    delete process.env.NENI_TELEGRAM_TOKEN_FILE
    jest.spyOn(global, "fetch").mockRejectedValue(new Error(fake))
  })
  afterEach(() => {
    jest.restoreAllMocks()
    process.env = original
  })
  it("respeta el cambio de hora en Chile", () => {
    expect(afterNine(new Date("2026-01-01T11:59Z"))).toBe(false)
    expect(afterNine(new Date("2026-01-01T12:00Z"))).toBe(true)
    expect(afterNine(new Date("2026-07-01T12:59Z"))).toBe(false)
    expect(afterNine(new Date("2026-07-01T13:00Z"))).toBe(true)
  })
  it("rechaza token de ejemplo y chat de grupo antes del envío", async () => {
    process.env.NENI_TELEGRAM_TOKEN = fake + "FICTICIO"
    await expect(notify("prueba")).rejects.toThrow("BotFather")
    process.env.NENI_TELEGRAM_TOKEN = fake
    process.env.NENI_TELEGRAM_CHAT_ID = "-101"
    await expect(notify("prueba")).rejects.toThrow("privado")
    expect(fetch).not.toHaveBeenCalled()
  })
  it("vincula por código reciente, descarta otros usuarios", async () => {
    const f = jest.mocked(fetch)
    const message = {
      chat: { id: 123456, type: "private" },
      from: { id: 123456 },
      date: Date.now() / 1000,
      text: "/start " + nonce,
    }
    f.mockResolvedValueOnce(Response.json({ ok: true, result: { username: "demo_bot" } }))
    f.mockResolvedValueOnce(
      Response.json({ ok: true, result: [{ message: { ...message, text: "/start" } }, { message }] }),
    )
    await expect(identify()).resolves.toContain("CHAT_ID=123456")
  })
  it("no revela el token en excepciones y verifica la respuesta", async () => {
    await expect(notify("prueba")).rejects.toThrow(
      /^Telegram no confirmó la solicitud. Revisa el chat y la configuración privada.$/,
    )
    jest.mocked(fetch).mockResolvedValueOnce(Response.json({ ok: true, result: { chat: { id: 123456 } } }))
    await expect(notify("prueba")).resolves.toBeUndefined()
    expect(fetch).toHaveBeenLastCalledWith(
      expect.stringMatching(/^https:\/\/api\.telegram\.org\/bot.*\/sendMessage$/),
      expect.objectContaining({ method: "POST", redirect: "error" }),
    )
  })
})
