import type { ExecArgs } from "@medusajs/framework/types"
import { access, chmod, readFile, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"

import {
  ContainerRegistrationKeys,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"

import {
  createApiKeysWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows"


type ProductoNeni = {
  handle: string
  sku: string
  name: string
  price: number
  composition: string
  description: string
  images: string[]
  variable?: boolean
}


const productos: ProductoNeni[] = [
  {
    handle: "rosas-rojas-5u",
    sku: "NENI-ROSAS-ROJAS-5U",
    name: "Rosas Rojas (5 varas)",
    price: 18000,
    composition: "5 rosas rojas + follaje",
    description: "Cinco rosas rojas seleccionadas acompañadas de follaje fresco y envoltorio de taller Neni.",
    images: [
      "/images/products/rosas-rojas-5u.jpeg",
    ],
  },

  {
    handle: "rosas-rosadas-eucalipto",
    sku: "NENI-ROSAS-ROSADAS-EUCALIPTO",
    name: "Rosas Rosadas & Eucalipto",
    price: 18000,
    composition: "5 rosas rosadas + eucalipto",
    description: "Cinco rosas rosadas acompañadas por ramas aromáticas de eucalipto con textura y caída natural.",
    images: [
      "/images/products/rosas-rosadas-eucalipto-5u.jpeg",
    ],
  },

  {
    handle: "pink-neni",
    sku: "NENI-PINK-NENI",
    name: "Pink Neni",
    price: 20000,
    composition: "Selección en tonos rosados + follaje",
    description: "Composición delicada y luminosa en paleta rosada con flores frescas del día y sello Neni.",
    images: [
      "/images/products/pink-neni-1.jpeg",
      "/images/products/pink-neni-2.jpeg",
    ],
  },

  {
    handle: "tulipanes",
    sku: "NENI-TULIPANES",
    name: "Tulipanes",
    price: 26000,
    composition: "10 tulipanes frescos de estación",
    description: "Ramo de tulipanes seleccionados en tonalidades frescas y vibrantes según disponibilidad del taller.",
    images: [
      "/images/products/tulipanes.jpeg",
    ],
    variable: true,
  },

  {
    handle: "doce-rosas",
    sku: "NENI-12-ROSAS",
    name: "12 Rosas",
    price: 28000,
    composition: "12 rosas seleccionadas + follaje",
    description: "Doce rosas reunidas en un ramo clásico, expresivo y equilibrado con envoltorio Neni.",
    images: [
      "/images/products/12-rosas.jpeg",
    ],
  },

  {
    handle: "cucu-mix",
    sku: "NENI-CUCU-MIX",
    name: "Cucu Mix",
    price: 28000,
    composition: "Mix floral fresco del día + follaje",
    description: "Selección espontánea y colorida de flores frescas de estación armadas cada mañana en el taller.",
    images: [
      "/images/products/cucu-mix-1.jpeg",
      "/images/products/cucu-mix-2.jpeg",
      "/images/products/cucu-mix-3.jpeg",
      "/images/products/cucu-mix-4.jpeg",
      "/images/products/cucu-mix-5.jpeg",
    ],
    variable: true,
  },

  {
    handle: "girasoles",
    sku: "NENI-GIRASOLES",
    name: "Girasoles",
    price: 29000,
    composition: "Girasoles protagonistas + follaje",
    description: "Girasoles luminosos de tallo firme acompañados de follaje verde y presentación artesanal Neni.",
    images: [
      "/images/products/girasoles-1.jpeg",
      "/images/products/girasoles-2.jpeg",
    ],
  },

  {
    handle: "silvestre-atardecer",
    sku: "NENI-SILVESTRE-ATARDECER",
    name: "Silvestre Atardecer",
    price: 35000,
    composition: "Flores silvestres en tonos cálidos + follaje",
    description: "Diseño orgánico de aire silvestre con tonalidades cálidas de atardecer, texturas botánicas y movimiento natural.",
    images: [
      "/images/products/silvestre-atardecer.jpeg",
    ],
    variable: true,
  },

  {
    handle: "borgona",
    sku: "NENI-BORGONA",
    name: "Borgoña",
    price: 39000,
    composition: "Composición en tonos vino, burdeos y contraste botánico",
    description: "Ramo de carácter profundo en paleta borgoña y acentos florales intensos con acabado de autor.",
    images: [
      "/images/products/borgona.jpeg",
    ],
  },

  {
    handle: "camille",
    sku: "NENI-CAMILLE",
    name: "Camille",
    price: 42000,
    composition: "Diseño floral romántico de estación + follaje",
    description: "Composición armónica de inspiración romántica con flores principales de temporada y texturas suaves.",
    images: [
      "/images/products/camille.jpeg",
    ],
  },

  {
    handle: "jardin-mix",
    sku: "NENI-JARDIN-MIX",
    name: "Jardín Mix",
    price: 42000,
    composition: "20 varas variadas de estación + follaje",
    description: "Un jardín abundante y diverso con las mejores varas frescas del día combinadas con follaje botánico.",
    images: [
      "/images/products/jardin-mix-1.jpeg",
      "/images/products/jardin-mix-2.jpeg",
      "/images/products/jardin-mix-3.jpeg",
    ],
    variable: true,
  },

  {
    handle: "ophelia",
    sku: "NENI-OPHELIA",
    name: "Ophelia",
    price: 42000,
    composition: "Flores nobles en paleta suave y poética + follaje",
    description: "Arreglo etéreo y expresivo con capas florales delicadas, movimiento orgánico y estética de atelier.",
    images: [
      "/images/products/ophelia-1.jpeg",
      "/images/products/ophelia-2.jpeg",
      "/images/products/ophelia-3.jpeg",
    ],
  },

  {
    handle: "alegra",
    sku: "NENI-ALEGRA",
    name: "Alegra",
    price: 45000,
    composition: "Composición vibrante multicolor de alta presencia",
    description: "Ramo lleno de energía, color y volumen, creado con flores protagonistas de temporada para celebrar en grande.",
    images: [
      "/images/products/alegra-1.jpeg",
      "/images/products/alegra-2.jpeg",
      "/images/products/alegra-3.jpeg",
    ],
    variable: true,
  },

  {
    handle: "der-kuss",
    sku: "NENI-DER-KUSS",
    name: "Der Kuss",
    price: 46000,
    composition: "Diseño de autor inspirado en tonos cálidos y dorados",
    description: "Composición artística de contrastes ricos, texturas envolventes y presencia escultural.",
    images: [
      "/images/products/der-kuss.jpeg",
    ],
  },

  {
    handle: "musa",
    sku: "NENI-MUSA",
    name: "Musa",
    price: 46000,
    composition: "Selección floral premium de taller + follaje noble",
    description: "Diseño sofisticado de volumen generoso y silueta elegante, pensado para dejar una impresión memorable.",
    images: [
      "/images/products/musa.jpeg",
    ],
  },

  {
    handle: "corona-real",
    sku: "NENI-CORONA-REAL",
    name: "Corona Real",
    price: 89000,
    composition: "Gran arreglo floral de gala + follajes seleccionados",
    description: "Pieza floral imponente de gran formato, elaborada con abundancia de flores premium del taller Neni.",
    images: [
      "/images/products/corona-real.jpeg",
    ],
  },

  {
    handle: "love-bomb",
    sku: "NENI-LOVE-BOMB",
    name: "Love Bomb",
    price: 139000,
    composition: "Bouquet monumental de rosas y flores protagonistas",
    description: "Nuestra creación más espectacular: volumen extraordinario, máxima abundancia floral y presencia inolvidable.",
    images: [
      "/images/products/love-bomb.jpeg",
    ],
  },
]

async function writeStorefrontPublishableKey(newToken?: string) {
  if (process.env.NENI_SKIP_STOREFRONT_ENV_WRITE === "true") {
    if (newToken) {
      console.info(`[Neni Bootstrap] PUBLIC_MEDUSA_PUBLISHABLE_KEY=${newToken}`)
    }
    return
  }

  const envPath = resolve(process.cwd(), "../storefront/.env")
  try {
    await access(dirname(envPath))
  } catch {
    if (newToken) {
      console.info(`[Neni Bootstrap] Storefront fuera del contenedor. PUBLIC_MEDUSA_PUBLISHABLE_KEY=${newToken}`)
    }
    return
  }
  let envContents = ""

  try {
    envContents = await readFile(envPath, "utf8")
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error
    }
  }

  const currentToken = envContents.match(/^PUBLIC_MEDUSA_PUBLISHABLE_KEY=(.*)$/m)?.[1]
  const token =
    newToken ?? (currentToken || process.env.NENI_STORE_PUBLISHABLE_KEY)

  if (!token?.startsWith("pk_")) {
    throw new Error(
      "La publishable API key ya existe, pero no se puede recuperar en claro. " +
        "Restaura apps/storefront/.env o revoca esa key desde Admin antes de crear otra."
    )
  }

  const keyLine = `PUBLIC_MEDUSA_PUBLISHABLE_KEY=${token}`
  envContents = /^PUBLIC_MEDUSA_PUBLISHABLE_KEY=.*$/m.test(envContents)
    ? envContents.replace(/^PUBLIC_MEDUSA_PUBLISHABLE_KEY=.*$/m, keyLine)
    : `${envContents.trimEnd()}${envContents.trim() ? "\n" : ""}${keyLine}\n`

  await writeFile(envPath, envContents, { mode: 0o600 })
  await chmod(envPath, 0o600)
}


export default async function seedCatalogoNeni({
  container,
}: ExecArgs) {

  const logger =
    container.resolve(
      ContainerRegistrationKeys.LOGGER
    )

  const productService =
    container.resolve(
      Modules.PRODUCT
    )

  const salesChannelService =
    container.resolve(
      Modules.SALES_CHANNEL
    )

  const fulfillmentService =
    container.resolve(
      Modules.FULFILLMENT
    )

  const stockLocationService =
    container.resolve(
      Modules.STOCK_LOCATION
    )

  const apiKeyService =
    container.resolve(
      Modules.API_KEY
    )

  const link =
    container.resolve(
      ContainerRegistrationKeys.LINK
    )

  const query =
    container.resolve(
      ContainerRegistrationKeys.QUERY
    )

  const hasRelation = async (
    entity: string,
    id: string,
    relation: string,
    relatedId: string
  ) => {
    const { data } = await query.graph({
      entity,
      fields: ["id", `${relation}.id`],
      filters: { id },
    })
    const relatedRecords = data[0]?.[relation] as { id: string }[] | undefined
    return relatedRecords?.some((record) => record.id === relatedId) ?? false
  }


  const validHandles = new Set(productos.map((p) => p.handle))
  const allExistingProducts = await productService.listProducts({}, { take: 250 })
  const obsoleteIds = allExistingProducts
    .filter((p) => p.handle && !validHandles.has(p.handle))
    .map((p) => p.id)
  if (obsoleteIds.length > 0) {
    logger.info(`Eliminando ${obsoleteIds.length} productos antiguos fuera del catalogo v3.1...`)
    await productService.deleteProducts(obsoleteIds)
  }

  logger.info("Preparando recursos de desarrollo Neni...")

  const { data: existingRegions } = await query.graph({
    entity: "region",
    fields: ["id", "name", "currency_code", "countries.iso_2"],
  })

  const existingChileRegion = existingRegions.find(
    (candidate) => candidate.name === "Chile"
  )

  if (
    existingChileRegion &&
    (existingChileRegion.currency_code !== "clp" ||
      !existingChileRegion.countries?.some((country) => country?.iso_2 === "cl"))
  ) {
    throw new Error(
      'Ya existe una región "Chile" incompatible. Corrígela manualmente; el bootstrap no duplicará regiones.'
    )
  }

  let region: { id: string; name: string; currency_code: string } | undefined =
    existingChileRegion

  if (!region) {
    const { result } = await createRegionsWorkflow(container).run({
      input: {
        regions: [
          {
            name: "Chile",
            currency_code: "clp",
            countries: ["cl"],
            payment_providers: ["pp_system_default"],
          },
        ],
      },
    })
    region = {
      id: result[0].id,
      name: result[0].name,
      currency_code: result[0].currency_code,
    }
  }

  const salesChannels =
    await salesChannelService.listSalesChannels({
      name: "Neni Web",
    })

  let salesChannel = salesChannels[0]

  if (!salesChannel) {
    const { result } = await createSalesChannelsWorkflow(container).run({
      input: {
        salesChannelsData: [
          {
            name: "Neni Web",
            description: "Canal de ventas de la tienda Neni.",
          },
        ],
      },
    })
    salesChannel = result[0]
  }

  const stockLocations =
    await stockLocationService.listStockLocations({
      name: "Taller Neni",
    })

  let stockLocation = stockLocations[0]

  if (!stockLocation) {
    const { result } = await createStockLocationsWorkflow(container).run({
      input: {
        locations: [
          {
            name: "Taller Neni",
            address: {
              city: "Santiago",
              country_code: "CL",
              address_1: "",
            },
          },
        ],
      },
    })
    stockLocation = result[0]
  }

  if (
    !(await hasRelation(
      "stock_location",
      stockLocation.id,
      "sales_channels",
      salesChannel.id
    ))
  ) {
    await linkSalesChannelsToStockLocationWorkflow(container).run({
      input: {
        id: stockLocation.id,
        add: [salesChannel.id],
      },
    })
  }

  const { data: existingFulfillmentSets } = await query.graph({
    entity: "fulfillment_set",
    fields: ["id", "name"],
    filters: { name: "Taller Neni" },
  })

  let fulfillmentSet: { id: string } | undefined = existingFulfillmentSets[0]

  if (!fulfillmentSet) {
    const createdFulfillmentSet = await fulfillmentService.createFulfillmentSets({
      name: "Taller Neni",
      type: "shipping",
      service_zones: [
        {
          name: "Chile",
          geo_zones: [
            {
              country_code: "cl",
              type: "country",
            },
          ],
        },
      ],
    })
    fulfillmentSet = { id: createdFulfillmentSet.id }
  }

  if (
    !(await hasRelation(
      "stock_location",
      stockLocation.id,
      "fulfillment_sets",
      fulfillmentSet.id
    ))
  ) {
    await link.create({
      [Modules.STOCK_LOCATION]: {
        stock_location_id: stockLocation.id,
      },
      [Modules.FULFILLMENT]: {
        fulfillment_set_id: fulfillmentSet.id,
      },
    })
  }

  if (
    !(await hasRelation(
      "stock_location",
      stockLocation.id,
      "fulfillment_providers",
      "manual_manual"
    ))
  ) {
    await link.create({
      [Modules.STOCK_LOCATION]: {
        stock_location_id: stockLocation.id,
      },
      [Modules.FULFILLMENT]: {
        fulfillment_provider_id: "manual_manual",
      },
    })
  }

  const apiKeys =
    await apiKeyService.listApiKeys({
      title: "Neni Web Storefront",
      type: "publishable",
    })

  let apiKey = apiKeys[0]

  if (!apiKey) {
    const { result } = await createApiKeysWorkflow(container).run({
      input: {
        api_keys: [
          {
            title: "Neni Web Storefront",
            type: "publishable",
            created_by: "",
          },
        ],
      },
    })
    apiKey = result[0]
  }

  if (
    !(await hasRelation(
      "api_key",
      apiKey.id,
      "sales_channels",
      salesChannel.id
    ))
  ) {
    await linkSalesChannelsToApiKeyWorkflow(container).run({
      input: {
        id: apiKey.id,
        add: [salesChannel.id],
      },
    })
  }

  await writeStorefrontPublishableKey(
    apiKey.token?.startsWith("pk_") ? apiKey.token : undefined
  )

  const shippingProfiles =
    await fulfillmentService.listShippingProfiles({
      type: "default",
    })

  const shippingProfile = shippingProfiles[0]

  if (!shippingProfile) {
    throw new Error("No existe Shipping Profile default.")
  }

  const { data: [fulfillmentSetData] } = await query.graph({
    entity: "fulfillment_set",
    fields: ["id", "service_zones.id"],
    filters: { id: fulfillmentSet.id },
  })

  const serviceZone = fulfillmentSetData?.service_zones?.[0]

  if (!serviceZone) {
    throw new Error("El fulfillment set Neni no tiene una zona de servicio.")
  }

  const shippingOptions =
    await fulfillmentService.listShippingOptions({
      name: "Despacho Neni (desarrollo)",
    })

  if (!shippingOptions.length) {
    await createShippingOptionsWorkflow(container).run({
      input: [
        {
          name: "Despacho Neni (desarrollo)",
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: serviceZone.id,
          shipping_profile_id: shippingProfile.id,
          type: {
            label: "Standard",
            description: "Opción de fulfillment manual para desarrollo.",
            code: "standard",
          },
          prices: [
            {
              region_id: region.id,
              amount: 0,
            },
          ],
          rules: [
            {
              attribute: "enabled_in_store",
              value: "true",
              operator: "eq",
            },
            {
              attribute: "is_return",
              value: "false",
              operator: "eq",
            },
          ],
        },
      ],
    })
  }

  logger.info(`Región: ${region.name} (${region.currency_code.toUpperCase()})`)
  logger.info(`Sales Channel: ${salesChannel.name}`)
  logger.info(`Stock Location: ${stockLocation.name}`)
  logger.info(`Publishable API Key: ${apiKey.title}`)

  /*
   * PRODUCTS
   */

  for (const producto of productos) {

    const existentes =
      await productService.listProducts({
        handle: producto.handle,
      })


    if (existentes.length) {

      logger.info(
        `⏭ ${producto.name}: ya existe`
      )

      const existingProduct = existentes[0]
      if (
        !(await hasRelation(
          "product",
          existingProduct.id,
          "sales_channels",
          salesChannel.id
        ))
      ) {
        await link.create({
          [Modules.PRODUCT]: {
            product_id: existingProduct.id,
          },
          [Modules.SALES_CHANNEL]: {
            sales_channel_id: salesChannel.id,
          },
        })
      }

      continue
    }


    logger.info(
      `🌸 Creando ${producto.name}`
    )


    await createProductsWorkflow(
      container
    ).run({

      input: {

        products: [

          {
            title:
              producto.name,

            handle:
              producto.handle,

            description:
              producto.description,

            status:
              ProductStatus.PUBLISHED,

            shipping_profile_id:
              shippingProfile.id,


            /*
             * La media todavía vive en el
             * storefront.
             *
             * Guardamos sus rutas para
             * migrarlas posteriormente a
             * object storage.
             */

            metadata: {

              composition:
                producto.composition,

              variable_design:
                producto.variable ?? false,

              image_1:
                producto.images[0] ?? "",

              image_2:
                producto.images[1] ?? "",
            },


            options: [

              {
                title:
                  "Formato",

                values: [
                  "Único",
                ],
              },

            ],


            variants: [

              {
                title:
                  "Único",

                sku:
                  producto.sku,


                /*
                 * Temporal:
                 *
                 * primero validaremos catálogo
                 * + carrito.
                 *
                 * Después activaremos inventario
                 * real por Stock Location.
                 */

                manage_inventory:
                  false,


                options: {
                  Formato:
                    "Único",
                },


                prices: [

                  {
                    amount:
                      producto.price,

                    currency_code:
                      "clp",
                  },

                ],

              },

            ],


            sales_channels: [

              {
                id:
                  salesChannel.id,
              },

            ],

          },

        ],

      },

    })


    logger.info(
      `✅ ${producto.name}`
    )
  }


  logger.info("")
  logger.info(
    "🌸 Catálogo Neni finalizado."
  )
}