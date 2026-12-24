import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Bot, Bookmark, Flame, Gauge, Link2, Send, X, Zap } from 'lucide-react'
import type { Build } from '../data/builds'
import { ExhaustSynth, preloadAudio } from '../utils/exhaustSynth'
import { CarIllustration } from './CarIllustration'
import { CollectibleCard } from './CollectibleCard'
import { requestEngineer, type AiSource, type EngineerHistoryItem } from '../utils/ai'
import { buildUrl } from '../utils/buildLinks'

type Props = {
  build: Build | null
  audioEnabled: boolean
  saved: boolean
  onToggleSaved: (build: Build) => void
  respectCount: number
  respected: boolean
  onToggleRespect: (build: Build) => void
  onClose: () => void
  onToast: (message: string) => void
}

type View = 'inspect' | 'dyno' | 'pass' | 'engineer'
const scenes = ['Tokyo Rain', 'Sodium Streetlamp', 'Dark Studio'] as const
const hotspots = ['Engine / Induction', 'Wheels & Fitment', 'Aero & Body', 'Suspension', 'Exhaust']
const pinPositions = [
  { left: '31%', top: '43%' },
  { left: '23%', top: '69%' },
  { left: '65%', top: '41%' },
  { left: '76%', top: '69%' },
  { left: '88%', top: '55%' },
]

const quickPrompts = [
  'How to shave 0.3s off 0–100?',
  'Weakest link in this mod list?',
  'Ideal tire & alignment setup?',
]

function curvePoint(rpm: number, redline: number, peakHp: number, torque: number) {
  const ratio = Math.max(0, Math.min(1, (rpm - 1000) / (redline - 1000)))
  const hp = peakHp * Math.sin(Math.PI * ratio * .78) * (1 - ratio * .16)
  const nm = torque * Math.sin(Math.PI * ratio * .72) * (1 - ratio * .09)
  return { hp: Math.round(hp), nm: Math.round(nm), ratio }
}

function CountUp({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const [current, setCurrent] = useState(0)
  useEffect(() => {
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 850)
      // oxlint-disable-next-line react/set-state-in-effect
      setCurrent(value * (1 - Math.pow(1 - progress, 3)))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <>{current.toFixed(decimals)}</>
}

export function BuildModal({ build, audioEnabled, saved, onToggleSaved, respectCount, respected, onToggleRespect, onClose, onToast }: Props) {
  const [view, setView] = useState<View>('inspect')
  const [scene, setScene] = useState<(typeof scenes)[number]>('Tokyo Rain')
  const [activeHotspot, setActiveHotspot] = useState(0)
  const [blueprint, setBlueprint] = useState(false)
  const [scan, setScan] = useState(0)
  const [idle, setIdle] = useState(false)
  const [rpm, setRpm] = useState(build?.idleRpm ?? 900)
  const [engineerQuestion, setEngineerQuestion] = useState('')
  const [engineerHistory, setEngineerHistory] = useState<EngineerHistoryItem[]>([])
  const [engineerSource, setEngineerSource] = useState<AiSource | null>(null)
  const [engineerLoading, setEngineerLoading] = useState(false)
  const synthRef = useRef<ExhaustSynth | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rpmFrameRef = useRef(0)
  const rpmRef = useRef(build?.idleRpm ?? 900)

  const closeModal = useCallback(() => {
    synthRef.current?.stop()
    cancelAnimationFrame(rpmFrameRef.current)
    setIdle(false)
    onClose()
  }, [onClose])

  useEffect(() => {
    if (!build) return
    // oxlint-disable-next-line react/set-state-in-effect
    setView('inspect')
    setActiveHotspot(0)
    setBlueprint(false)
    setScan(0)
    setEngineerQuestion('')
    setEngineerHistory([])
    setEngineerSource(null)
    rpmRef.current = build.idleRpm
    setRpm(build.idleRpm)
    void preloadAudio(build)
    synthRef.current = new ExhaustSynth()
    return () => {
      synthRef.current?.stop()
      synthRef.current = null
    }
  }, [build])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && build) closeModal()
      if (event.key === 'ArrowLeft' && build && view === 'inspect') setActiveHotspot((activeHotspot + 4) % 5)
      if (event.key === 'ArrowRight' && build && view === 'inspect') setActiveHotspot((activeHotspot + 1) % 5)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [build, closeModal, view, activeHotspot])

  useEffect(() => {
    if (!audioEnabled) {
      synthRef.current?.stop()
      // oxlint-disable-next-line react/set-state-in-effect
      setIdle(false)
    }
  }, [audioEnabled])

  useEffect(() => {
    if (!build || view === 'pass') return
    let frame = 0
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    const draw = () => {
      if (!canvas || !ctx) return
      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      if (canvas.width !== rect.width * dpr) {
        canvas.width = rect.width * dpr
        canvas.height = rect.height * dpr
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const analyser = synthRef.current?.getAnalyser()
      const data = new Uint8Array(analyser?.frequencyBinCount || 128)
      analyser?.getByteTimeDomainData(data)
      ctx.strokeStyle = build.accent
      ctx.lineWidth = 2 * dpr
      ctx.beginPath()
      data.forEach((value, index) => {
        const x = (index / (data.length - 1)) * canvas.width
        const y = (value / 255) * canvas.height
        if (index) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
      })
      ctx.stroke()
      frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [build, view])

  const toggleIdle = async () => {
    if (!build || !audioEnabled) return
    const next = !idle
    setIdle(next)
    if (next) await synthRef.current?.start(build, true)
    else synthRef.current?.stop()
  }

  const animateRpm = (from: number, to: number, duration: number) => {
    cancelAnimationFrame(rpmFrameRef.current)
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const next = Math.round(from + (to - from) * eased)
      rpmRef.current = next
      setRpm(next)
      if (t < 1) rpmFrameRef.current = requestAnimationFrame(tick)
    }
    rpmFrameRef.current = requestAnimationFrame(tick)
  }

  const revDown = async () => {
    if (!build || !audioEnabled) return
    if (!idle) await synthRef.current?.start(build, false)
    synthRef.current?.rev(build, 1050)
    animateRpm(build.idleRpm, build.redlineRpm, 1050)
  }

  const revUp = () => {
    if (!build) return
    synthRef.current?.lift(build)
    animateRpm(rpmRef.current, build.idleRpm, 850)
  }

  const askEngineer = async (promptOverride?: string) => {
    const question = (promptOverride ?? engineerQuestion).trim()
    if (!build || !question || engineerLoading) return
    setEngineerLoading(true)
    try {
      const result = await requestEngineer<{ source: AiSource; message: string }>({
        action: 'ask-engineer',
        build,
        question,
        history: engineerHistory,
      })
      setEngineerSource(result.source)
      setEngineerHistory([
        ...engineerHistory,
        { role: 'user', content: question },
        { role: 'assistant', content: result.message },
      ])
      setEngineerQuestion('')
    } catch (caught) {
      setEngineerSource('fallback')
      setEngineerHistory([
        ...engineerHistory,
        { role: 'user', content: question },
        { role: 'assistant', content: caught instanceof Error ? caught.message : 'Engineer request failed.' },
      ])
    } finally {
      setEngineerLoading(false)
    }

  }

  const shareBuild = async () => {
    if (!build) return
    const url = buildUrl(build)
    try {
      try {
        await navigator.clipboard.writeText(url)
      } catch {
        const textarea = document.createElement('textarea')
        textarea.value = url
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        const success = document.execCommand('copy')
        textarea.remove()
        if (!success) throw new Error('Clipboard unavailable')
      }
      onToast('Build link copied')
    } catch {
      onToast('Clipboard unavailable')
    }
  }

  const activeMod = build ? build.mods.find((mod) => mod.label === hotspots[activeHotspot]) : undefined
  const curve = build ? curvePoint(rpm, build.redlineRpm, build.hp, build.hp * 4.25) : { hp: 0, nm: 0, ratio: 0 }
  const dynoX = 48 + curve.ratio * 466
  const dynoY = 168 - curve.ratio * 112

  return (
    <AnimatePresence>
      {build && (
        <motion.div className="showroom" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ '--accent': build.accent } as CSSProperties}>
          <div className="showroom-spotlight" />
          <header className="showroom-bar">
            <button className="back-button" onClick={closeModal}><ArrowLeft size={15} /> Back to Garage</button>
            <div className="showroom-ident">
              <span>{build.serial}</span>
              <strong>{build.chassis}</strong>
              <small>{build.name} · {build.engineLabel}</small>
            </div>
            <nav className="showroom-tabs">
              <button className={view === 'inspect' ? 'active' : ''} onClick={() => setView('inspect')}><b>01</b> INSPECT & MODS</button>
              <button className={view === 'dyno' ? 'active' : ''} onClick={() => setView('dyno')}><b>02</b> DYNO & TELEMETRY</button>
              <button className={view === 'pass' ? 'active' : ''} onClick={() => setView('pass')}><b>03</b> OWNER PASS</button>
              <button className={view === 'engineer' ? 'active' : ''} onClick={() => setView('engineer')}><b>04</b> AI ENGINEER</button>
            </nav>
            <button className={`showroom-save ${saved ? 'active' : ''}`} onClick={() => onToggleSaved(build)} aria-label={`${saved ? 'Remove' : 'Save'} ${build.name}`} aria-pressed={saved}>
              <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save'}
            </button>
            <button className={`showroom-respect ${respected ? 'active' : ''}`} onClick={() => onToggleRespect(build)} aria-label={`${respected ? 'Remove respect from' : 'Respect'} ${build.name}`} aria-pressed={respected}>
              <Flame size={15} fill={respected ? 'currentColor' : 'none'} /> {respectCount}
            </button>
            <button className="showroom-share" onClick={() => void shareBuild()} aria-label={`Share ${build.name}`}><Link2 size={15} /> Share</button>
            <button className="showroom-close" onClick={closeModal}><kbd>ESC</kbd><X size={17} /></button>
          </header>

          {view === 'inspect' && (
            <div className="showroom-inspect">
              <section className={`showroom-stage scene-${scene.toLowerCase().replaceAll(' ', '-')}`}>
                <div className="scene-controls">
                  {scenes.map((item) => <button key={item} className={scene === item ? 'active' : ''} onClick={() => setScene(item)}>{item}</button>)}
                </div>
                <div className="scan-control">
                  <button className={blueprint ? 'active' : ''} onClick={() => { setBlueprint(!blueprint); setScan(blueprint ? 0 : 100) }}>X-Ray Blueprint</button>
                  {blueprint && <input aria-label="Blueprint scan position" type="range" min="0" max="100" value={scan} onChange={(event) => setScan(Number(event.target.value))} />}
                </div>
                <div className="photo-layer"><CarIllustration build={build} /></div>
                <div className="xray-layer" style={{ clipPath: blueprint ? `inset(0 ${100 - scan}% 0 0)` : 'inset(0 100% 0 0)' }}>
                  <CarIllustration build={build} />
                  <div className="scan-grid" />
                  <div className="scanline" />
                  <div className="xray-bracket bracket-tl" /><div className="xray-bracket bracket-tr" />
                  <div className="xray-bracket bracket-bl" /><div className="xray-bracket bracket-br" />
                  <div className="xray-hud">
                    <span>LENGTH · {(4.08 + build.weight / 18000 + (build.chassisCode?.length ?? 3) * .018).toFixed(2)} M</span>
                    <span>WHEELBASE · {(2.34 + build.weight / 24000).toFixed(2)} M</span>
                    <span>WEIGHT SPLIT · {Math.round(50 - build.aero / 20)}:{Math.round(50 + build.aero / 20)}</span>
                    <span>DOWNFORCE · {Math.round(build.aero * 8.6)} KG</span>
                  </div>
                </div>
                {blueprint && <div className="scan-separator" style={{ left: `${scan}%` }} />}
                {pinPositions.map((position, index) => (
                  <button key={hotspots[index]} className={`showroom-pin ${activeHotspot === index ? 'active' : ''}`} style={position} onPointerEnter={() => setActiveHotspot(index)} onClick={() => setActiveHotspot(index)}><span>{String(index + 1).padStart(2, '0')}</span></button>
                ))}
              </section>
              <aside className="showroom-side">
                {activeMod && (
                  <motion.div className="showroom-mod" key={activeMod.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                    <small>{activeMod.label.toUpperCase()}</small>
                    <strong>{activeMod.brand}</strong>
                    <span>{activeMod.spec}</span>
                    <em>{activeMod.label === 'Engine / Induction' ? '+28 HP' : activeMod.label === 'Wheels & Fitment' ? '-14 KG' : 'TRACK TUNE'}</em>
                    <p>{activeMod.note}</p>
                  </motion.div>
                )}
                <div className="mod-strip">
                  {hotspots.map((label, index) => <button key={label} className={activeHotspot === index ? 'active' : ''} onClick={() => setActiveHotspot(index)}><b>{String(index + 1).padStart(2, '0')}</b>{label.split(' ')[0]}</button>)}
                </div>
                <ExhaustPanel build={build} rpm={rpm} idle={idle} canvasRef={canvasRef} audioEnabled={audioEnabled} toggleIdle={toggleIdle} revDown={revDown} revUp={revUp} />
                <CompactDyno build={build} rpm={rpm} />
              </aside>
            </div>
          )}

          {view === 'dyno' && (
            <div className="telemetry-view">
              <section className="dyno-section">
                <div className="section-label">LIVE DYNO CURVE · {build.engineLabel}</div>
                <svg viewBox="0 0 560 220" role="img" aria-label="Power and torque dyno curve">
                  <defs><linearGradient id="dynoFill" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#00f0ff" /><stop offset="1" stopColor="#ff5a34" /></linearGradient></defs>
                  <g className="dyno-grid">{[0,1,2,3,4].map((i) => <line key={i} x1={48 + i * 116} y1="25" x2={48 + i * 116} y2="180" />)}{[0,1,2,3].map((i) => <line key={i} x1="48" y1={35 + i * 48} x2="514" y2={35 + i * 48} />)}</g>
                  <path d="M48 168 C145 150 205 62 310 52 C395 44 470 98 514 152" fill="none" stroke="#00f0ff" strokeWidth="3" />
                  <path d="M48 175 C135 135 188 85 270 70 C365 52 440 74 514 138" fill="none" stroke="#ff5a34" strokeWidth="2" />
                  <circle cx={dynoX} cy={dynoY} r="7" fill="#fff" />
                  <circle cx={dynoX} cy={dynoY} r="16" fill="none" stroke={build.accent} strokeWidth="2" className="dyno-pulse" />
                  <text x="48" y="206">1,000 RPM</text><text x="484" y="206">{build.redlineRpm.toLocaleString()}</text>
                </svg>
                <div className="dyno-readouts"><div><small>CURRENT HP</small><strong>{curve.hp}</strong></div><div><small>CURRENT NM</small><strong>{curve.nm}</strong></div><div><small>RPM</small><strong>{rpm.toLocaleString()}</strong></div></div>
              </section>
              <aside className="telemetry-side"><ExhaustPanel build={build} rpm={rpm} idle={idle} canvasRef={canvasRef} audioEnabled={audioEnabled} toggleIdle={toggleIdle} revDown={revDown} revUp={revUp} /></aside>
              <section className="bento-grid">
                <article><small>0—100 KM/H</small><strong><CountUp value={build.zeroToHundred} decimals={1} /><em>S</em></strong></article>
                <article><small>100—200 KM/H</small><strong><CountUp value={build.zeroToHundred * 2.15} decimals={1} /><em>S</em></strong></article>
                <article><small>TOP SPEED</small><strong><CountUp value={Math.round(build.hp * .58 + 145)} /><em>KM/H</em></strong></article>
                <article><small>POWER / TON</small><strong><CountUp value={Math.round(build.hp / build.weight * 1000)} /><em>HP/T</em></strong></article>
                <article><small>PEAK REDLINE</small><strong><CountUp value={build.redlineRpm} /><em>RPM</em></strong></article>
                <article className="balance-card"><small>WEIGHT DISTRIBUTION · 48:52</small><div className="balance-bar"><i /><b /></div><small>AERO BALANCE · FRONT 42 / REAR 58</small><div className="balance-bar aero"><i /><b /></div></article>
              </section>
              <section className="build-sheet">
                <h3>COMPLETE BUILD SHEET</h3>
                <div className="sheet-table">{build.mods.map((mod, index) => <div key={mod.label}><span>{String(index + 1).padStart(2, '0')}</span><b>{mod.label}</b><strong>{mod.brand}</strong><em>{mod.spec}</em><i>{index === 0 ? '+28 HP' : index === 1 ? '-14 KG' : index === 2 ? '+86 KG DOWNFORCE' : 'TRACK TUNE'}</i></div>)}</div>
              </section>
            </div>
          )}

          {view === 'pass' && <CollectibleCard build={build} onToast={onToast} />}
          {view === 'engineer' && (
            <div className="engineer-view">
              <section className="engineer-panel">
                <div className="engineer-header">
                  <div><Bot size={18} /><span>RACE ENGINEER // LIVE BRIEFING</span></div>
                  <b className={engineerSource ?? 'offline'}>{engineerSource === 'groq' ? 'GROQ // LLAMA-3.3' : engineerSource === 'gemini' ? 'GEMINI // 2.5 FLASH' : engineerSource === 'fallback' ? 'OFFLINE FALLBACK' : 'READY'}</b>
                </div>
                <div className="engineer-car">
                  <small>{build.serial} · {build.chassisCode ?? 'CUSTOM'}</small>
                  <strong>{build.name}</strong>
                  <span>{build.hp} HP · {build.weight} KG · {build.redlineRpm.toLocaleString()} RPM</span>
                </div>
                <div className="engineer-quick">
                  {quickPrompts.map((prompt) => <button key={prompt} onClick={() => void askEngineer(prompt)} disabled={engineerLoading}>{prompt}</button>)}
                </div>
                <div className="engineer-history" aria-live="polite">
                  {!engineerHistory.length && <p className="engineer-empty">Ask a setup, launch, or package question. The engineer receives this car’s exact HP, weight, redline, and five installed mods.</p>}
                  {engineerHistory.map((item, index) => <article key={`${item.role}-${index}`} className={item.role}><small>{item.role === 'user' ? 'DRIVER INPUT' : 'RACE ENGINEER'}</small><p>{item.content}</p></article>)}
                  {engineerLoading && <article className="assistant engineer-loading"><small>RACE ENGINEER</small><p>Analyzing telemetry…</p></article>}
                </div>
                <form className="engineer-input" onSubmit={(event) => { event.preventDefault(); void askEngineer() }}>
                  <input value={engineerQuestion} onChange={(event) => setEngineerQuestion(event.target.value)} placeholder="Ask about launch, setup, tires, or weak links…" />
                  <button disabled={!engineerQuestion.trim() || engineerLoading} aria-label="Send engineer question"><Send size={15} /></button>
                </form>
              </section>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function ExhaustPanel({ build, rpm, idle, canvasRef, audioEnabled, toggleIdle, revDown, revUp }: {
  build: Build
  rpm: number
  idle: boolean
  canvasRef: RefObject<HTMLCanvasElement | null>
  audioEnabled: boolean
  toggleIdle: () => void
  revDown: () => void
  revUp: () => void
}) {
  const redline = rpm >= build.redlineRpm * .96
  return (
    <div className={`exhaust-panel ${redline ? 'rev-limiter' : ''}`}>
      <div className="exhaust-title"><Gauge size={16} /><span>EXHAUST SYNTH</span><small>{build.engineLabel} · REDLINE {build.redlineRpm.toLocaleString()}</small></div>
      <canvas ref={canvasRef} className="waveform" />
      <div className="shift-lights">{Array.from({ length: 18 }, (_, i) => <i key={i} className={rpm / build.redlineRpm * 18 > i ? i > 14 ? 'red' : i > 11 ? 'amber' : 'green' : ''} />)}</div>
      <div className="rpm-readout"><strong className={redline ? 'redline' : ''}>{rpm.toLocaleString()}</strong><span>RPM</span></div>
      <label className="idle-toggle"><span>Idle Rumble</span><input type="checkbox" checked={idle && audioEnabled} onChange={toggleIdle} /><i /></label>
      <button className="rev-button" onPointerDown={revDown} onPointerUp={revUp} onPointerLeave={revUp}><Zap size={16} fill="currentColor" /> HOLD TO REV</button>
    </div>
  )
}

function CompactDyno({ build, rpm }: { build: Build; rpm: number }) {
  const curve = curvePoint(rpm, build.redlineRpm, build.hp, build.hp * 4.25)
  const x = 30 + curve.ratio * 245
  const y = 86 - curve.ratio * 58
  return (
    <div className="compact-dyno">
      <div><span>LIVE DYNO CURVE</span><b>{curve.hp} HP · {curve.nm} NM</b></div>
      <svg viewBox="0 0 300 105" aria-label="Live power and torque curve">
        <g className="dyno-grid"><line x1="30" y1="90" x2="275" y2="90" /><line x1="30" y1="25" x2="275" y2="25" /><line x1="30" y1="90" x2="30" y2="25" /></g>
        <path d="M30 86 C88 76 112 37 163 30 C210 24 247 52 275 78" fill="none" stroke="#00f0ff" strokeWidth="2" />
        <path d="M30 89 C82 68 115 47 160 40 C206 35 246 52 275 74" fill="none" stroke="#ff5500" strokeWidth="1.5" />
        <circle cx={x} cy={y} r="5" fill="#fff" /><circle cx={x} cy={y} r="11" fill="none" stroke={build.accent} />
      </svg>
    </div>
  )
}
