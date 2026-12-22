import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { planDay } from "./src/modules/production/plan"
import example from "./src/modules/production/example.json"

const file = process.argv[2]
try {
  const plan = planDay(file ? JSON.parse(readFileSync(resolve(process.cwd(), "../..", file), "utf8")) : example)
  if (!file) console.log("DEMOSTRACIÓN · cantidades y costos ficticios")
  console.log(plan.date, "·", plan.minutes, "/", plan.capacity, "min · Compra proyectada CLP", plan.budgetCLP)
  console.table(plan.supplies.map(({ sku, available, needed, missing, packs, costCLP, wasteUnits, wasteCLP, remaining }) =>
    ({ sku, available, needed, missing, packs, costCLP, wasteUnits, wasteCLP, remaining })))
  for (const row of plan.itinerary) {
    console.log(row.time, row.ref, row.method, row.zone, row.minutes, "min")
    console.log(row.packing.map(item => "[ ] " + item.units + " × " + item.sku).join(" · "))
  }
  for (const issue of plan.issues) console.warn(issue)
  if (plan.issues.length) process.exitCode = 2
} catch (error) {
  console.error(error instanceof Error ? error.message : "Jornada inválida")
  process.exitCode = 1
}
