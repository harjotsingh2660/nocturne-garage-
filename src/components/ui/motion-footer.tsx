import { useLayoutEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowUp, Bot, Gauge, Plus, RotateCcw, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

gsap.registerPlugin(ScrollTrigger)

type Props = {
  cloudEnabled: boolean
  onSubmit: () => void
  onCompareGuide: () => void
  onBrowse: () => void
  onInspect: () => void
  onGuide: () => void
  onReplay: () => void
  onTop: () => void
}

function MagneticButton({
  children,
  className,
  onClick,
}: {
  children: ReactNode
  className?: string
  onClick: () => void
}) {
  const ref = useRef<HTMLButtonElement>(null)

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    gsap.to(ref.current, {
      x: (event.clientX - rect.left - rect.width / 2) * .18,
      y: (event.clientY - rect.top - rect.height / 2) * .18,
      duration: .35,
      ease: 'power3.out',
    })
  }

  const reset = () => {
    gsap.to(ref.current, { x: 0, y: 0, duration: .55, ease: 'elastic.out(1,.5)' })
  }

  return (
    <button ref={ref} className={cn('group flex items-center gap-2 rounded-full border border-white/15 bg-white/[.045] px-4 py-2.5 text-[9px] font-medium tracking-[.08em] text-white/72 transition-colors hover:border-[#00F0FF]/45 hover:bg-[#00F0FF]/10 hover:text-white', className)} onPointerMove={move} onPointerLeave={reset} onClick={onClick}>
      {children}
    </button>
  )
}

export function CinematicFooter({ cloudEnabled, onSubmit, onCompareGuide, onBrowse, onInspect, onGuide, onReplay, onTop }: Props) {
  const sectionRef = useRef<HTMLElement>(null)
  const footerRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const section = sectionRef.current
    const footer = footerRef.current
    if (!section || !footer) return

    gsap.set(footer, { clipPath: 'polygon(0% 100%, 100% 100%, 100% 100%, 0 100%)' })
    const tween = gsap.to(footer, {
      clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0 100%)',
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: 1,
      },
    })
    return () => {
      tween.scrollTrigger?.kill()
      tween.kill()
    }
  }, [])

  return (
    <section ref={sectionRef} className="cinematic-footer relative h-[85vh] w-full bg-[#06070A] md:h-screen">
      <footer ref={footerRef} className="fixed bottom-0 left-0 h-[85vh] w-full overflow-hidden bg-[#06070A] text-white md:h-screen">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_22%,rgba(0,240,255,.12),transparent_38%),linear-gradient(145deg,#0b0d12,#06070A_58%,#0d1016)]" />
        <div className="pointer-events-none absolute inset-x-0 top-[18%] -rotate-[8deg] whitespace-nowrap border-y border-white/10 bg-black/25 py-2 font-mono text-[10px] tracking-[.24em] text-white/38">
          <div className="motion-footer-marquee">DAIBA PA · 02:14 AM ✦ 9,000 RPM REDLINE ✦ GEMINI VISION AI ✦ LIVE DYNO TELEMETRY ✦ FIREBASE CLOUD SYNC ✦ CARBON AERO ✦ DAIBA PA · 02:14 AM ✦ 9,000 RPM REDLINE ✦ GEMINI VISION AI ✦ LIVE DYNO TELEMETRY ✦ FIREBASE CLOUD SYNC ✦ CARBON AERO</div>
        </div>
        <div className="absolute inset-x-0 top-[5%] flex justify-center overflow-hidden pointer-events-none">
          <span className="font-[Syne] text-[29vw] font-bold leading-[.72] tracking-[-.08em] text-white/[.035]">NOCTURNE</span>
        </div>
        <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-center px-5 pb-24 pt-28 sm:px-8">
          <small className="font-mono text-[9px] tracking-[.22em] text-[#00F0FF]">NOCTURNE // GARAGE · NIGHT PROTOCOL</small>
          <h2 className="mt-5 max-w-3xl font-[Syne] text-5xl font-semibold tracking-[-.06em] sm:text-7xl md:text-8xl">Built for midnight.</h2>
          <p className="mt-5 max-w-xl text-[12px] leading-6 text-white/45">Inspect the machine. Tune the package. Ask the engineer. Every night run starts here.</p>
          <div className="mt-8 flex flex-wrap gap-2">
            <MagneticButton className="border-[#00F0FF]/45 bg-[#00F0FF] text-[#050609] hover:bg-white" onClick={onSubmit}><Plus size={13} /> Submit Your Build →</MagneticButton>
            <MagneticButton onClick={onCompareGuide}><Gauge size={13} /> 1v1 Compare Guide</MagneticButton>
            <MagneticButton onClick={onBrowse}><Sparkles size={13} /> Browse Night Runs</MagneticButton>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <MagneticButton onClick={onInspect}><Gauge size={13} /> Inspect GT3 RS</MagneticButton>
            <MagneticButton onClick={onGuide}><Bot size={13} /> Welcome Guide</MagneticButton>
            <MagneticButton onClick={onReplay}><RotateCcw size={13} /> Replay Intro</MagneticButton>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between border-t border-white/10 px-5 py-4 font-mono text-[8px] tracking-[.12em] text-white/42 sm:px-8">
          <span>© 2026 NOCTURNE // GARAGE</span>
          <span className={cn('flex items-center gap-2 rounded-full border border-white/10 bg-black/25 px-3 py-1.5', cloudEnabled && 'border-emerald-400/25 text-emerald-300')}>
            <i className={cn('size-1.5 rounded-full bg-white/35', cloudEnabled && 'animate-pulse bg-emerald-400 shadow-[0_0_9px_rgba(52,211,153,.7)]')} />
            {cloudEnabled ? 'CLOUD: LIVE' : 'STORAGE: LOCAL'}
          </span>
          <MagneticButton className="border-white/10 px-3 py-2" onClick={onTop}><ArrowUp size={12} /> Back to Top ↑</MagneticButton>
        </div>
      </footer>
    </section>
  )
}
