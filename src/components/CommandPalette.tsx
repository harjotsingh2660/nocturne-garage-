import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Command, Film, Gauge, RotateCcw, Search, Sparkles, Volume2, X } from 'lucide-react'
import type { Build } from '../data/builds'

export type PaletteAction =
  | 'submit'
  | 'sound'
  | 'grain'
  | 'guide'
  | 'replay'
  | 'respected'
  | 'night-runs'

type Props = {
  open: boolean
  builds: Build[]
  onClose: () => void
  onOpenBuild: (build: Build) => void
  onAction: (action: PaletteAction) => void
}

const actions: Array<{ id: PaletteAction; label: string; detail: string; icon: typeof Search }> = [
  { id: 'submit', label: 'Submit New Build', detail: 'Open the AI build studio', icon: Sparkles },
  { id: 'sound', label: 'Toggle Sound', detail: 'Enable or mute rev audio', icon: Volume2 },
  { id: 'grain', label: 'Toggle Film Grain', detail: 'Change the visual finish', icon: Film },
  { id: 'guide', label: 'Open Welcome Guide', detail: 'Reopen the briefing', icon: Search },
  { id: 'replay', label: 'Replay Intro', detail: 'Run the preloader curtain', icon: RotateCcw },
  { id: 'respected', label: 'Sort by Most Respected', detail: 'Rank live community likes', icon: Gauge },
  { id: 'night-runs', label: 'Jump to Night Runs', detail: 'Scroll to the build grid', icon: ArrowRight },
]

export function CommandPalette({ open, builds, onClose, onOpenBuild, onAction }: Props) {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const term = query.trim().toLowerCase()
  const matches = useMemo(() => term
    ? builds.filter((build) => [build.name, build.chassis, build.chassisCode ?? '', build.serial].join(' ').toLowerCase().includes(term)).slice(0, 6)
    : [], [builds, term])
  const closePalette = useCallback(() => {
    setQuery('')
    onClose()
  }, [onClose])

  useEffect(() => {
    if (!open) return
    window.setTimeout(() => inputRef.current?.focus(), 60)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePalette()
      if (event.key === 'Enter' && matches[0]) {
        onOpenBuild(matches[0])
        closePalette()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, matches, closePalette, onOpenBuild])

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[92] grid place-items-start bg-black/72 p-4 pt-[12vh] backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => event.target === event.currentTarget && closePalette()}>
          <motion.section className="mx-auto w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 bg-[#090B10]/95 shadow-[0_35px_120px_#000] backdrop-blur-2xl" initial={{ opacity: 0, y: -16, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: .98 }}>
            <div className="flex items-center gap-3 border-b border-white/10 px-4">
              <Search size={16} className="text-[#00F0FF]" />
              <input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} className="h-14 flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-white/30" placeholder="Search builds or type an action…" />
              <button onClick={closePalette} aria-label="Close command palette"><X size={15} className="text-white/45" /></button>
            </div>
            <div className="max-h-[55vh] overflow-auto p-2">
              {term && matches.length > 0 && (
                <div className="mb-2">
                  <small className="block px-3 py-2 font-mono text-[8px] tracking-[.14em] text-white/35">BUILDS</small>
                  {matches.map((build) => (
                    <button key={build.id} className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-left hover:bg-white/[.06]" onClick={() => { onOpenBuild(build); closePalette() }}>
                      <span><b className="block text-[12px] text-white">{build.name}</b><small className="font-mono text-[8px] text-white/40">{build.chassis} · {build.serial}</small></span>
                      <ArrowRight size={14} className="text-[#00F0FF]" />
                    </button>
                  ))}
                </div>
              )}
              <small className="block px-3 py-2 font-mono text-[8px] tracking-[.14em] text-white/35">QUICK ACTIONS</small>
              {actions.filter((action) => !term || action.label.toLowerCase().includes(term)).map(({ id, label, detail, icon: Icon }) => (
                <button key={id} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left hover:bg-white/[.06]" onClick={() => { onAction(id); closePalette() }}>
                  <span className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/[.03] text-[#00F0FF]"><Icon size={14} /></span>
                  <span><b className="block text-[11px] text-white/85">{label}</b><small className="text-[9px] text-white/35">{detail}</small></span>
                </button>
              ))}
            </div>
            <footer className="flex items-center justify-between border-t border-white/10 px-4 py-3 font-mono text-[8px] text-white/35">
              <span><Command size={11} className="mr-1 inline" /> K TO OPEN</span><span>ENTER TO SELECT · ESC TO CLOSE</span>
            </footer>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
