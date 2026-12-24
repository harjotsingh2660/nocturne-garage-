import { useState, type CSSProperties, type PointerEvent } from 'react'
import { motion } from 'framer-motion'
import { Bookmark, Check, Flame, Play, Trash2 } from 'lucide-react'
import type { Build } from '../data/builds'
import { preloadAudio, previewExhaust } from '../utils/exhaustSynth'
import { CarIllustration } from './CarIllustration'

type Props = {
  build: Build
  audioEnabled: boolean
  onOpen: (build: Build) => void
  index: number
  featured?: boolean
  saved: boolean
  compareSelected: boolean
  onToggleSaved: (build: Build) => void
  onToggleCompare: (build: Build) => void
  respectCount: number
  respected: boolean
  onToggleRespect: (build: Build) => void
  onDelete: (build: Build) => void
}

export function BuildCard({ build, audioEnabled, onOpen, index, featured = false, saved, compareSelected, onToggleSaved, onToggleCompare, respectCount, respected, onToggleRespect, onDelete }: Props) {
  const [sheen, setSheen] = useState({ x: 50, y: 40 })
  const [playing, setPlaying] = useState(false)

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    setSheen({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    })
  }

  return (
    <motion.div
      className={`build-card ${featured ? 'featured' : ''}`}
      style={{ '--accent': build.accent, '--sheen-x': `${sheen.x}%`, '--sheen-y': `${sheen.y}%` } as CSSProperties}
      initial={{ opacity: 0, y: 32, scale: .97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ delay: index * .055, duration: .65, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -3 }}
      onPointerMove={move}
      onPointerEnter={() => void preloadAudio(build)}
      onClick={() => onOpen(build)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen(build)
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className="card-photo">
        <CarIllustration build={build} />
        <div className="card-vignette" />
        <div className="card-sheen" />
        <div className="card-meta">
          <span>{build.serial}</span>
          <div className="card-actions">
            {build.isCloud && <span className="cloud-build-badge">CLOUD</span>}
            {!initialBuildIds.has(build.id) && (
              <button
                className="card-action danger"
                aria-label={`Delete ${build.name}`}
                onClick={(event) => {
                  event.stopPropagation()
                  onDelete(build)
                }}
              >
                <Trash2 size={12} />
              </button>
            )}
            <button
              className={`card-action ${compareSelected ? 'active' : ''}`}
              aria-label={`${compareSelected ? 'Remove' : 'Add'} ${build.name} ${compareSelected ? 'from' : 'to'} comparison`}
              aria-pressed={compareSelected}
              onClick={(event) => {
                event.stopPropagation()
                onToggleCompare(build)
              }}
            >
              {compareSelected ? <Check size={12} /> : <span>VS</span>}
            </button>
            <button
              className={`card-action ${saved ? 'active' : ''}`}
              aria-label={`${saved ? 'Remove' : 'Save'} ${build.name}`}
              aria-pressed={saved}
              onClick={(event) => {
                event.stopPropagation()
                onToggleSaved(build)
              }}
            >
              <Bookmark size={12} fill={saved ? 'currentColor' : 'none'} />
            </button>
            <span>{build.mood}</span>
          </div>
        </div>
        <div className="card-copy">
          <small>{build.chassis}</small>
          <h3>{build.name}</h3>
          <div className="card-specs">
            <span>{build.hp} HP</span>
            <span>{build.weight} KG</span>
            <span>{build.zeroToHundred}s 0–100</span>
            <button
              className={`respect-button ${respected ? 'active' : ''}`}
              aria-label={`${respected ? 'Remove respect from' : 'Respect'} ${build.name}`}
              aria-pressed={respected}
              onClick={(event) => {
                event.stopPropagation()
                onToggleRespect(build)
              }}
            >
              <Flame size={12} fill={respected ? 'currentColor' : 'none'} /> {respectCount}
            </button>
            <button
              className={`card-play ${playing ? 'active' : ''}`}
              aria-label={`${playing ? 'Stop' : 'Preview'} ${build.name} exhaust`}
              onClick={(event) => {
                event.stopPropagation()
                if (audioEnabled) void previewExhaust(build, setPlaying)
              }}
              onPointerDown={(event) => event.stopPropagation()}
              onKeyDown={(event) => event.stopPropagation()}
            >
              {playing ? <span className="stop-icon">■</span> : <Play size={11} fill="currentColor" />}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

const initialBuildIds = new Set([
  'bmw-m4',
  'huracan',
  'ferrari-296',
  'porsche-911',
  'silvia-s15',
  'honda-nsx',
])
