// Tablas gestionadas por migraciones SQL. Los informes cruzan varios módulos Medusa.
export default class InsightsService {
  get retentionDays() {
    const days = Number(process.env.NENI_ANALYTICS_DAYS)
    return Number.isInteger(days) && days >= 1 && days <= 365 ? days : 30
  }
  get retentionMonths() {
    const months = Number(process.env.NENI_ANALYTICS_MONTHS)
    return Number.isInteger(months) && months >= 1 && months <= 36 ? months : 12
  }
}
