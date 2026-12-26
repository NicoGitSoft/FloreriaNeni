// Extract the exact flower used by the seal. Only this offline export needs Inkscape and ImageMagick.
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const folder = fileURLToPath(new URL("../apps/storefront/public/", import.meta.url))
const seal = readFileSync(join(folder, "images/Logos/Floreria-Neni.svg"), "utf8")
const flower = seal.match(/^    <g id="ranunculus"[^]*?^    <\/g>/m)?.[0]
if (!flower) throw new Error("No se encontró el ranúnculo del sello")
const svg = join(folder, "favicon.svg")
writeFileSync(svg, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-115 -100 1170 1170" role="img" aria-label="Ranúnculo de Florería Neni">
<circle cx="470" cy="485" r="584" fill="#203f32"/>
${flower.replace(/^    /gm, "")}
</svg>
`)

const temp = mkdtempSync(join(tmpdir(), "neni-icons-"))
try {
  const frames = [16, 24, 32, 48, 64, 128, 256].map(size => {
    const frame = join(temp, size + ".png")
    execFileSync("inkscape", [svg, "--export-width=" + size, "--export-filename=" + frame])
    return frame
  })
  execFileSync("convert", [...frames, join(folder, "favicon.ico")])
} finally {
  rmSync(temp, { recursive: true })
}
