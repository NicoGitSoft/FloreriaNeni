import { createHmac, randomBytes } from 'node:crypto'
import { isIP } from 'node:net'
import {
  configureStoreSearch,
  defineMiddlewares,
  validateAndTransformBody,
  type MedusaNextFunction,
  type MedusaRequest,
  type MedusaResponse,
} from '@medusajs/framework/http'

import { checkoutRequestSchema } from './store/neni/checkout/validation'

const CHECKOUT_WINDOW_MS = 60_000
const CHECKOUT_MAX_REQUESTS = 20
const checkoutHits = new Map<string, { count: number; resetAt: number }>()
const rateSalt = randomBytes(32)
const analyticsHits = new Map<string, { count: number; resetAt: number }>()

function securityHeaders(
  _req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  next()
}

function checkoutRateLimit(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const events = req.originalUrl.split("?")[0].endsWith("/eventos")
  const hits = events ? analyticsHits : checkoutHits
  const now = Date.now()
  if (hits.size > 2000) {
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) {
        hits.delete(key)
      }
    }
  }

  // Opt in only on an isolated network where Caddy replaces this header.
  const forwarded = req.get('x-neni-client-ip')
  const clientIp = process.env.NENI_BEHIND_CADDY === 'true' && forwarded && isIP(forwarded)
    ? forwarded : req.socket.remoteAddress || 'unknown'

  // Identificador de límite volátil, nunca vinculado a los eventos.
  const bucket = events ? createHmac('sha256', rateSalt).update(clientIp).digest('hex') : clientIp
  const current = hits.get(bucket)
  if (!current || current.resetAt <= now) {
    if (!current && hits.size >= 4096) {
      res.setHeader('Retry-After', '60')
      return res.status(429).json({ message: 'Inténtalo nuevamente en un minuto.' })
    }
    hits.set(bucket, { count: 1, resetAt: now + CHECKOUT_WINDOW_MS })
    return next()
  }

  if (current.count >= (events ? 90 : CHECKOUT_MAX_REQUESTS)) {
    res.setHeader(
      'Retry-After',
      String(Math.ceil((current.resetAt - now) / 1000))
    )
    return res.status(429).json({
      message:
        'Demasiados intentos seguidos. Espera un minuto antes de volver a intentarlo.',
    })
  }

  current.count += 1
  return next()
}

// The seed's manual payment provider cannot certify a Webpay authorization.
function paymentsUnavailable(_req: MedusaRequest, res: MedusaResponse) {
  return res.status(503).json({
    message: 'Los pagos en línea aún no están habilitados. Tu carrito sigue disponible.',
  })
}

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  routes: [
    { method: ['POST'], matcher: '/store/neni/eventos', bodyParser: { sizeLimit: '12kb' }, middlewares: [checkoutRateLimit] },
    { method: ['POST'], matcher: '/store/carts/:id/complete', middlewares: [paymentsUnavailable] },
    { method: ['POST'], matcher: '/store/payment-collections', middlewares: [paymentsUnavailable] },
    { method: ['POST'], matcher: '/store/payment-collections/:id/payment-sessions', middlewares: [paymentsUnavailable] },
    {
      matcher: '/store/*',
      middlewares: [securityHeaders],
    },
    {
      method: ['POST'],
      matcher: '/store/search',
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
          },
        }),
      ],
    },
    { method: ['POST'], matcher: '/store/neni/reviews', middlewares: [checkoutRateLimit] },
    {
      method: ['POST'],
      matcher: '/store/neni/checkout',
      middlewares: [
        checkoutRateLimit,
        validateAndTransformBody(checkoutRequestSchema),
      ],
    },
  ],
})
