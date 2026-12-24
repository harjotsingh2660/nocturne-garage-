import type { Build, EngineProfile } from '../data/builds'

type EngineConfig = {
  fundamental: number
  harmonics: number[]
  filter: number
}

const configs: Record<EngineProfile, EngineConfig> = {
  Rotary: { fundamental: 12, harmonics: [1, 2.1, 3.8, 6.2], filter: 2200 },
  'Inline-6': { fundamental: 7, harmonics: [1, 2, 3, 4.2, 5.5], filter: 1700 },
  'Flat-6': { fundamental: 8, harmonics: [1, 2.05, 3.15, 4.8], filter: 1900 },
  'Inline-4 Turbo': { fundamental: 9, harmonics: [1, 2, 3.1, 4.6, 7], filter: 1500 },
  V6: { fundamental: 8.5, harmonics: [1, 2, 3, 4.1, 5.8], filter: 1800 },
  'V8/V10': { fundamental: 8.2, harmonics: [1, 2, 3, 4.2, 6.1], filter: 2100 },
  'Turbo 4': { fundamental: 9, harmonics: [1, 2, 3.1, 4.6, 7], filter: 1500 },
}

const audioCache = new Map<string, AudioBuffer | null>()
const audioPromises = new Map<string, Promise<AudioBuffer | null>>()

async function decodeAudio(src: string) {
  const context = new AudioContext()
  try {
    const response = await fetch(src)
    if (!response.ok) return null
    const data = await response.arrayBuffer()
    return await context.decodeAudioData(data.slice(0))
  } catch {
    return null
  } finally {
    void context.close()
  }
}

export async function preloadAudio(build: Build) {
  if (audioCache.has(build.audioSrc)) return audioCache.get(build.audioSrc) ?? null
  if (!audioPromises.has(build.audioSrc)) {
    audioPromises.set(build.audioSrc, decodeAudio(build.audioSrc))
  }
  const buffer = await audioPromises.get(build.audioSrc)!
  audioCache.set(build.audioSrc, buffer)
  return buffer
}

export class ExhaustSynth {
  private context?: AudioContext
  private master?: GainNode
  private filter?: BiquadFilterNode
  private analyser?: AnalyserNode
  private idleSource?: AudioBufferSourceNode
  private idleGain?: GainNode
  private revSource?: AudioBufferSourceNode
  private revGain?: GainNode
  private oscillators: OscillatorNode[] = []
  private gains: GainNode[] = []
  private build?: Build
  private profile: EngineProfile = 'Inline-4 Turbo'
  private rpm = 900
  private raf = 0
  private revHeld = false
  private revStopTimer = 0
  private sampleBuffer?: AudioBuffer

  private async ensureContext() {
    if (!this.context) {
      this.context = new AudioContext()
      this.master = this.context.createGain()
      this.filter = this.context.createBiquadFilter()
      this.analyser = this.context.createAnalyser()
      this.analyser.fftSize = 512
      this.filter.type = 'lowpass'
      this.filter.Q.value = 4
      this.master.gain.value = 0
      this.filter.connect(this.master)
      this.master.connect(this.analyser)
      this.analyser.connect(this.context.destination)
    }
    if (this.context.state === 'suspended') await this.context.resume()
  }

  private stopSources() {
    cancelAnimationFrame(this.raf)
    window.clearTimeout(this.revStopTimer)
    this.revHeld = false
    const sources = [this.idleSource, this.revSource]
    sources.forEach((source) => {
      if (!source) return
      try { source.stop() } catch { /* source already stopped */ }
    })
    this.idleSource = undefined
    this.idleGain = undefined
    this.revSource = undefined
    this.revGain = undefined
    this.oscillators.forEach((osc) => {
      try { osc.stop() } catch { /* oscillator already stopped */ }
    })
    this.oscillators = []
    this.gains = []
  }

  private setupProcedural() {
    if (!this.context || !this.filter) return
    const config = configs[this.profile]
    this.filter.frequency.value = config.filter
    this.master!.gain.cancelScheduledValues(this.context.currentTime)
    this.master!.gain.setTargetAtTime(.32, this.context.currentTime, .08)
    config.harmonics.forEach((_harmonic, index) => {
      const osc = this.context!.createOscillator()
      const gain = this.context!.createGain()
      osc.type = index === 0 ? 'sawtooth' : 'triangle'
      gain.gain.value = index === 0 ? .34 : .12 / (index + 1)
      osc.connect(gain)
      gain.connect(this.filter!)
      osc.start()
      this.oscillators.push(osc)
      this.gains.push(gain)
    })
  }

  private createIdleSource() {
    if (!this.context || !this.filter || !this.sampleBuffer) return
    const source = this.context.createBufferSource()
    const gain = this.context.createGain()
    source.buffer = this.sampleBuffer
    source.loop = true
    source.loopStart = .12
    source.loopEnd = Math.min(1.6, this.sampleBuffer.duration)
    source.playbackRate.value = .88
    gain.gain.value = .24
    source.connect(gain)
    gain.connect(this.filter)
    source.start(0, .12)
    this.idleSource = source
    this.idleGain = gain
  }

  async start(build: Build, idle = true) {
    await this.ensureContext()
    this.stopSources()
    this.build = build
    this.profile = build.engine
    this.rpm = build.idleRpm
    this.sampleBuffer = await preloadAudio(build) ?? undefined
    if (!this.context || !this.master || !this.filter) return
    this.master.gain.cancelScheduledValues(this.context.currentTime)
    if (this.sampleBuffer) {
      this.filter.frequency.value = 400
      this.master.gain.setTargetAtTime(.62, this.context.currentTime, .08)
      if (idle) this.createIdleSource()
    } else {
      this.setupProcedural()
    }
    this.setRpm(this.rpm)
  }

  setRpm(rpm: number) {
    if (!this.build || !this.context || !this.filter) return
    const idle = this.build.idleRpm
    const redline = this.build.redlineRpm
    this.rpm = Math.max(idle, Math.min(redline, rpm))
    const ratio = (this.rpm - idle) / (redline - idle)
    if (this.sampleBuffer) {
      const rate = .88 + ratio * .26
      this.idleSource?.playbackRate.setTargetAtTime(rate, this.context.currentTime, .025)
      this.revSource?.playbackRate.setTargetAtTime(.9 + ratio * .24, this.context.currentTime, .025)
      this.filter.frequency.setTargetAtTime(400 + ratio * 17600, this.context.currentTime, .04)
    } else {
      const config = configs[this.profile]
      const base = (this.rpm / 60) * config.fundamental
      this.oscillators.forEach((osc, index) => {
        osc.frequency.setTargetAtTime(base * config.harmonics[index], this.context!.currentTime, .025)
      })
      this.filter.frequency.setTargetAtTime(config.filter + this.rpm * .18, this.context.currentTime, .05)
    }
  }

  rev(build: Build, duration = 1050) {
    if (!this.context || !this.filter) return
    cancelAnimationFrame(this.raf)
    this.build = build
    this.revHeld = true
    if (this.sampleBuffer) {
      if (this.revSource) {
        try { this.revSource.stop() } catch { /* already stopped */ }
      }
      const source = this.context.createBufferSource()
      const gain = this.context.createGain()
      source.buffer = this.sampleBuffer
      source.loop = false
      source.playbackRate.value = .9
      gain.gain.value = .01
      source.connect(gain)
      gain.connect(this.filter)
      source.start(0)
      this.revSource = source
      this.revGain = gain
      gain.gain.setTargetAtTime(.55, this.context.currentTime, .07)
      this.idleGain?.gain.setTargetAtTime(.07, this.context.currentTime, .09)
    }
    const start = performance.now()
    const from = this.rpm
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      let rpm = from + (build.redlineRpm - from) * eased
      if (t >= 1 && this.revHeld) {
        const bounce = Math.sin((now - start) * .035)
        rpm = build.redlineRpm - 72 + Math.abs(bounce) * 72
      }
      this.setRpm(rpm)
      if (t < 1 || this.revHeld) this.raf = requestAnimationFrame(tick)
    }
    this.raf = requestAnimationFrame(tick)
  }

  lift(build: Build) {
    cancelAnimationFrame(this.raf)
    this.revHeld = false
    if (!this.context || !this.filter) return
    if (this.sampleBuffer) {
      this.revGain?.gain.setTargetAtTime(.01, this.context.currentTime, .09)
      this.idleGain?.gain.setTargetAtTime(.24, this.context.currentTime, .12)
      this.revStopTimer = window.setTimeout(() => {
        if (!this.revSource) return
        try { this.revSource.stop() } catch { /* already stopped */ }
        this.revSource = undefined
        this.revGain = undefined
      }, 850)
      if (!this.idleSource) {
        this.master?.gain.setTargetAtTime(.01, this.context.currentTime, .12)
      }
    }
    const start = performance.now()
    const from = this.rpm
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 850)
      const eased = 1 - Math.pow(1 - t, 3)
      this.setRpm(from + (build.idleRpm - from) * eased)
      if (t < 1) this.raf = requestAnimationFrame(tick)
    }
    this.raf = requestAnimationFrame(tick)
  }

  getAnalyser() {
    return this.analyser
  }

  stop() {
    this.stopSources()
    if (this.context && this.master) {
      this.master.gain.cancelScheduledValues(this.context.currentTime)
      this.master.gain.setValueAtTime(0, this.context.currentTime)
    }
  }
}

let activePreview: ExhaustSynth | null = null
let activePreviewState: ((playing: boolean) => void) | undefined
let previewTimer = 0
let stopTimer = 0

export function stopExhaust() {
  window.clearTimeout(previewTimer)
  window.clearTimeout(stopTimer)
  activePreview?.stop()
  activePreview = null
  activePreviewState?.(false)
  activePreviewState = undefined
}

export async function previewExhaust(build: Build, onState?: (playing: boolean) => void) {
  if (activePreview) {
    stopExhaust()
    onState?.(false)
    return
  }
  const synth = new ExhaustSynth()
  activePreview = synth
  activePreviewState = onState
  onState?.(true)
  await synth.start(build, true)
  if (activePreview !== synth) {
    synth.stop()
    return
  }
  synth.rev(build, 1050)
  previewTimer = window.setTimeout(() => {
    synth.lift(build)
    stopTimer = window.setTimeout(() => {
      synth.stop()
      activePreview = null
      activePreviewState = undefined
      onState?.(false)
    }, 850)
  }, 3000)
}
