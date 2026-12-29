import { useEffect, useState } from "react"

const slideDuration = 5500

// Tapping either half restarts the current interval. A thumbnail holds that
// view until its next tap. A manual step never overrides a paused gallery.
export function useBouquetGallery(handle: string | undefined, count: number) {
  const [mode, setMode]=useState("first")
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    setIndex(0)
    setMode('first')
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
    const timer = window.setTimeout(() => {setMode('auto');setIndex((index + 1) % count)}, slideDuration)
    return () => window.clearTimeout(timer)
  }, [handle, count, playing, index])

  function select(next: number) {
    setPaused(value => next === index ? !value : true)
    if(next!==index)setMode('thumbnail')
    setIndex(next)
  }

  function step(direction: -1 | 1,via="arrow") {
    setMode(via)
    if (count > 1) setIndex(current => (current + direction + count) % count)
  }

  return { mode, index: index < count ? index : 0, select, step, playing }
}
