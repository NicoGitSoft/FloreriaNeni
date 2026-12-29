export function dayShift(date: string, offset: number) {
  const d = new Date(date + "T00:00:00Z")
  d.setUTCDate(d.getUTCDate() + offset)
  return d.toISOString().slice(0, 10)
}
export function range(from: string, to: string) {
  // Días civiles de Chile, incluyendo medianoches con salto de hora.
  const days = 1 + (Date.parse(to) - Date.parse(from)) / 86400000
  return {
    from,
    to,
    days,
    params: [from, to] as [string, string],
    sql: (field: string) =>
      field +
      " >= (?::date::timestamp at time zone 'America/Santiago') and " +
      field +
      " < ((?::date + 1)::timestamp at time zone 'America/Santiago')",
  }
}
export type Range = ReturnType<typeof range>
export function previous(period: Range) {
  return range(dayShift(period.from, -period.days), dayShift(period.from, -1))
}
