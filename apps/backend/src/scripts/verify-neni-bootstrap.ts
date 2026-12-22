import type { ExecArgs } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  MedusaError,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"

const expectedProductHandles = [
  "rosas-rojas-5u",
  "rosas-rosadas-eucalipto",
  "pink-neni",
  "tulipanes",
  "doce-rosas",
  "cucu-mix",
  "girasoles",
  "silvestre-atardecer",
  "borgona",
  "camille",
  "jardin-mix",
  "ophelia",
  "alegra",
  "der-kuss",
  "musa",
  "corona-real",
  "love-bomb",
]

const expectedCatalogPrices: Record<string, number> = {
  "rosas-rojas-5u": 18000,
  "rosas-rosadas-eucalipto": 18000,
  "pink-neni": 20000,
  "tulipanes": 26000,
  "doce-rosas": 28000,
  "cucu-mix": 28000,
  "girasoles": 29000,
  "silvestre-atardecer": 35000,
  "borgona": 39000,
  "camille": 42000,
  "jardin-mix": 42000,
  "ophelia": 42000,
  "alegra": 45000,
  "der-kuss": 46000,
  "musa": 46000,
  "corona-real": 89000,
  "love-bomb": 139000,
}

export default async function verifyNeniBootstrap({
  container,
}: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const productService = container.resolve(Modules.PRODUCT)
  const salesChannelService = container.resolve(Modules.SALES_CHANNEL)
  const stockLocationService = container.resolve(Modules.STOCK_LOCATION)
  const apiKeyService = container.resolve(Modules.API_KEY)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const productMatches = await Promise.all(
    expectedProductHandles.map((handle) =>
      productService.listProducts({
        handle,
        status: ProductStatus.PUBLISHED,
      })
    )
  )
  const [, publishedProductCount] = await productService.listAndCountProducts({
    status: ProductStatus.PUBLISHED,
  })
  const activeProductCount = productMatches.reduce(
    (count, matches) => count + matches.length,
    0
  )
  const duplicateProductHandles = productMatches.filter(
    (matches) => matches.length !== 1
  ).length

  const { data: regions } = await query.graph({
    entity: "region",
    fields: ["id", "name", "currency_code", "countries.iso_2"],
  })
  const chileRegions = regions.filter((region) => region.name === "Chile")
  const validChileRegions = chileRegions.filter(
    (region) =>
      region.currency_code === "clp" &&
      region.countries?.some((country) => country?.iso_2 === "cl")
  )
  const { data: catalogProducts } = await query.graph({
    entity: "product",
    fields: [
      "handle",
      "variants.sku",
      "variants.price_set.prices.amount",
      "variants.price_set.prices.currency_code",
    ],
    filters: { handle: expectedProductHandles },
  })
  const catalogPricesPreserved = Object.entries(expectedCatalogPrices).filter(
    ([handle, expectedAmount]) => {
      const product = catalogProducts.find((candidate) => candidate.handle === handle)
      return product?.variants?.some((variant) =>
        variant.price_set?.prices?.some(
          (price) =>
            price?.currency_code === "clp" &&
            Number(price?.amount) === expectedAmount
        )
      )
    }
  ).length

  const salesChannels = await salesChannelService.listSalesChannels({
    name: "Neni Web",
  })
  const stockLocations = await stockLocationService.listStockLocations({
    name: "Taller Neni",
  })
  const publishableApiKeys = await apiKeyService.listApiKeys({
    title: "Neni Web Storefront",
    type: "publishable",
  })

  const counts = [
    ["Productos Neni activos", activeProductCount, 17],
    ["Productos publicados totales", publishedProductCount, 17],
    ["Regiones Chile", chileRegions.length, 1],
    ["Regiones Chile CLP con país CL", validChileRegions.length, 1],
    ["Sales Channel Neni Web", salesChannels.length, 1],
    ["Stock Location Taller Neni", stockLocations.length, 1],
    ["Publishable API Key Neni Web Storefront", publishableApiKeys.length, 1],
    ["Handles de producto duplicados o ausentes", duplicateProductHandles, 0],
    ["Precios CLP del catálogo preservados", catalogPricesPreserved, 17],
  ] as const

  for (const [label, actual, expected] of counts) {
    logger.info(`[Bootstrap smoke] ${label}: ${actual} (esperado: ${expected})`)
  }
  const mismatches = counts.filter(([, actual, expected]) => actual !== expected)
  if (mismatches.length) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "La verificación de bootstrap Neni encontró conteos inesperados."
    )
  }

  logger.info("[Bootstrap smoke] Sin duplicados; conteos exactos verificados.")
}
