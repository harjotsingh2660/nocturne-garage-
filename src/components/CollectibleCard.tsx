import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { motion, useSpring } from 'framer-motion'
import { Check, Copy, Download, FlipHorizontal2, Link2 } from 'lucide-react'
import type { Build } from '../data/builds'
import { buildUrl } from '../utils/buildLinks'

type Finish = 'Forged Carbon' | 'Brushed Titanium' | 'Midnight Obsidian'

export function CollectibleCard({ build, onToast }: { build: Build; onToast: (message: string) => void }) {
  const [finish, setFinish] = useState<Finish>('Forged Carbon')
  const [flipped, setFlipped] = useState(false)
  const [copied, setCopied] = useState(false)
  const [linkCopied, setLinkCopied] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const rotateX = useSpring(0, { stiffness: 230, damping: 24, mass: .7 })
  const rotateY = useSpring(0, { stiffness: 230, damping: 24, mass: .7 })

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    rotateX.set((y - .5) * -20)
    rotateY.set((x - .5) * 20)
    event.currentTarget.style.setProperty('--glare-x', `${x * 100}%`)
    event.currentTarget.style.setProperty('--glare-y', `${y * 100}%`)
  }

  const resetTilt = () => {
    rotateX.set(0)
    rotateY.set(0)
  }

  const copySheet = async () => {
    const text = `${build.serial} // ${build.name}\n${build.chassis} · ${build.mood}\nPOWER ${build.hp} HP · WEIGHT ${build.weight} KG · 0–100 ${build.zeroToHundred} SEC\nENGINE ${build.engineLabel}\n${build.mods.map((mod) => `${mod.label}: ${mod.brand} — ${mod.spec}`).join('\n')}`
    try {
      try {
        await navigator.clipboard.writeText(text)
      } catch {
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        const success = document.execCommand('copy')
        textarea.remove()
        if (!success) throw new Error('Clipboard unavailable')
      }

      setCopied(true)
      onToast('Build sheet copied')
      window.setTimeout(() => setCopied(false), 1700)
    } catch {
      onToast('Clipboard unavailable')
    }
  }

  const copyBuildLink = async () => {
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
      setLinkCopied(true)
      onToast('Build link copied')
      window.setTimeout(() => setLinkCopied(false), 1700)
    } catch {
      onToast('Clipboard unavailable')
    }
  }

  const savePass = async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1560
    canvas.height = 2230
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      onToast('PNG export unavailable')
      return
    }
    ctx.fillStyle = '#080a0e'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
    gradient.addColorStop(0, '#222936')
    gradient.addColorStop(.45, '#090b10')
    gradient.addColorStop(1, '#171d26')
    ctx.fillStyle = gradient
    ctx.fillRect(34, 34, canvas.width - 68, canvas.height - 68)
    ctx.strokeStyle = build.accent
    ctx.lineWidth = 3
    ctx.strokeRect(34, 34, canvas.width - 68, canvas.height - 68)
    ctx.fillStyle = '#edf2fa'
    ctx.font = '600 34px Syne, sans-serif'
    ctx.fillText('NOCTURNE // GARAGE', 82, 116)
    ctx.fillStyle = build.accent
    ctx.font = '500 26px JetBrains Mono, monospace'
    ctx.fillText(`${build.serial} · EDITION 01/01`, 82, 160)
    const image = new Image()
    image.src = build.image
    await new Promise<void>((resolve) => {
      image.onload = () => resolve()
      image.onerror = () => resolve()
    })
    if (image.complete && image.naturalWidth) {
      ctx.drawImage(image, 82, 225, canvas.width - 164, 760)
      const fade = ctx.createLinearGradient(0, 735, 0, 985)
      fade.addColorStop(0, 'rgba(8,10,14,0)')
      fade.addColorStop(1, '#080a0e')
      ctx.fillStyle = fade
      ctx.fillRect(82, 735, canvas.width - 164, 250)
    }
    ctx.fillStyle = '#edf2fa'
    ctx.font = '700 76px Syne, sans-serif'
    ctx.fillText(build.name, 82, 1100)
    ctx.font = '500 34px JetBrains Mono, monospace'
    ctx.fillStyle = '#9aa5b1'
    ctx.fillText(build.chassis.toUpperCase(), 82, 1160)
    ctx.fillStyle = build.accent
    ctx.fillText(build.engineLabel, 82, 1210)
    ctx.fillStyle = '#edf2fa'
    ctx.font = '600 54px JetBrains Mono, monospace'
    ctx.fillText(`${build.hp} HP`, 82, 1390)
    ctx.fillText(`${build.weight} KG`, 560, 1390)
    ctx.fillText(`${build.zeroToHundred}s 0–100`, 1040, 1390)
    ctx.fillStyle = '#65717e'
    ctx.font = '500 22px JetBrains Mono, monospace'
    ctx.fillText('POWER', 82, 1435)
    ctx.fillText('WEIGHT', 560, 1435)
    ctx.fillText('ACCELERATION', 1040, 1435)
    ctx.fillStyle = '#edf2fa'
    ctx.font = '500 27px JetBrains Mono, monospace'
    build.mods.forEach((mod, index) => {
      const y = 1580 + index * 90
      ctx.fillStyle = build.accent
      ctx.fillText(String(index + 1).padStart(2, '0'), 82, y)
      ctx.fillStyle = '#edf2fa'
      ctx.fillText(mod.label.toUpperCase(), 150, y)
      ctx.fillStyle = '#8995a1'
      ctx.fillText(mod.brand, 660, y)
      ctx.fillText(mod.spec, 1050, y)
    })
    const link = document.createElement('a')
    link.download = `${build.id}-owner-pass.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
    onToast('Owner Pass saved as PNG')
  }

  const stats = [
    ['POWER', build.power],
    ['HANDLING', build.handling],
    ['AERO', build.aero],
    ['SOUND', build.clout],
  ] as const

  return (
    <div className="collector-view">
      <div className="collector-perspective">
        <motion.div
          ref={cardRef}
          className={`collector-card finish-${finish.toLowerCase().replaceAll(' ', '-')}`}
          style={{ '--accent': build.accent, rotateX, rotateY } as CSSProperties}
          onPointerMove={move}
          onPointerLeave={resetTilt}
          onClick={() => setFlipped(!flipped)}
        >
          <motion.div
            className="collector-flipper"
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 180, damping: 24, mass: .85 }}
          >
          <div className="collector-face collector-front">
            <div className="collector-foil" />
            <div className="collector-header"><span>NOCTURNE // GARAGE</span><b>{build.serial}<small>EDITION 01/01</small></b></div>
            <div className="collector-photo"><img src={build.image} alt={build.chassis} /><div className="photo-fade" /></div>
            <div className="collector-name"><small>{build.chassis}</small><strong>{build.name}</strong><span>{build.engineLabel}</span></div>
            <div className="collector-specs"><div><strong>{build.hp}</strong><span>HP</span></div><div><strong>{build.weight}</strong><span>KG</span></div><div><strong>{build.zeroToHundred}s</strong><span>0—100</span></div></div>
            <div className="collector-stats">{stats.map(([label, value]) => <div key={label}><span>{label}</span><i>{Array.from({ length: 10 }, (_, i) => <b key={i} className={i < Math.round(value / 10) ? 'active' : ''} />)}</i><em>{value}</em></div>)}</div>
            <div className="collector-seal"><span /><b>NG</b><small>AUTHENTICATED<br />MEET EDITION</small></div>
          </div>
          <div className="collector-face collector-back">
            <div className="collector-foil" />
            <div className="magnetic-strip" />
            <div className="back-header"><small>OFFICIAL PIT-LANE PASS</small><strong>CHASSIS // NG-2026-{build.serial.slice(-3)}</strong></div>
            <div className="mod-manifest">{build.mods.map((mod, index) => <div key={mod.label}><span>{String(index + 1).padStart(2, '0')}</span><b>{mod.label}</b><strong>{mod.brand}</strong><em>{mod.spec}</em></div>)}</div>
            <div className="exhaust-signature"><small>EXHAUST SIGNATURE · REDLINE {build.redlineRpm.toLocaleString()} RPM</small><svg viewBox="0 0 300 44" preserveAspectRatio="none"><path d="M0 22 C18 20 24 31 42 22 S68 7 84 22 S114 37 132 22 S158 11 174 22 S204 31 222 22 S248 8 264 22 S290 25 300 22" /></svg></div>
            <div className="verification"><div className="pass-qr"><svg viewBox="0 0 96 96"><rect width="96" height="96" fill="#fff" /><path d="M8 8h24v24H8zm56 0h24v24H64zM8 64h24v24H8zM40 8h8v8h-8zm16 16h8v8h-8zM40 32h24v8H40zm-8 16h8v24h-8zm16 8h16v8H48zm24-16h24v8H72zm-8 16h8v24h-8zm16 8h16v8H80z" fill="#050609" /></svg></div><div><strong>DAIBA PA · NIGHT MEET VERIFIED</strong><span>NOCTURNE GARAGE / 2026</span></div></div>
          </div>
          </motion.div>
        </motion.div>
      </div>
      <p className="flip-hint">Click card to flip · {flipped ? 'Back' : 'Front'} face</p>
      <div className="finish-selector">{(['Forged Carbon', 'Brushed Titanium', 'Midnight Obsidian'] as Finish[]).map((item) => <button key={item} className={finish === item ? 'active' : ''} onClick={() => setFinish(item)}>{item}</button>)}</div>
      <div className="action-dock">
        <button onClick={() => setFlipped(!flipped)}><FlipHorizontal2 size={15} /> Flip Pass</button>
        <button onClick={() => void copySheet()}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? 'Copied' : 'Copy Spec Sheet'}</button>
        <button onClick={() => void copyBuildLink()}>{linkCopied ? <Check size={15} /> : <Link2 size={15} />}{linkCopied ? 'Link Copied' : 'Copy Build Link'}</button>
        <button onClick={() => void savePass()}><Download size={15} /> Save Pass (.PNG)</button>
      </div>
    </div>
  )
}
