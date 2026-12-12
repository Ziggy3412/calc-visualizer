import { useLayoutEffect, useMemo, useRef } from 'react'
import katex from 'katex'

// Renders a LaTeX string as formatted math.
// displayMode=true for centered block equations, false for inline.
// A display equation (or one marked fit) wider than its column is scaled down to fit (to 55% at
// most) instead of making the page or its box scroll sideways on a phone.
export default function TeX({ math: tex, display = false, fit = false }) {
  const ref = useRef(null)
  // Typesetting is the slow part; redo it only when the math changes, not on every
  // re-render (animations re-render many times a second).
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex.replace(/\\exponentialE/g, 'e'), {
        displayMode: display,
        throwOnError: false,  // show red error text instead of crashing
      })
    } catch {
      return tex // fallback: show raw string
    }
  }, [tex, display])
  useLayoutEffect(() => {
    const box = ref.current
    if (!(display || fit) || !box) return
    let cancelled = false
    const shrinkToFit = () => {
      if (cancelled) return
      box.style.fontSize = ''
      const available = box.clientWidth, needed = box.scrollWidth
      const size = parseFloat(getComputedStyle(box).fontSize)
      if (available > 0 && needed > available) box.style.fontSize = `${size * Math.max(0.55, (available - 2) / needed)}px`
    }
    shrinkToFit()
    // Math fonts can finish loading after the first layout and make it wider.
    document.fonts?.ready.then(shrinkToFit)
    document.fonts?.addEventListener('loadingdone', shrinkToFit)
    const observer = new ResizeObserver(shrinkToFit)
    observer.observe(box.parentElement ?? box)
    return () => { cancelled = true; observer.disconnect(); document.fonts?.removeEventListener('loadingdone', shrinkToFit) }
  }, [html, display, fit])
  return <span ref={ref} className={display ? 'tex-display' : fit ? 'tex-fit' : undefined} dangerouslySetInnerHTML={{ __html: html }} />
}
