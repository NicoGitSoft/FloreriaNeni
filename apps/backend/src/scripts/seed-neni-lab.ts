import type { ExecArgs } from "@medusajs/framework/types"
import {
  ApplicationMethodAllocation, ApplicationMethodTargetType, ApplicationMethodType,
  MedusaError, Modules, PromotionStatus, PromotionType,
} from "@medusajs/framework/utils"
import { createPromotionsWorkflow } from "@medusajs/medusa/core-flows"
import { REVIEWS } from "../modules/reviews"
import type ReviewService from "../modules/reviews/service"

const samples = [
  ["pink-neni", "Los tonos rosados eran justo los que quería. A mi hermana le encantó la sorpresa."],
  ["girasoles", "Llegaron preciosos y bien protegidos. Los girasoles llenaron de luz el comedor."],
  ["tulipanes", "Me gustó ver cómo se abrían los tulipanes con los días. La tarjeta quedó muy linda."],
]
const campaign_identifier = "neni-lab-san-valentin-2027"
const code = "AMOR10"
// Último instante para ingresar la compra, independiente del día solicitado para despacho.
const deadline = new Date("2027-02-13T00:00:00-03:00")

export default async function seedLab({ container }: ExecArgs) {
  if (process.env.NODE_ENV === "production" || process.env.NENI_ORDER_EMAILS === "true" ||
      !process.env.DATABASE_URL ||
      !["localhost", "127.0.0.1", "[::1]"].includes(new URL(process.env.DATABASE_URL).hostname)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "El laboratorio requiere una base local de desarrollo y correos desactivados.")
  }
  const [channel] = await container.resolve(Modules.SALES_CHANNEL).listSalesChannels({ name: "Neni Web" })
  const products = await container.resolve(Modules.PRODUCT).listProducts({ handle: samples.map(([handle]) => handle) })
  if (!channel || products.length !== samples.length) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Prepara primero el catálogo con pnpm neni:bootstrap.")

  const promos = container.resolve(Modules.PROMOTION)
  const [existing] = await promos.listPromotions({ code })
  let [campaign] = await promos.listCampaigns({ campaign_identifier: [campaign_identifier] })
  if (existing && (!campaign || existing.campaign_id !== campaign.id)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "AMOR10 ya pertenece a otra promoción. No se modificó.")
  }
  if (!existing && new Date() < deadline) {
    campaign ??= await promos.createCampaigns({
      name: "Laboratorio · Preventa San Valentín 2027",
      campaign_identifier, starts_at: new Date(), ends_at: deadline,
    })
    await createPromotionsWorkflow(container).run({ input: { promotionsData: [{
      code, type: PromotionType.STANDARD, status: PromotionStatus.ACTIVE,
      campaign_id: campaign.id, is_automatic: false,
      application_method: {
        type: ApplicationMethodType.PERCENTAGE, target_type: ApplicationMethodTargetType.ORDER,
        allocation: ApplicationMethodAllocation.ACROSS, value: 10,
      },
    }] } })
    console.log("Creado AMOR10 · preventa hasta el 12 de febrero de 2027 inclusive.")
  }

  const reviews = container.resolve<ReviewService>(REVIEWS)
  for (const [index, [handle, comment]] of samples.entries()) {
    const product = products.find(item => item.handle === handle)!
    const order_id = "demo-neni-" + handle
    // Respetar las decisiones de moderación incluso al volver a ejecutar el laboratorio.
    if ((await reviews.listNeniReviews({ order_id })).length) continue
    await reviews.createNeniReviews({
      order_id, product_id: product.id, product_title: product.title, channel_id: channel.id,
      rating: 5, status: "published", expires_at: deadline,
      comment: `Usuario ${index + 1} · Demostración — ${comment}`,
    })
    console.log("Creada reseña de prueba para", product.title)
  }
  console.log("Laboratorio preparado. Las promociones y reseñas existentes se conservaron.")
}
