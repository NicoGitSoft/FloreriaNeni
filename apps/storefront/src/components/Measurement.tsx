import { useEffect, useState } from "react"
import { configured, consentKey, optIn, view } from "../lib/signals"
import { observeExposure } from "../lib/exposure"

export function Measurement({ checkout = false }: { checkout?: boolean }) {
  const [consent, setConsent] = useState<string | null>(null)
  useEffect(() => {
    if (!configured) return
    let stop: (() => void) | undefined
    function sync() {
      let state: string
      try {
        state = localStorage.getItem(consentKey) ?? ""
      } catch {
        state = "no"
      }
      if (state !== "yes") optIn(false)
      stop?.()
      stop = undefined
      setConsent(state)
      if (state === "yes") {
        optIn(true)
        stop = observeExposure()
        if (checkout) view({ kind: "checkout" })
      }
    }
    function changed(e: StorageEvent) {
      if (!e.key || e.key === consentKey) sync()
    }
    function restore(e: PageTransitionEvent) {
      if (e.persisted) sync()
    }
    sync()
    window.addEventListener("storage", changed)
    window.addEventListener("neni-consent", sync)
    window.addEventListener("pageshow", restore)
    return () => {
      stop?.()
      window.removeEventListener("storage", changed)
      window.removeEventListener("neni-consent", sync)
      window.removeEventListener("pageshow", restore)
    }
  }, [checkout])
  if (!configured || consent === null) return null
  function choose(value: string) {
    optIn(false)
    try {
      localStorage.setItem(consentKey, value)
    } catch {
      setConsent("no")
      return
    }
    window.dispatchEvent(new Event("neni-consent"))
  }
  return (
    <aside
      style={{ fontSize: 14, lineHeight: 1.55, margin: "1rem auto", maxWidth: 760, padding: "0 .5rem" }}
      aria-label="Privacidad de navegación"
    >
      {consent === "" ? (
        <>
          <p>
            ¿Nos permites medir qué ramos y fotos se ven y cómo funciona el carrito? Es opcional. No guardamos
            lo que escribes. Puedes retirar tu permiso aquí.
          </p>
          <button type="button" onClick={() => choose("yes")}>
            Permitir medición
          </button>{" "}
          ·{" "}
          <button type="button" onClick={() => choose("no")}>
            Rechazar
          </button>
        </>
      ) : (
        <button type="button" onClick={() => choose(consent === "yes" ? "no" : "")}>
          {consent === "yes" ? "Retirar permiso de medición" : "Configurar medición opcional"}
        </button>
      )}
    </aside>
  )
}
