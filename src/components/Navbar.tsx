import { useState, type PointerEvent } from 'react'
import { CircleHelp, Film, Plus, Search, Volume2, VolumeX } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Build, MoodTag } from '../data/builds'

type Props = {
  mood: 'All Builds' | MoodTag
  grain: boolean
  setGrain: (value: boolean) => void
  audio: boolean
  setAudio: (value: boolean) => void
  onAdd: () => void
  onLogo: () => void
  onFilter: (mood: 'All Builds' | MoodTag) => void
  onGuide: () => void
  onOpenPalette: () => void
  builds: Build[]
}

const tabs: { label: string; value: 'All Builds' | MoodTag }[] = [
  { label: 'All', value: 'All Builds' },
  { label: '2AM Highway', value: '2AM Highway' },
  { label: 'Touge', value: 'Touge' },
  { label: 'Track Weapon', value: 'Track Weapon' },
  { label: 'OEM+', value: 'Clean OEM+' },
]

export function Navbar({ mood, grain, setGrain, audio, setAudio, onAdd, onLogo, onFilter, onGuide, onOpenPalette, builds }: Props) {
  const [hovered, setHovered] = useState<'All Builds' | MoodTag | null>(null)
  const [ripple, setRipple] = useState<{ value: string; x: number; y: number } | null>(null)
  const counts: Record<'All Builds' | MoodTag, number> = {
    'All Builds': builds.length,
    '2AM Highway': builds.filter((build) => build.mood === '2AM Highway').length,
    Touge: builds.filter((build) => build.mood === 'Touge').length,
    'Track Weapon': builds.filter((build) => build.mood === 'Track Weapon').length,
    'Clean OEM+': builds.filter((build) => build.mood === 'Clean OEM+').length,
  }
  const vibes: Record<'All Builds' | MoodTag, string> = {
    'All Builds': 'Complete Night Archive',
    '2AM Highway': 'Midnight Wangan Spec',
    Touge: 'Mountain Line Attack',
    'Track Weapon': 'Circuit Ready Builds',
    'Clean OEM+': 'Factory Precision Edit',
  }

  const pointerRipple = (event: PointerEvent<HTMLButtonElement>, value: string) => {
    const rect = event.currentTarget.getBoundingClientRect()
    setRipple({ value, x: event.clientX - rect.left, y: event.clientY - rect.top })
    window.setTimeout(() => setRipple(null), 420)
  }

  return (
    <>
      <header className="hud">
        <button className="brand" onClick={onLogo} aria-label="Nocturne Garage — reset and return to top">
          <span>NOCTURNE</span><i>/ GARAGE</i>
        </button>
        <nav aria-label="Build filters">
          {tabs.map((tab) => (
            <motion.button
              key={tab.value}
              className={`mood-tab ${mood === tab.value ? 'active' : ''}`}
              whileTap={{ scale: .95 }}
              onPointerDown={(event) => pointerRipple(event, tab.value)}
              onPointerEnter={() => setHovered(tab.value)}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setHovered(tab.value)}
              onBlur={() => setHovered(null)}
              onClick={() => onFilter(tab.value)}
            >
              {mood === tab.value && <motion.span layoutId="activeMoodPill" className="active-mood-pill" transition={{ type: 'spring', stiffness: 320, damping: 28 }} />}
              <span className="mood-label">{tab.label}</span>
              {ripple?.value === tab.value && <span className="pointer-ripple" style={{ left: ripple.x, top: ripple.y }} />}
              <AnimatePresence>
                {hovered === tab.value && tab.value !== 'All Builds' && (
                  <motion.span className="mood-preview" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 3 }}>
                    {counts[tab.value]} Builds · {vibes[tab.value]}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          ))}
        </nav>
        <div className="hud-right">
          <span className="telemetry-text">DAIBA PA · 02:14</span>
          <motion.button className="submit-button" whileTap={{ scale: .95 }} onPointerDown={(event) => pointerRipple(event, 'submit')} onClick={onAdd}><span className="submit-shimmer" /><Plus size={14} /> Submit Build</motion.button>
        </div>
      </header>
      <div className="utility-bar" aria-label="Display utilities">
        <button className={grain ? 'active' : ''} onClick={() => setGrain(!grain)} aria-label="Toggle film grain" data-label="Film Grain">
          <Film size={15} />
        </button>
        <button className={audio ? 'active' : ''} onClick={() => setAudio(!audio)} aria-label="Toggle sound" data-label="Sound">
          {audio ? <Volume2 size={15} /> : <VolumeX size={15} />}
        </button>
        <button onClick={onGuide} aria-label="Open welcome guide" data-label="Welcome Guide">
          <CircleHelp size={15} />
        </button>
        <button onClick={onOpenPalette} aria-label="Open command palette" data-label="Command Palette">
          <Search size={15} />
        </button>
      </div>
    </>
  )
}
