import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

export function PreloaderCurtain({ open, onComplete }: { open: boolean; onComplete: () => void }) {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!open) return
    const started = performance.now()
    let frame = 0
    let timeout = 0
    const tick = (now: number) => {
      const next = Math.min(1, (now - started) / 1500)
      setProgress(next)
      if (next < 1) frame = requestAnimationFrame(tick)
      else timeout = window.setTimeout(onComplete, 180)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timeout)
    }
  }, [open, onComplete])

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[95] grid place-items-center overflow-hidden bg-[#06070A]" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .45 }}>
          <motion.div className="absolute inset-y-0 left-0 w-1/2 bg-[#00F0FF]" initial={{ x: '-100%' }} animate={{ x: '-102%' }} transition={{ duration: 1.35, ease: [0.76, 0, 0.24, 1] }} />
          <div className="relative text-center">
            <small className="font-mono text-[9px] tracking-[.24em] text-[#00F0FF]">NOCTURNE // GARAGE</small>
            <h2 className="mt-3 font-[Syne] text-5xl font-semibold tracking-[-.06em] text-white sm:text-7xl">MIDNIGHT<br /><span className="text-white/35">SYSTEMS</span></h2>
            <div className="mx-auto mt-8 h-px w-56 bg-white/10"><motion.i className="block h-px bg-[#00F0FF]" style={{ width: `${progress * 100}%` }} /></div>
            <span className="mt-3 block font-mono text-[8px] tracking-[.14em] text-white/35">{Math.round(progress * 100).toString().padStart(3, '0')} // INITIALIZING</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
