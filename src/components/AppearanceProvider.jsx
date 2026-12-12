import { useState, useEffect } from 'react'
import { AppearanceContext } from '../shared/appearance'
import { normalizePreferences, DEFAULT_PREFERENCES } from '../shared/preferences'
import './Settings.css'

const STORAGE_KEY = 'calc-visualizer-preferences-v1'

// The theme's darkest tone, pushed toward black: Paper gives a neutral near-black,
// Warm a warm brown-black, Midnight a navy-black. Shadows and overlays are tinted
// with it so they match the theme instead of being plain gray.
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function inkColor(text, background) {
  const dark = luminance(text) < luminance(background) ? text : background
  const [r, g, b] = [1, 3, 5].map(i => Math.round(parseInt(dark.slice(i, i + 2), 16) * 0.55))
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')
}
export default function AppearanceProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try { return normalizePreferences(JSON.parse(localStorage.getItem(STORAGE_KEY))) } catch { return { ...DEFAULT_PREFERENCES } }
  })
  const [saveError, setSaveError] = useState(false)
  useEffect(() => {
    const root = document.documentElement.style
    const values = { '--app-bg': settings.appBackground, '--app-text': settings.appText, '--app-muted': settings.mutedText,
      '--app-border': settings.borderColor, '--app-accent': settings.accentColor, '--ui-size': `${settings.textSize}px` }
    for (let i = 1; i <= 6; i++) values[`--curve${i}`] = settings[`curve${i}`]
    values['--ink'] = inkColor(settings.appText, settings.appBackground)
    for (const [key, value] of Object.entries(values)) root.setProperty(key, value)
  }, [settings])
  function apply(next) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); setSaveError(false) } catch { setSaveError(true) }
    setSettings(next)
  }
  const update = patch => apply(normalizePreferences({ ...settings, ...patch }))
  const reset = () => apply({ ...DEFAULT_PREFERENCES })
  return <AppearanceContext.Provider value={{ settings, update, reset, saveError }}>{children}</AppearanceContext.Provider>
}
