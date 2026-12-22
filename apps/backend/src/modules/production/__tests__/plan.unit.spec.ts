import { planDay } from "../plan"
import example from "../example.json"

const now = new Date("2030-01-05T15:00:00Z")
describe("Taller Neni", () => {
  it("consolida stock compartido, merma, presupuesto y packing ordenado", () => {
    const plan = planDay(example, now)
    expect(plan.issues).toEqual([])
    expect(plan).toMatchObject({ capacity: 90, minutes: 40, budgetCLP: 18000 })
    expect(plan.supplies[0]).toMatchObject({
      needed: 10, available: 8, missing: 2, yieldPerPack: 20, packs: 1,
      remaining: 18, wasteCLP: 720,
    })
    expect(plan.itinerary[0].ref).toBe("T-01")
    expect(plan.itinerary[0].packing[0]).toEqual({ sku: "Rosa", units: 5 })
  })
  it("aplica el corte en Santiago y no cuenta abastecimiento para hoy", () => {
    const plan = planDay(example, new Date("2030-01-07T17:00:00Z"))
    expect(plan.issues.join()).toMatch(/14:00.*stock físico/)
  })
  it("considera el domingo, los minutos y las unidades ya comprometidas", () => {
    const result = planDay({ ...example, date: "2030-01-06", committedMinutes: 52,
      recipes: [{ ...example.recipes[0], committedUnits: 2 }] }, now)
    expect(result.issues.join()).toMatch(/Domingo.*Cupo.*2 minutos/)
  })
  it("permite 180 minutos sin salir a comprar", () => {
    const data = structuredClone(example)
    data.materials[0].stock = 11
    expect(planDay(data, now)).toMatchObject({ capacity: 180, budgetCLP: 0 })
  })
  it("rechaza materiales duplicados y merma imposible", () => {
    expect(() => planDay({ ...example, materials: [...example.materials, example.materials[0]] })).toThrow(/duplicadas/)
    const data = structuredClone(example)
    data.materials[0].stock = 0
    expect(() => planDay(data)).toThrow(/Merma/)
  })
  it("rechaza recetas faltantes, porcentajes inválidos y cantidades negativas", () => {
    const data = structuredClone(example)
    data.orders[0].items[0].handle = "otra"
    expect(() => planDay(data)).toThrow(/receta/)
    data.materials[0].lossPercent = 100
    data.materials[0].stock = -1
    expect(() => planDay(data)).toThrow(/lossPercent/)
  })
})
