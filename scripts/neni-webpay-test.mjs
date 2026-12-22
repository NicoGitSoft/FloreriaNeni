// Local Webpay Plus integration harness. No production credentials or Medusa orders.
import sdk from "transbank-sdk"
import { randomUUID } from "node:crypto"
import { createServer } from "node:http"
import { pathToFileURL } from "node:url"

const origin = "http://127.0.0.1:4319"

export function authorizeOnce(tx, expected) {
  let current
  return token => {
    if (!token || token !== expected.token) throw new Error("Retorno inválido")
    current ??= (async () => {
      // A network timeout is ambiguous. Reconcile instead of sending a second commit.
      const response = await tx.commit(token).catch(() => tx.status(token))
      return response.status === "AUTHORIZED" && response.response_code === 0 &&
        response.amount === expected.amount && response.buy_order === expected.buyOrder &&
        response.session_id === expected.sessionId
    })()
    return current
  }
}

async function run() {
  const { WebpayPlus, Options, IntegrationCommerceCodes, IntegrationApiKeys, Environment } = sdk
  const tx = new WebpayPlus.Transaction(new Options(
    IntegrationCommerceCodes.WEBPAY_PLUS, IntegrationApiKeys.WEBPAY, Environment.Integration
  ))
  const buyOrder = "NENI" + Date.now()
  const sessionId = randomUUID()
  const amount = 1000
  const { url, token } = await tx.create(buyOrder, sessionId, amount, origin + "/retorno")
  if (new URL(url).origin !== Environment.Integration || !/^[a-z0-9]+$/i.test(token) || /["<>]/.test(url)) {
    throw new Error("Respuesta de integración inesperada")
  }
  const initial = await tx.status(token)
  if (initial.status !== "INITIALIZED" || initial.amount !== amount ||
      initial.buy_order !== buyOrder || initial.session_id !== sessionId) {
    throw new Error("No se pudo verificar la transacción de integración")
  }
  if (process.argv.includes("--check")) {
    console.log("Webpay Integración · INITIALIZED · monto, orden y sesión verificados")
    return
  }
  const confirm = authorizeOnce(tx, { token, buyOrder, sessionId, amount })
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store")
    res.setHeader("Referrer-Policy", "no-referrer")
    res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; form-action " + Environment.Integration)
    res.setHeader("Content-Type", "text/html; charset=utf-8")
    if (req.headers.host !== new URL(origin).host) return res.writeHead(400).end()
    const path = new URL(req.url, origin)
    if (path.pathname === "/" && req.method === "GET") {
      return res.end(`<form method="post" action="${url}"><input type="hidden" name="token_ws" value="${token}"><button>Probar $1.000 CLP ficticios en Webpay Integración</button></form>`)
    }
    if (path.pathname !== "/retorno" || !["GET","POST"].includes(req.method)) return res.writeHead(404).end()
    try {
      let data = ""
      for await (const chunk of req) {
        data += chunk
        if (data.length > 4096) return res.writeHead(413).end()
      }
      const params = req.method === "POST" ? new URLSearchParams(data) : path.searchParams
      if (params.has("TBK_TOKEN") || !params.has("token_ws")) return res.end("Prueba anulada o expirada.")
      const ok = await confirm(params.get("token_ws"))
      res.end(ok ? "Prueba autorizada. No se creó un pedido." : "Prueba sin autorización verificable.")
    } catch {
      res.writeHead(400).end("No se pudo confirmar la prueba.")
    }
  })
  server.listen(4319, "127.0.0.1", () => console.log("Abre " + origin + " · Solo integración · Ctrl+C para salir"))
  setTimeout(() => server.close(), 600000).unref()
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  run().catch(() => {
    console.error("Webpay Integración no respondió con una transacción válida. Comprueba acceso a Transbank.")
    process.exitCode = 1
  })
}
