import { useEffect, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import type { Build } from '../data/builds'

type Props = {
  builds: [Build, Build] | null
  onClose: () => void
}

type Metric = {
  label: string
  left: number
  right: number
  unit: string
  lowerWins?: boolean
  decimals?: number
}

function powerPath(build: Build) {
  const points = Array.from({ length: 17 }, (_, index) => {
    const ratio = index / 16
    const rpm = 1000 + (build.redlineRpm - 1000) * ratio
    const power = build.hp * Math.sin(Math.PI * ratio * .78) * (1 - ratio * .16)
    return {
      x: 42 + ratio * 512,
      y: 188 - (power / build.hp) * 148,
      rpm,
    }
  })
  return points.map((point, index) => `${index ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ')
}

function winner(left: number, right: number, lowerWins = false) {
  if (left === right) return 'tie'
  return lowerWins ? (left < right ? 'left' : 'right') : (left > right ? 'left' : 'right')
}

export function CompareModal({ builds, onClose }: Props) {
  useEffect(() => {
    if (!builds) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [builds, onClose])

  return (
    <AnimatePresence>
      {builds && (
        <motion.div className="compare-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.section className="compare-modal" initial={{ opacity: 0, y: 28, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: .98 }}>
            <header className="compare-head">
              <div><small>NOCTURNE TELEMETRY // 1V1</small><h2>Telemetry Battle</h2></div>
              <button onClick={onClose} aria-label="Close comparison"><X size={18} /></button>
            </header>

            <div className="compare-cars">
              {builds.map((build, index) => (
                <article key={build.id} style={{ '--build-accent': build.accent } as CSSProperties}>
                  <div className="compare-photo"><img src={build.image} alt={build.chassis} /><span>{index === 0 ? 'A' : 'B'} // {build.serial}</span></div>
                  <div><small>{build.chassisCode ?? 'CUSTOM'} · {build.engine}</small><h3>{build.name}</h3><p>{build.chassis}</p><em>{build.engineLabel}</em></div>
                </article>
              ))}
              <span className="compare-vs">VS</span>
            </div>

            <div className="compare-content">
              <section className="compare-metrics">
                <div className="compare-section-label">HEAD-TO-HEAD TELEMETRY</div>
                {metrics(builds[0], builds[1]).map((metric) => {
                  const result = winner(metric.left, metric.right, metric.lowerWins)
                  const max = Math.max(metric.left, metric.right)
                  return (
                    <div className="compare-metric" key={metric.label}>
                      <div className="metric-name"><span>{metric.label}</span><small>{metric.unit}</small></div>
                      <div className="metric-values">
                        <strong className={result === 'left' ? 'winner' : ''}>{metric.left.toFixed(metric.decimals ?? 0)}</strong>
                        <div className="metric-bars">
                          <i className={result === 'left' ? 'winner' : ''} style={{ width: `${(metric.left / max) * 100}%` }} />
                          <i className={result === 'right' ? 'winner' : ''} style={{ width: `${(metric.right / max) * 100}%` }} />
                        </div>
                        <strong className={result === 'right' ? 'winner' : ''}>{metric.right.toFixed(metric.decimals ?? 0)}</strong>
                      </div>
                    </div>
                  )
                })}
              </section>

              <section className="compare-dyno">
                <div className="compare-section-label">OVERLAPPING DYNO · POWER CURVE</div>
                <svg viewBox="0 0 596 220" role="img" aria-label={`Power curves for ${builds[0].name} and ${builds[1].name}`}>
                  <g className="compare-grid">{[0,1,2,3,4].map((i) => <line key={i} x1={42 + i * 128} y1="25" x2={42 + i * 128} y2="188" />)}{[0,1,2,3].map((i) => <line key={i} x1="42" y1={40 + i * 49} x2="554" y2={40 + i * 49} />)}</g>
                  <path d={powerPath(builds[0])} fill="none" stroke={builds[0].accent} strokeWidth="3" />
                  <path d={powerPath(builds[1])} fill="none" stroke={builds[1].accent} strokeWidth="3" />
                  <text x="42" y="210">1,000 RPM</text><text x="474" y="210">{Math.max(builds[0].redlineRpm, builds[1].redlineRpm).toLocaleString()} RPM</text>
                </svg>
                <div className="dyno-legend">
                  <span style={{ color: builds[0].accent }}>{builds[0].name}</span>
                  <span style={{ color: builds[1].accent }}>{builds[1].name}</span>
                </div>
              </section>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function metrics(left: Build, right: Build): Metric[] {
  return [
    { label: 'Horsepower', left: left.hp, right: right.hp, unit: 'HP' },
    { label: 'Weight', left: left.weight, right: right.weight, unit: 'KG', lowerWins: true },
    { label: 'Power-to-Weight', left: (left.hp / left.weight) * 1000, right: (right.hp / right.weight) * 1000, unit: 'HP/T', decimals: 1 },
    { label: '0–100 km/h', left: left.zeroToHundred, right: right.zeroToHundred, unit: 'SEC', lowerWins: true, decimals: 1 },
    { label: 'Redline RPM', left: left.redlineRpm, right: right.redlineRpm, unit: 'RPM' },
  ]
}
