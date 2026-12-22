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

function securityHeaders(
  _req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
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
  const now = Date.now()
  if (checkoutHits.size > 2000) {
    for (const [key, entry] of checkoutHits) {
      if (entry.resetAt <= now) {
        checkoutHits.delete(key)
      }
    }
  }

  const rawForwarded =
    req.headers['cf-connecting-ip'] ?? req.headers['x-forwarded-for']
  const forwardedIp = Array.isArray(rawForwarded)
    ? rawForwarded[0]?.trim()
    : rawForwarded?.split(',')[0]?.trim()
  const clientIp = forwardedIp || req.ip || 'unknown'

  const current = checkoutHits.get(clientIp)
  if (!current || current.resetAt <= now) {
    checkoutHits.set(clientIp, { count: 1, resetAt: now + CHECKOUT_WINDOW_MS })
    return next()
  }

  if (current.count >= CHECKOUT_MAX_REQUESTS) {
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

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  routes: [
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
