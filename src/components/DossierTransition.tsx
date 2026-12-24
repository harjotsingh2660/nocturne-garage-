import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Build } from '../data/builds'

type Props = {
  build: Build | null
  onComplete: () => void
}

export function DossierTransition({ build, onComplete }: Props) {
  const [progress, setProgress] = useState(0)
  const completeRef = useRef(onComplete)
  useEffect(() => {
    completeRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    if (!build) return
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const next = Math.min(1, (now - start) / 850)
      setProgress(next)
      if (next < 1) frame = requestAnimationFrame(tick)
      else completeRef.current()
    }
    frame = requestAnimationFrame(tick)
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') completeRef.current()
    }
    window.addEventListener('keydown', escape)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', escape)
    }
  }, [build])

  return (
    <AnimatePresence>
      {build && (
        <motion.div className="dossier-transition" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ '--accent': build.accent } as CSSProperties}>
          <img src={build.image} alt="" />
          <div className="transition-vignette" />
          <motion.div className="transition-hud" initial={{ scale: .96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            <div className="target-corner tl" /><div className="target-corner tr" /><div className="target-corner bl" /><div className="target-corner br" />
            <small>LOADING DOSSIER // {build.serial}</small>
            <strong>{build.name} — {build.chassis}</strong>
            <span>{build.engineLabel} · {build.redlineRpm.toLocaleString()} RPM</span>
            <div className="transition-progress"><i style={{ width: `${progress * 100}%` }} /></div>
            <em>{Math.round(progress * 100)}% · ESC TO SKIP</em>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
