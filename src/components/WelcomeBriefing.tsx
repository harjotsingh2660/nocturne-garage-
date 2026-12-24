import { useEffect, type MouseEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDown, ArrowRight, Bot, CarFront, Cloud, ScanLine, X } from 'lucide-react'

type Props = {
  open: boolean
  onDismiss: () => void
  onEnter: () => void
  onExplore: () => void
}

const features = [
  {
    number: '01',
    title: 'INSPECT & REV',
    text: 'Click any car card to open its X-Ray Blueprint, live Dyno curve, and hold HOLD TO REV for real engine audio.',
    icon: ScanLine,
  },
  {
    number: '02',
    title: '1V1 DYNO BATTLE',
    text: 'Select Compare on any 2 builds to pit their horsepower, weight, and power curves head-to-head.',
    icon: CarFront,
  },
  {
    number: '03',
    title: 'AI AUTO-BUILDER',
    text: 'Click + Submit Build in the top right and upload any car photo—Gemini AI identifies the car and generates its mod sheet.',
    icon: Bot,
  },
  {
    number: '04',
    title: 'CLOUD & ASK ENGINEER',
    text: 'Bookmark builds, ask the Groq AI Race Engineer for tuning advice, and sync live builds to Firebase.',
    icon: Cloud,
  },
]

export function WelcomeBriefing({ open, onDismiss, onEnter, onExplore }: Props) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onDismiss])

  const backdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onDismiss()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] grid place-items-center bg-black/72 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={backdropClick}
        >
          <motion.section
            className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-[#090B10]/90 text-white shadow-[0_35px_120px_rgba(0,0,0,.95)] backdrop-blur-2xl"
            initial={{ opacity: 0, y: 26, scale: .97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: .98 }}
            transition={{ type: 'spring', stiffness: 240, damping: 26 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-title"
          >
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#00F0FF] to-transparent" />
            <button className="absolute right-4 top-4 grid size-9 place-items-center rounded-full border border-white/10 bg-white/5 text-white/60 transition hover:text-white" onClick={onDismiss} aria-label="Close welcome guide">
              <X size={16} />
            </button>
            <header className="px-6 pb-5 pt-7 sm:px-8 sm:pt-8">
              <small className="font-mono text-[9px] tracking-[.18em] text-[#00F0FF]">WELCOME TO NOCTURNE // GARAGE</small>
              <h2 id="welcome-title" className="mt-3 font-[Syne] text-3xl font-semibold tracking-[-.04em] sm:text-4xl">Midnight Car-Meet Lookbook,<br /><span className="text-white/55">Telemetry Lab & AI Build Studio</span></h2>
            </header>
            <div className="grid gap-px border-y border-white/10 bg-white/10 sm:grid-cols-2">
              {features.map(({ number, title, text, icon: Icon }) => (
                <article key={number} className="group bg-[#090B10]/95 p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[9px] tracking-[.16em] text-[#00F0FF]">{number} // {title}</span>
                    <Icon size={16} className="text-white/35 transition group-hover:text-[#00F0FF]" />
                  </div>
                  <p className="mt-3 text-[12px] leading-6 text-white/58">{text}</p>
                </article>
              ))}
            </div>
            <footer className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-end sm:px-8">
              <button className="flex h-11 items-center justify-center gap-2 rounded-full border border-white/15 px-5 text-[10px] font-semibold tracking-[.08em] text-white/75 transition hover:border-white/30 hover:text-white" onClick={onExplore}>
                Explore Cars Now <ArrowDown size={14} />
              </button>
              <button className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#00F0FF] px-6 text-[10px] font-semibold tracking-[.08em] text-[#050609] shadow-[0_0_28px_rgba(0,240,255,.22)] transition hover:bg-white" onClick={onEnter}>
                Enter The Garage <ArrowRight size={14} />
              </button>
            </footer>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
