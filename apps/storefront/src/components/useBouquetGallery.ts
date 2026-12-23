import { useEffect, useState } from "react"

export const slideDuration = 5500

// A new product starts at its cover. Picking a thumbnail always holds that view.
export function useBouquetGallery(handle: string | undefined, count: number) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    setIndex(0)
    if (!handle || count < 2) return
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)")
    const onMotion = () => setPaused(preference.matches)
    const onVisibility = () => setHidden(document.hidden)
    onMotion()
    onVisibility()
    preference.addEventListener("change", onMotion)
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      preference.removeEventListener("change", onMotion)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [handle, count])

  const playing = count > 1 && !paused && !hidden
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => setIndex((index + 1) % count), slideDuration)
    return () => window.clearTimeout(timer)
  }, [handle, count, playing, index])

  function select(next: number) {
    setPaused(true)
    setIndex(next)
  }

  return { index: index < count ? index : 0, select, playing, toggle: () => setPaused(value => !value) }
}
