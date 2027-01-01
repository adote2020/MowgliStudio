import React, { useLayoutEffect, useRef, useState } from 'react'
import { tr } from './i18n.js'

function readWidth(storageKey) {
  try {
    const width = Number(localStorage.getItem(storageKey))
    return Number.isFinite(width) && width > 0 ? width : null
  } catch {
    return null
  }
}

export function ExplorerPanel({ children, simulatorOpen, expanded = false }) {
  const storageKey = expanded ? 'mowgli-studio-simulator-width' : 'mowgli-studio-explorer-width'
  const panel = useRef(null)
  const drag = useRef(null)
  const [preferred, setPreferred] = useState(() => readWidth(storageKey))
  const [preview, setPreview] = useState(null)
  const [limits, setLimits] = useState({ min: 210, max: 285, initial: 223 })
  const { min, max, initial } = limits
  const clamp = (value) => Math.min(max, Math.max(min, Math.round(value)))
  const width = clamp(preview ?? preferred ?? initial)

  useLayoutEffect(() => {
    function measure() {
      const explorer = panel.current
      const main = explorer.parentElement
      const simulator = main.querySelector(':scope > .simPanel')
      const overlay = getComputedStyle(explorer).position === 'absolute'
      const right = simulator && getComputedStyle(simulator).position !== 'absolute' ? simulator : null
      const end = right ? right.getBoundingClientRect().left : main.getBoundingClientRect().right
      // Garder de la place pour le code, ou une marge pour le panneau superposé.
      const available = end - explorer.getBoundingClientRect().left - (overlay ? 24 : 360)
      const max = Math.max(0, Math.floor(available))
      const initial = overlay ? 228 : window.innerWidth < 1400 ? 223 : Math.min(285, window.innerWidth * 0.175)
      setLimits({ min: Math.min(expanded ? 390 : 210, max), max, initial: expanded ? Math.min(600, Math.max(490, window.innerWidth * 0.39)) : initial })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [simulatorOpen, expanded])

  function save(value) {
    setPreferred(value)
    try {
      if (value === null) localStorage.removeItem(storageKey)
      else localStorage.setItem(storageKey, String(value))
    } catch {
      // Le redimensionnement reste disponible si le stockage local est bloqué.
    }
  }
  function start(e) {
    if (e.button !== 0 || !e.isPrimary) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, x: e.clientX, width }
  }
  function move(e) {
    const start = drag.current
    if (start?.id === e.pointerId) setPreview(clamp(start.width + e.clientX - start.x))
  }
  function finish(e) {
    const start = drag.current
    if (start?.id !== e.pointerId) return
    drag.current = null
    setPreview(null)
    if (e.type === 'pointerup' && e.clientX !== start.x)
      save(clamp(start.width + e.clientX - start.x))
  }
  function keydown(e) {
    const step = e.shiftKey ? 40 : 10
    switch (e.key) {
      case 'ArrowLeft': save(clamp(width - step)); break
      case 'ArrowRight': save(clamp(width + step)); break
      case 'Home': save(min); break
      case 'End': save(max); break
      case 'Enter': save(null); break
      default: return
    }
    e.preventDefault()
  }

  return (
    <aside ref={panel} className="explorer" style={{ width }}>
      {children}
      <div
        className="explorerDivider"
        role="separator"
        aria-orientation="vertical"
        aria-label={tr(expanded ? 'Largeur du simulateur' : 'Largeur de l’explorateur')}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={width}
        aria-valuetext={width + ' px'}
        title={tr(expanded ? 'Glisser pour redimensionner le simulateur. Double-cliquer pour rétablir la largeur initiale.'
          : 'Glisser pour redimensionner l’explorateur. Double-cliquer pour rétablir la largeur initiale.')}
        tabIndex={0}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onDoubleClick={() => save(null)}
        onKeyDown={keydown}
      />
    </aside>
  )
}
