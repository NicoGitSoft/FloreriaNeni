// Private to Medusa. Stock is counted in whole usable units, including portions of a bunch.
function supply(name: string, price: number, opts: {
  pack?: number, unit?: string, from?: number, to?: number, estimate?: boolean, format?: string
} = {}) {
  return {
    name, price, pack: opts.pack ?? 10, unit: opts.unit ?? "vara",
    from: opts.from ?? 1, to: opts.to ?? 12, estimate: opts.estimate ?? false,
    format: opts.format ?? "paquete",
  }
}

const estimate = { estimate: true }
const rose = { format: "caja", pack: 25 }
const winter = { from: 4, to: 10 }
const wrap = { ...estimate, pack: 20, unit: "hoja" }
const ribbon = { ...estimate, format: "rollo", pack: 25, unit: "m" }
export const supplies = {
  roja: supply("Rosa roja", 21000, rose),
  rosada: supply("Rosa rosada", 21000, rose),
  blanca: supply("Rosa blanca", 21000, rose),
  miniRosa: supply("Mini rosa rosada", 12000, estimate),
  miniCrema: supply("Mini rosa crema", 12000, estimate),
  tulipanR: supply("Tulipán rosado", 14000, estimate),
  tulipanB: supply("Tulipán blanco", 14000, estimate),
  tulipanA: supply("Tulipán amarillo", 14000, estimate),
  girasol: supply("Girasol", 10000),
  clavel: supply("Clavel rosado", 6000),
  clavelM: supply("Clavel morado", 6000),
  clavelA: supply("Clavel amarillo", 6000),
  miniClavel: supply("Mini clavel crema rosado", 6000),
  mable: supply("Mable morado", 7000),
  mableB: supply("Mable blanco", 7000),
  mableC: supply("Mable crema", 7000),
  margarita: supply("Mable margarita pequeño", 7000, estimate),
  cremon: supply("Crisantemo / cremón rosa o morado", 8500, estimate),
  astro: supply("Alstroemeria rosada", 6500, estimate),
  astroB: supply("Alstroemeria blanca", 6500, estimate),
  astroA: supply("Alstroemeria amarilla", 6500, estimate),
  astroR: supply("Alstroemeria roja", 6500, estimate),
  mariposa: supply("Ranúnculo mariposa", 5000, { ...winter, ...estimate }),
  ranunculo: supply("Ranúnculo morado", 5000, winter),
  lisianthus: supply("Lisianthus rosado", 13500),
  gerbera: supply("Gerbera rosa pastel", 14000),
  perrito: supply("Perrito", 8000, { from: 9, to: 3 }),
  hiperico: supply("Hipérico", 8500, estimate),
  veronica: supply("Verónica", 8500, estimate),
  escabiosa: supply("Escabiosa", 9000, estimate),
  eringio: supply("Eringio", 9000, estimate),
  delfinium: supply("Delfinium", 10000, estimate),
  ruscus: supply("Ruscus", 5000, estimate),
  eucalipto: supply("Eucalipto", 4500, estimate),
  solidago: supply("Solidago amarillo", 5000, estimate),
  wax: supply("Wax", 10000, { pack: 6, unit: "1/6 de mata", format: "mata" }),
  statice: supply("Statice", 6000, { pack: 8, unit: "1/8 de mata", format: "mata", ...estimate }),
  papel: supply("Papel a juego", 5000, wrap),
  negro: supply("Papel negro", 5000, wrap),
  blanco: supply("Papel blanco", 5000, wrap),
  celeste: supply("Papel celeste", 5000, wrap),
  crema: supply("Papel crema", 5000, wrap),
  cinta: supply("Cinta a juego", 3500, ribbon),
  cintaR: supply("Cinta roja", 3500, ribbon),
  cintaP: supply("Cinta rosada", 3500, ribbon),
}

export type Key = keyof typeof supplies
export const keys = Object.keys(supplies) as Key[]
export type Ingredient = Partial<Record<Key, number>>
export type Material = (typeof supplies)[Key] & { key: Key, loss: number, stock: number, reserved: number }
export type Stock = Record<Key, Material>
export const sku = (key: Key) => "NENI-TALLER-" + key.toUpperCase()

export const roses: Key[] = ["roja", "rosada", "blanca"]
export const tulips: Key[] = ["tulipanR", "tulipanB", "tulipanA"]
const mables: Key[] = ["mable", "mableB", "mableC"]
const mini: Key[] = ["miniRosa", "miniCrema"]
const leaves: Key[] = ["ruscus", "eucalipto"]
const carnations: Key[] = ["clavel", "clavelM", "clavelA"]
export const garden: Key[][] = [["perrito"], ["hiperico"], ["lisianthus"], ["miniClavel"], carnations, ["gerbera"], ["veronica"]]
export const cone: Key[][] = [mables, ["astro", "astroB", "astroA", "astroR"], mini, ["veronica"], carnations, ["gerbera"], tulips, ["delfinium"]]

type Choice = { units: number, options: Key[], whole?: boolean }
type Option = { key: Key, min: number, max: number }
export type Recipe = {
  title: string, fixed: Ingredient, choices?: Choice[], options?: Option[], note?: string,
  mix?: "tulips" | "garden" | "cone"
}
const recipe = (title: string, fixed: Ingredient, extra: Omit<Recipe, "title" | "fixed"> = {}): Recipe =>
  ({ title, fixed: { cinta: 1, ...fixed }, ...extra })

export const recipes: Record<string, Recipe> = {
  "tulipanes": recipe("Tulipanes", {}, {
    mix: "tulips", note: "10 varas de dos o tres colores. 5 + 5 o 4 + 3 + 3. Papel por confirmar.",
  }),
  "rosas-rosadas-eucalipto": recipe("Rosas rosadas y eucalipto", { rosada: 5, eucalipto: 8, papel: 1 }),
  "rosas-rojas-5u": recipe("Rosas rojas · 5 varas", { roja: 5, papel: 1 }),
  "pink-neni": recipe("Pink Neni", { clavel: 2, rosada: 2, mable: 2, astro: 3, cremon: 1 }, {
    note: "Paleta rosada y morada. Papel por confirmar.",
  }),
  "ophelia": recipe("Ophelia", { astro: 8, papel: 2 }, {
    choices: [{ units: 9, options: mini }, { units: 8, options: ["mariposa", "lisianthus"], whole: true }],
    note: "Preferir ranúnculo mariposa. Sustituir el grupo completo por lisianthus rosado. Sin follaje.",
  }),
  "musa": recipe("Musa", { gerbera: 6, cremon: 6, mable: 6, escabiosa: 1, negro: 2 }, {
    options: [{ key: "escabiosa", min: 1, max: 20 }], note: "Cantidad de escabiosa de prueba.",
  }),
  "love-bomb": {
    title: "Love Bomb", fixed: { roja: 40, rosada: 40, blanco: 5, cintaR: 1, cintaP: 1 },
  },
  "jardin-mix": recipe("Jardín Mix", { cremon: 3, papel: 2 }, {
    choices: [{ units: 4, options: roses }, { units: 3, options: mables }, { units: 10, options: leaves, whole: true }],
    mix: "garden", note: "En espiral. 4 rosas, 3 crisantemos y 3 mables más 10 flores de estación. Un solo tipo de follaje.",
  }),
  "girasoles": recipe("Girasoles", { girasol: 10 }, {
    choices: [{ units: 2, options: ["celeste", "crema"], whole: true }],
  }),
  "der-kuss": recipe("Der Kuss", { girasol: 10, mable: 1, rosada: 1, miniClavel: 1, astroA: 5, solidago: 1, papel: 3 }, {
    choices: [{ units: 1, options: mini }],
    options: [{ key: "girasol", min: 9, max: 10 }, { key: "solidago", min: 1, max: 20 }],
    note: "Ajustar al tamaño del girasol. Solidago estimado. Flor amarilla adicional opcional fuera del cálculo.",
  }),
  "cucu-mix": recipe("Cucu Mix", { cremon: 1 }, {
    choices: [{ units: 2, options: roses }, { units: 2, options: leaves }],
    options: [{ key: "ruscus", min: 2, max: 3 }], mix: "cone",
    note: "10 flores. Dos rosas, al menos un crisantemo y máximo dos por tipo. Seis tipos o más. Papel por confirmar.",
  }),
  "corona-real": recipe("Corona Real", { mableB: 15, mable: 15, clavelM: 5, astroB: 5, blanca: 2 }, {
    options: [{ key: "astroB", min: 5, max: 6 }], note: "Diámetro, soporte y cinta por confirmar.",
  }),
  "camille": recipe("Camille", { cremon: 5, margarita: 5, wax: 1, miniRosa: 5, statice: 1, eucalipto: 7, papel: 2 }),
  "borgona": recipe("Borgoña", { roja: 6, ranunculo: 6, miniRosa: 4, eringio: 4, papel: 2 }),
  "alegra": recipe("Alegra", { clavelA: 9, astroR: 10, papel: 3 }, {
    choices: [{ units: 6, options: roses }, { units: 7, options: ["mable", "mableC"] }],
    options: [{ key: "papel", min: 3, max: 4 }],
  }),
  "doce-rosas": recipe("12 rosas", { roja: 12, negro: 2 }),
}
