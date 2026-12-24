import { useState, type ChangeEvent, type FormEvent } from 'react'
import { RotateCcw, Save, Sparkles, Upload, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Build, EngineProfile, MoodTag } from '../data/builds'
import { requestEngineer, type AiHotspot, type AiSource, type GeneratedBuild } from '../utils/ai'

type Props = {
  open: boolean
  onClose: () => void
  onSave: (build: Build) => void | Promise<void>
  onReset: () => void
  customBuildCount: number
}

const photoPresets = [
  { label: 'BMW M4', value: '/cars/m4.jpg' },
  { label: 'Lamborghini STO', value: '/cars/huracan-sto-2026.jpg' },
  { label: 'Ferrari 296', value: '/cars/ferrari-296.jpg' },
  { label: 'Porsche GT3 RS', value: '/cars/gt3rs.jpg' },
  { label: 'Nissan S15', value: '/cars/silvia-s15.jpg' },
  { label: 'Honda NSX', value: '/cars/honda-nsx.jpg' },
]

export function AddBuildDrawer({ open, onClose, onSave, onReset, customBuildCount }: Props) {
  const [name, setName] = useState('')
  const [carModel, setCarModel] = useState('')
  const [chassisCode, setChassisCode] = useState('')
  const [mood, setMood] = useState<MoodTag>('2AM Highway')
  const [hp, setHp] = useState('523')
  const [weight, setWeight] = useState('1725')
  const [acceleration, setAcceleration] = useState('3.5')
  const [redlineRpm, setRedlineRpm] = useState('7200')
  const [engine, setEngine] = useState<EngineProfile>('Flat-6')
  const [engineLabel, setEngineLabel] = useState('4.0L NA FLAT-6')
  const [photoPreset, setPhotoPreset] = useState(photoPresets[0].value)
  const [customUrl, setCustomUrl] = useState('')
  const [error, setError] = useState('')
  const [aiPrompt, setAiPrompt] = useState('')
  const [uploadedImage, setUploadedImage] = useState('')
  const [uploadedMime, setUploadedMime] = useState('image/jpeg')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiSource, setAiSource] = useState<AiSource | null>(null)
  const [aiTagline, setAiTagline] = useState('')
  const [hotspots, setHotspots] = useState<AiHotspot[]>([])
  const [submitting, setSubmitting] = useState(false)
  const previewImage = uploadedImage || customUrl.trim() || photoPreset

  const resetDefaults = () => {
    setName('')
    setCarModel('')
    setChassisCode('')
    setMood('2AM Highway')
    setHp('523')
    setWeight('1725')
    setAcceleration('3.5')
    setRedlineRpm('7200')
    setEngine('Flat-6')
    setEngineLabel('4.0L NA FLAT-6')
    setPhotoPreset(photoPresets[0].value)
    setCustomUrl('')
    setError('')
    setAiPrompt('')
    setUploadedImage('')
    setUploadedMime('image/jpeg')
    setAiSource(null)
    setAiTagline('')
    setHotspots([])
  }

  const uploadImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploadedMime(file.type || 'image/jpeg')
    const reader = new FileReader()
    reader.onload = () => setUploadedImage(String(reader.result ?? ''))
    reader.readAsDataURL(file)
  }

  const mapEngine = (value: string): EngineProfile => {
    const normalized = value.toLowerCase()
    if (normalized.includes('rotary')) return 'Rotary'
    if (normalized.includes('v8') || normalized.includes('v10')) return 'V8/V10'
    if (normalized.includes('v6')) return 'V6'
    if (normalized.includes('inline-6') || normalized.includes('inline 6')) return 'Inline-6'
    if (normalized.includes('turbo 4') || normalized.includes('inline-4') || normalized.includes('inline 4')) return 'Inline-4 Turbo'
    return 'Flat-6'
  }

  const generateBuild = async () => {
    if (!aiPrompt.trim() && !uploadedImage) {
      setError('Add a prompt or upload a car photo first.')
      return
    }
    setError('')
    setAiLoading(true)
    try {
      const result = await requestEngineer<{ source: AiSource; data: GeneratedBuild }>({
        action: 'generate-build',
        prompt: aiPrompt,
        imageBase64: uploadedImage,
        mimeType: uploadedMime,
      })
      const data = result.data
      setName(data.buildName)
      setCarModel(data.carModel)
      setChassisCode(data.chassisCode)
      setMood(data.mood === 'OEM+' ? 'Clean OEM+' : data.mood)
      setHp(String(data.hp))
      setWeight(String(data.weight))
      setAcceleration(String(data.zeroToHundred))
      setRedlineRpm(String(data.redlineRpm))
      setEngine(mapEngine(data.engineType))
      setEngineLabel(data.engineLabel)
      setAiTagline(data.tagline)
      setHotspots(Array.isArray(data.hotspots) ? data.hotspots.slice(0, 5) : [])
      setAiSource(result.source)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'AI generation failed.')
    } finally {
      setAiLoading(false)
    }
  }

  const updateHotspot = (index: number, field: keyof AiHotspot, value: string) => {
    setHotspots((current) => current.map((hotspot, hotspotIndex) => hotspotIndex === index ? { ...hotspot, [field]: value } : hotspot))
  }

  const compressUploadedImage = (dataUrl: string) => new Promise<string>((resolve) => {
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(1, 800 / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      const context = canvas.getContext('2d')
      if (!context) {
        resolve(dataUrl)
        return
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/jpeg', .72))
    }
    image.onerror = () => resolve(dataUrl)
    image.src = dataUrl
  })

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim() || !carModel.trim() || !chassisCode.trim()) {
      setError('Build name, car model, and chassis code are required.')
      return
    }
    setSubmitting(true)
    const image = uploadedImage
      ? await compressUploadedImage(uploadedImage)
      : customUrl.trim() || photoPreset
    const engineMetadata: Record<EngineProfile, { label: string; idle: number; redline: number; audio: string }> = {
      'Flat-6': { label: '4.0L NA FLAT-6', idle: 950, redline: 9000, audio: '/audio/gt3rs.ogg' },
      'Inline-6': { label: '3.0L S58 TWIN-TURBO INLINE-6', idle: 800, redline: 7200, audio: '/audio/bmw-m4.ogg' },
      'V8/V10': { label: '5.2L NA V10', idle: 850, redline: 8500, audio: '/audio/huracan-sto.ogg' },
      'Turbo 4': { label: '2.0L TURBO INLINE-4', idle: 900, redline: 7800, audio: '/audio/jdm-turbo.ogg' },
      Rotary: { label: '1.3L TWIN-ROTOR', idle: 900, redline: 8500, audio: '/audio/jdm-turbo.ogg' },
      V6: { label: '3.0L TWIN-TURBO V6', idle: 900, redline: 8500, audio: '/audio/ferrari-296.ogg' },
      'Inline-4 Turbo': { label: '2.0L TURBO INLINE-4', idle: 900, redline: 7800, audio: '/audio/jdm-turbo.ogg' },
    }
    const metadata = engineMetadata[engine]
    const build: Build = {
      id: `custom-${Date.now()}`,
      serial: `#NG-${String(Date.now()).slice(-3)}`,
      name: name.trim(),
      chassis: carModel.trim(),
      chassisCode: chassisCode.trim().toUpperCase(),
      mood,
      engine,
      engineLabel: engineLabel.trim() || metadata.label,
      idleRpm: metadata.idle,
      redlineRpm: Number(redlineRpm) || metadata.redline,
      audioSrc: metadata.audio,
      image,
      imagePosition: '50% 54%',
      bodyColor: '#aab5bc',
      accent: '#00F0FF',
      hp: Number(hp),
      weight: Number(weight),
      zeroToHundred: Number(acceleration),
      power: 86,
      handling: 88,
      aero: 80,
      clout: 92,
      mods: hotspots.length === 5
        ? hotspots.map((hotspot) => ({
            label: hotspot.category,
            brand: hotspot.brand,
            spec: `${hotspot.partName} · ${hotspot.impact}`,
            note: hotspot.note,
          }))
        : [
            { label: 'Engine / Induction', brand: 'Custom Spec', spec: `${engine} / ${hp} HP`, note: 'Custom performance package.' },
            { label: 'Wheels & Fitment', brand: 'Custom Spec', spec: 'Street fitment', note: 'Road-focused wheel and tire package.' },
            { label: 'Aero & Body', brand: 'Custom Spec', spec: 'Street aero', note: 'Balanced visual and aerodynamic package.' },
            { label: 'Suspension', brand: 'Custom Spec', spec: 'Road tune', note: 'Comfortable, responsive street setup.' },
            { label: 'Exhaust', brand: 'Custom Spec', spec: engine, note: 'Procedural exhaust profile.' },
          ],
    }
    await onSave(build)
    setSubmitting(false)
    resetDefaults()
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="drawer-backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.aside className="drawer" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 28, stiffness: 220 }}>
            <div className="drawer-head">
              <div><small>LOCAL GARAGE</small><h2>SUBMIT BUILD</h2></div>
              <button onClick={onClose} aria-label="Close submit build drawer"><X /></button>
            </div>
            <form onSubmit={submit}>
              <section className={`ai-autofill ${aiLoading ? 'loading' : ''}`}>
                <div className="ai-autofill-title"><Sparkles size={15} /><span>AI AUTO-FILL</span>{aiSource && <b>{aiSource === 'gemini' ? 'Generated via Gemini AI' : aiSource === 'groq' ? 'Generated via Groq AI' : 'Local template'}</b>}</div>
                <label>PROMPT<input value={aiPrompt} onChange={(event) => setAiPrompt(event.target.value)} placeholder="e.g. 1999 Nissan Skyline R34 midnight highway build" /></label>
                <div className="ai-autofill-actions">
                  <label className="photo-upload"><Upload size={13} /> {uploadedImage ? 'Photo ready' : 'Upload car photo'}<input type="file" accept="image/*" onChange={uploadImage} /></label>
                  <button type="button" onClick={() => void generateBuild()} disabled={aiLoading}>{aiLoading ? 'Analyzing…' : uploadedImage ? 'Identify Uploaded Photo' : 'Auto-Fill with AI'}</button>
                </div>
                <div className="photo-preview">
                  <img src={previewImage} alt="Selected build preview" />
                  <span>{uploadedImage ? 'UPLOADED PHOTO' : customUrl.trim() ? 'CUSTOM IMAGE URL' : 'PHOTO PRESET'}</span>
                </div>
                {aiTagline && <p className="ai-tagline">{aiTagline}</p>}
                {aiLoading && <div className="ai-shimmer" />}
              </section>
              <label>BUILD NAME<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="MIDNIGHT SPECIAL" /></label>
              <label>CAR MODEL<input required value={carModel} onChange={(e) => setCarModel(e.target.value)} placeholder="BMW M4 Competition" /></label>
              <label>CHASSIS CODE<input required value={chassisCode} onChange={(e) => setChassisCode(e.target.value)} placeholder="G82" /></label>
              <div className="form-grid">
                <label>MOOD TAG<select value={mood} onChange={(e) => setMood(e.target.value as MoodTag)}><option>2AM Highway</option><option>Touge</option><option>Track Weapon</option><option>Clean OEM+</option></select></label>
                <label>ENGINE SOUND<select value={engine} onChange={(e) => setEngine(e.target.value as EngineProfile)}><option>Flat-6</option><option>Inline-6</option><option>V8/V10</option><option>Turbo 4</option><option>Rotary</option></select></label>
              </div>
              <div className="form-grid">
                <label>HP<input required min="1" type="number" value={hp} onChange={(e) => setHp(e.target.value)} /></label>
                <label>WEIGHT (KG)<input required min="1" type="number" value={weight} onChange={(e) => setWeight(e.target.value)} /></label>
              </div>
              <label>0—100 (SECONDS)<input required min=".1" step=".1" type="number" value={acceleration} onChange={(e) => setAcceleration(e.target.value)} /></label>
              <div className="form-grid">
                <label>ENGINE LABEL<input value={engineLabel} onChange={(e) => setEngineLabel(e.target.value)} /></label>
                <label>REDLINE RPM<input required min="1000" type="number" value={redlineRpm} onChange={(e) => setRedlineRpm(e.target.value)} /></label>
              </div>
              <label>PHOTO PRESET<select value={photoPreset} onChange={(e) => setPhotoPreset(e.target.value)}>{photoPresets.map((preset) => <option key={preset.value} value={preset.value}>{preset.label}</option>)}</select></label>
              <label>CUSTOM IMAGE URL<input type="url" value={customUrl} onChange={(e) => setCustomUrl(e.target.value)} placeholder="https://…" /></label>
              {hotspots.length === 5 && (
                <details className="ai-hotspots">
                  <summary>AI MOD HOTSPOTS · 5 PARTS</summary>
                  {hotspots.map((hotspot, index) => (
                    <div className="ai-hotspot" key={`${hotspot.category}-${index}`}>
                      <small>{String(index + 1).padStart(2, '0')} // {hotspot.category}</small>
                      <input value={hotspot.category} aria-label={`Hotspot ${index + 1} category`} onChange={(event) => updateHotspot(index, 'category', event.target.value)} />
                      <input value={hotspot.brand} aria-label={`Hotspot ${index + 1} brand`} onChange={(event) => updateHotspot(index, 'brand', event.target.value)} />
                      <input value={hotspot.partName} aria-label={`Hotspot ${index + 1} part name`} onChange={(event) => updateHotspot(index, 'partName', event.target.value)} />
                      <input value={hotspot.impact} aria-label={`Hotspot ${index + 1} impact`} onChange={(event) => updateHotspot(index, 'impact', event.target.value)} />
                      <textarea value={hotspot.note} aria-label={`Hotspot ${index + 1} note`} onChange={(event) => updateHotspot(index, 'note', event.target.value)} />
                    </div>
                  ))}
                </details>
              )}
              {error && <p className="form-error">{error}</p>}
              <button className="save-build" type="submit" disabled={submitting}><Save size={16} /> {submitting ? 'SAVING…' : 'ADD TO GARAGE'}</button>
              <div className="drawer-secondary">
                <button type="button" onClick={resetDefaults}><RotateCcw size={13} /> Reset Form</button>
                {customBuildCount > 0 && <button type="button" onClick={onReset}>Reset Custom Builds</button>}
              </div>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
