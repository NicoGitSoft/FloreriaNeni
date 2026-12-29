import { MedusaError, loadEnv, defineConfig } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

const isProdServerBoot =
  process.env.NODE_ENV === 'production' &&
  process.argv.some((arg) => arg === 'start')

const INSECURE_PLACEHOLDERS = new Set([
  'supersecret',
  'replace-with-random-secret',
  'ci-only-jwt-secret-not-for-production',
  'ci-only-cookie-secret-not-for-production',
])

function assertStrongSecret(name: string, value?: string) {
  if (!value || value.length < 32 || INSECURE_PLACEHOLDERS.has(value)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA,
      `[Seguridad Neni] ${name} es inválido o inseguro para producción. Define un secreto aleatorio de al menos 32 caracteres.`
    )
  }
}

if (isProdServerBoot) {
  if (!process.env.DATABASE_URL) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, '[Seguridad Neni] DATABASE_URL es obligatorio en producción.')
  }
  if (!process.env.REDIS_URL) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, '[Seguridad Neni] REDIS_URL es obligatorio en producción.')
  }
  assertStrongSecret('JWT_SECRET', process.env.JWT_SECRET)
  assertStrongSecret('COOKIE_SECRET', process.env.COOKIE_SECRET)
  if (process.env.JWT_SECRET === process.env.COOKIE_SECRET) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, 'JWT_SECRET y COOKIE_SECRET deben ser distintos.')
  }
  for (const key of ['STORE_CORS', 'ADMIN_CORS', 'AUTH_CORS']) {
    const origins = process.env[key]?.split(',').map(origin => origin.trim())
    if (!origins?.every(origin => /^https:\/\/[a-z0-9.-]+(:[0-9]+)?$/i.test(origin) && new URL(origin).origin === origin)) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, key + ' requiere orígenes HTTPS explícitos.')
    }
  }
}

const enableRedisModules =
  Boolean(process.env.REDIS_URL) &&
  process.env.NENI_ENABLE_REDIS_MODULES === 'true'

const workerMode =
  (process.env.MEDUSA_WORKER_MODE as 'shared' | 'worker' | 'server' | undefined) ??
  'shared'

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl: process.env.REDIS_URL,
    workerMode,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    },
  },
  admin: {
    disable:
      process.env.DISABLE_MEDUSA_ADMIN === 'true' || workerMode === 'worker',
    ...(process.env.MEDUSA_ADMIN_URL || process.env.MEDUSA_BACKEND_URL
      ? { backendUrl: process.env.MEDUSA_ADMIN_URL || process.env.MEDUSA_BACKEND_URL }
      : {}),
  },
  ...(enableRedisModules ? { featureFlags: { caching: true } } : {}),
  modules: [
    { resolve: './src/modules/reviews' },
    { resolve: './src/modules/inteligencia' },
    // Only public product photos belong on this origin. Keep the panel on its own host.
    ...(process.env.MEDUSA_BACKEND_URL && (process.env.NODE_ENV !== 'production' || process.env.NENI_LOCAL_MEDIA === 'true') ? [{
      resolve: '@medusajs/medusa/file',
      options: {
        providers: [{
          resolve: '@medusajs/medusa/file-local',
          id: 'local',
          options: { backend_url: process.env.MEDUSA_BACKEND_URL.replace(/\/$/, '') + '/static' },
        }],
      },
    }] : []),
    ...(process.env.NENI_ORDER_EMAILS === 'true' ? [{
      resolve: '@medusajs/medusa/notification',
      options: {
        providers: [
          { resolve: '@medusajs/medusa/notification-local', id: 'local', options: { channels: ['feed'] } },
          { resolve: './src/modules/workshop-email', id: 'neni-email', options: { channels: ['email'] } },
        ],
      },
    }] : []),
    ...(enableRedisModules ? [
      {
        resolve: '@medusajs/medusa/caching',
        options: {
          providers: [
            {
              resolve: '@medusajs/medusa/caching-redis',
              id: 'caching-redis',
              is_default: true,
              options: {
                redisUrl:
                  process.env.CACHE_REDIS_URL || process.env.REDIS_URL,
              },
            },
          ],
        },
      },
      {
        resolve: '@medusajs/medusa/event-bus-redis',
        options: {
          redisUrl: process.env.REDIS_URL,
        },
      },
      {
        resolve: '@medusajs/medusa/workflow-engine-redis',
        options: {
          redis: {
            redisUrl: process.env.REDIS_URL,
          },
        },
      },
      {
        resolve: '@medusajs/medusa/locking',
        options: {
          providers: [
            {
              resolve: '@medusajs/medusa/locking-redis',
              id: 'locking-redis',
              is_default: true,
              options: {
                redisUrl:
                  process.env.LOCKING_REDIS_URL || process.env.REDIS_URL,
              },
            },
          ],
        },
      },
    ] : []),
  ],
})
