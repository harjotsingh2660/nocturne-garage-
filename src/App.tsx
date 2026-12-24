import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, Bookmark, Play, Search, X } from 'lucide-react'
import { initialBuilds, type Build, type MoodTag } from './data/builds'
import { previewExhaust, stopExhaust } from './utils/exhaustSynth'
import { Navbar } from './components/Navbar'
import { BuildCard } from './components/BuildCard'
import { BuildModal } from './components/BuildModal'
import { AddBuildDrawer } from './components/AddBuildDrawer'
import { Toast, type ToastMessage } from './components/Toast'
import EdgeBlurMarqueeHero from './components/ui/edge-blur-marquee-hero'
import { DossierTransition } from './components/DossierTransition'
import { CompareModal } from './components/CompareModal'
import { WelcomeBriefing } from './components/WelcomeBriefing'
import { PreloaderCurtain } from './components/PreloaderCurtain'
import { CinematicFooter } from './components/ui/motion-footer'
import { CommandPalette, type PaletteAction } from './components/CommandPalette'
import { buildLinkId, findBuildByLinkId } from './utils/buildLinks'
import { isCloudEnabled } from './lib/firebase'
import {
  deleteCloudBuild,
  readLikedIds,
  readLocalLikeCounts,
  saveCloudBuild,
  subscribeToGarage,
  subscribeToLikes,
  toggleCloudLike,
  writeLocalBuilds,
  writeLocalLike,
} from './lib/cloudGarage'
import './App.css'

const marqueeRows = [
  [
    { src: '/cars/m4.jpg', alt: 'BMW M4 Competition' },
    { src: '/cars/huracan-sto-2026.jpg', alt: 'Lamborghini Huracan STO' },
    { src: '/cars/ferrari-296.jpg', alt: 'Ferrari 296 GTB' },
  ],
  [
    { src: '/cars/gt3rs.jpg', alt: 'Porsche 911 GT3 RS' },
    { src: '/cars/silvia-s15.jpg', alt: 'Nissan Silvia S15' },
    { src: '/cars/honda-nsx.jpg', alt: 'Honda NSX' },
  ],
  [
    { src: '/cars/ferrari-296.jpg', alt: 'Ferrari 296 GTB at night' },
    { src: '/cars/m4.jpg', alt: 'BMW M4 Competition in profile' },
    { src: '/cars/gt3rs.jpg', alt: 'Porsche 911 GT3 RS track build' },
  ],
]

type SortMode = 'default' | 'hp' | 'fastest' | 'lightest' | 'respected'

function App() {
  const [mood, setMood] = useState<'All Builds' | MoodTag>('All Builds')
  const [grain, setGrain] = useState(true)
  const [audioEnabled, setAudioEnabled] = useState(true)
  const [drawer, setDrawer] = useState(false)
  const [selected, setSelected] = useState<Build | null>(() => {
    const linkId = new URLSearchParams(window.location.search).get('build')
    return linkId ? findBuildByLinkId(initialBuilds, linkId) ?? null : null
  })
  const [transitionBuild, setTransitionBuild] = useState<Build | null>(null)
  const [viewMode, setViewMode] = useState<'editorial' | 'compact'>('editorial')
  const [activeSection, setActiveSection] = useState('hero')
  const [scrollProgress, setScrollProgress] = useState(0)
  const [utilityVisible, setUtilityVisible] = useState(false)
  const { scrollY } = useScroll()
  const heroScale = useTransform(scrollY, [0, 900], [1, .94])
  const heroOpacity = useTransform(scrollY, [0, 850], [1, .45])
  const [customBuilds, setCustomBuilds] = useState<Build[]>(() => {
    try {
      const stored = localStorage.getItem('nocturne-garage-builds')
      return stored ? JSON.parse(stored) as Build[] : []
    } catch {
      localStorage.removeItem('nocturne-garage-builds')
      return []
    }
  })
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [heroPlaying, setHeroPlaying] = useState(false)
  const [query, setQuery] = useState('')
  const [sortMode, setSortMode] = useState<SortMode>('default')
  const [savedOnly, setSavedOnly] = useState(false)
  const [savedBuildIds, setSavedBuildIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('nocturne_saved_builds')
      return stored ? JSON.parse(stored) as string[] : []
    } catch {
      localStorage.removeItem('nocturne_saved_builds')
      return []
    }
  })
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [compareOpen, setCompareOpen] = useState(false)
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>(() => readLocalLikeCounts())
  const [likedBuildIds, setLikedBuildIds] = useState<string[]>(() => readLikedIds())
  const [welcomeOpen, setWelcomeOpen] = useState(false)
  const [preloaderOpen, setPreloaderOpen] = useState(() => !new URLSearchParams(window.location.search).has('build'))
  const [preloaderReplay, setPreloaderReplay] = useState(false)
  const [preloaderRun, setPreloaderRun] = useState(0)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const resolvedDeepLinkRef = useRef<string | null>(null)

  const builds = useMemo(() => [
    ...initialBuilds,
    ...customBuilds.filter((build) => !initialBuilds.some((initial) => initial.id === build.id)),
  ], [customBuilds])
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    const result = builds.filter((build) => {
      if (mood !== 'All Builds' && build.mood !== mood) return false
      if (savedOnly && !savedBuildIds.includes(build.id)) return false
      if (!term) return true
      const searchable = [
        build.name,
        build.chassis,
        build.chassisCode ?? '',
        build.engineLabel,
        ...build.mods.flatMap((mod) => [mod.label, mod.brand, mod.spec]),
      ].join(' ').toLowerCase()
      return searchable.includes(term)
    })
    if (sortMode === 'hp') return [...result].sort((a, b) => b.hp - a.hp)
    if (sortMode === 'fastest') return [...result].sort((a, b) => a.zeroToHundred - b.zeroToHundred)
    if (sortMode === 'lightest') return [...result].sort((a, b) => a.weight - b.weight)
    if (sortMode === 'respected') return [...result].sort((a, b) => (likeCounts[b.id] ?? 0) - (likeCounts[a.id] ?? 0))
    return result
  }, [builds, mood, query, savedOnly, savedBuildIds, sortMode, likeCounts])
  const compareBuilds = useMemo(() => {
    if (compareIds.length !== 2) return null
    const left = builds.find((build) => build.id === compareIds[0])
    const right = builds.find((build) => build.id === compareIds[1])
    return left && right ? [left, right] as [Build, Build] : null
  }, [builds, compareIds])
  const featured = initialBuilds[3]

  const completePreloader = useCallback(() => {
    setPreloaderOpen(false)
    if (!preloaderReplay && localStorage.getItem('nocturne_welcomed') !== '1') {
      setWelcomeOpen(true)
    }
    setPreloaderReplay(false)
  }, [preloaderReplay])

  useEffect(() => subscribeToGarage(setCustomBuilds), [])

  useEffect(() => subscribeToLikes(setLikeCounts), [])

  useEffect(() => {
    const linkId = new URLSearchParams(window.location.search).get('build')
    if (!linkId || selected || resolvedDeepLinkRef.current === linkId) return
    const match = findBuildByLinkId(builds, linkId)
    if (match) {
      resolvedDeepLinkRef.current = linkId
      // oxlint-disable-next-line react/set-state-in-effect
      setSelected(match)
    }
  }, [builds, selected])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const url = new URL(window.location.href)
    if (selected) {
      const linkId = buildLinkId(selected)
      resolvedDeepLinkRef.current = linkId
      url.searchParams.set('build', linkId)
    } else {
      url.searchParams.delete('build')
    }
    window.history.replaceState({}, '', url)
  }, [selected])

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setScrollProgress(max > 0 ? window.scrollY / max : 0)
      const archive = document.querySelector('.archive')?.getBoundingClientRect()
      const footer = document.querySelector('.cinematic-footer')?.getBoundingClientRect()
      setUtilityVisible((archive?.top ?? 999) < 180)
      if (footer && footer.top < window.innerHeight * .55) setActiveSection('footer')
      else if (archive && archive.top < window.innerHeight * .55) setActiveSection('archive')
      else setActiveSection('hero')
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const openDossier = (build: Build) => {
    setTransitionBuild(build)
  }

  const completeTransition = () => {
    const build = transitionBuild
    setTransitionBuild(null)
    if (build) setSelected(build)
  }

  const notify = (message: string) => {
    setToast({ id: Date.now(), message })
    window.setTimeout(() => setToast(null), 2200)
  }

  const handleFilter = (nextMood: 'All Builds' | MoodTag) => {
    setMood(nextMood)
    if (nextMood !== 'All Builds' || window.scrollY > 80) {
      window.requestAnimationFrame(() => {
        document.querySelector('.archive')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    }
  }

  const resetToTop = () => {
    setSelected(null)
    setTransitionBuild(null)
    setMood('All Builds')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const scrollToArchive = () => {
    document.querySelector('.archive')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const enterGarage = () => {
    localStorage.setItem('nocturne_welcomed', '1')
    setWelcomeOpen(false)
  }

  const exploreCars = () => {
    localStorage.setItem('nocturne_welcomed', '1')
    setWelcomeOpen(false)
    window.requestAnimationFrame(scrollToArchive)
  }

  const replayIntro = () => {
    setPreloaderReplay(true)
    setPreloaderRun((run) => run + 1)
    setPreloaderOpen(true)
  }

  const handlePaletteAction = (action: PaletteAction) => {
    if (action === 'submit') setDrawer(true)
    if (action === 'sound') toggleAudio()
    if (action === 'grain') toggleGrain()
    if (action === 'guide') setWelcomeOpen(true)
    if (action === 'replay') replayIntro()
    if (action === 'respected') setSortMode('respected')
    if (action === 'night-runs') scrollToArchive()
  }

  const toggleGrain = () => {
    const next = !grain
    setGrain(next)
    notify(`Film Grain: ${next ? 'Enabled' : 'Disabled'}`)
  }

  const toggleAudio = () => {
    const next = !audioEnabled
    if (!next) stopExhaust()
    setAudioEnabled(next)
    notify(next ? 'Sound Enabled' : 'Sound Muted')
  }

  const saveBuild = async (build: Build) => {
    const cloudBuild = await saveCloudBuild(build)
    const persistedBuild = cloudBuild ?? build
    const next = [persistedBuild, ...customBuilds.filter((item) => item.id !== persistedBuild.id)]
    setCustomBuilds(next)
    if (!cloudBuild) writeLocalBuilds(next)
    setDrawer(false)
    notify(cloudBuild ? 'Build synced to cloud' : 'Build saved locally')
  }

  const deleteBuild = async (build: Build) => {
    if (build.isCloud) await deleteCloudBuild(build)
    const next = customBuilds.filter((item) => item.id !== build.id)
    setCustomBuilds(next)
    writeLocalBuilds(next)
    notify(build.isCloud ? 'Cloud build deleted' : 'Custom build deleted')
  }

  const toggleRespect = async (build: Build) => {
    const liked = likedBuildIds.includes(build.id)
    const currentCount = likeCounts[build.id] ?? 0
    const nextLiked = liked
      ? likedBuildIds.filter((id) => id !== build.id)
      : [...likedBuildIds, build.id]
    setLikedBuildIds(nextLiked)
    localStorage.setItem('nocturne_liked_builds', JSON.stringify(nextLiked))
    const cloudUpdated = await toggleCloudLike(build.id, currentCount, liked)
    if (cloudUpdated) {
      setLikeCounts((current) => ({
        ...current,
        [build.id]: liked && currentCount <= 1 ? 0 : Math.max(0, currentCount + (liked ? -1 : 1)),
      }))
    } else {
      const local = writeLocalLike(build.id, liked, currentCount)
      setLikeCounts((current) => ({ ...current, [build.id]: local.count }))
    }
  }

  const toggleSaved = (build: Build) => {
    const next = savedBuildIds.includes(build.id)
      ? savedBuildIds.filter((id) => id !== build.id)
      : [...savedBuildIds, build.id]
    setSavedBuildIds(next)
    localStorage.setItem('nocturne_saved_builds', JSON.stringify(next))
    notify(next.includes(build.id) ? 'Build saved to garage' : 'Build removed from garage')
  }

  const toggleCompare = (build: Build) => {
    if (compareIds.includes(build.id)) {
      setCompareIds(compareIds.filter((id) => id !== build.id))
      return
    }
    if (compareIds.length === 2) {
      notify('Clear one selection before adding another')
      return
    }
    setCompareIds([...compareIds, build.id])
  }

  const resetCustomBuilds = async () => {
    await Promise.all(customBuilds.filter((build) => build.isCloud).map(deleteCloudBuild))
    setCustomBuilds([])
    writeLocalBuilds([])
    notify('Custom builds reset')
  }

  return (
    <div className="app">
      {grain && <div className="film-grain" />}
      <Navbar
        mood={mood}
        grain={grain}
        setGrain={toggleGrain}
        audio={audioEnabled}
        setAudio={toggleAudio}
        onAdd={() => setDrawer(true)}
        onLogo={resetToTop}
        onFilter={handleFilter}
        onGuide={() => setWelcomeOpen(true)}
        onOpenPalette={() => setPaletteOpen(true)}
        builds={builds}
      />

      <div className="relative z-10 bg-[#06070A] overflow-x-clip border-b border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.95)]">
        <main>
        <motion.section className="marquee-hero-shell" style={{ scale: heroScale, opacity: heroOpacity }}>
          <EdgeBlurMarqueeHero
            rowImages={marqueeRows}
            rows={3}
            directions={['ltr', 'rtl', 'ltr']}
            speed={34}
            draggable
            cardWidth={340}
            cardHeight={250}
            phoneCardWidth={240}
            phoneCardHeight={180}
            cardGap={24}
            rowGap={24}
            radius={14}
            sharp={54}
            curve={82}
            depth={72}
            blur={18}
            stretch={122}
            smear={48}
            rainbow={62}
            wobble={14}
            sideFade={22}
            edgeFade={12}
            backdrop
            backdropShape="oval"
            backdropWidth={42}
            backdropHeight={52}
            backdropSoftness={32}
            backdropOpacity={78}
            backdropBlur={12}
            background="#06070A"
            backdropColor="#06070A"
            headline="Nocturne Garage featured build"
            className="nocturne-marquee"
          >
            <div className="marquee-hero-content">
              <div className="hero-copy">
                <small>FEATURED TONIGHT // {featured.serial}</small>
                <h1>Carbon 911<br /><span>GT3 RS</span></h1>
                <p>Naturally aspirated flat-six, active carbon aero, and 9,000 RPM of intent.</p>
                <div className="hero-actions">
                  <button onClick={() => openDossier(featured)}>Inspect Dossier <ArrowRight size={15} /></button>
                  <button
                    className="hero-preview"
                    onClick={() => audioEnabled && void previewExhaust(featured, setHeroPlaying)}
                  >
                    {heroPlaying ? <span className="stop-icon">■</span> : <Play size={13} fill="currentColor" />}
                    {heroPlaying ? 'Stop Exhaust' : 'Preview Exhaust'}
                  </button>
                  {heroPlaying && <span className="hero-equalizer" aria-label="Exhaust playing"><i /><i /><i /><i /><i /></span>}
                </div>
              </div>
              <div className="hero-specs">
                <div><strong>{featured.hp}</strong><span>HP</span></div>
                <div><strong>9,000</strong><span>RPM</span></div>
                <div><strong>{featured.zeroToHundred}</strong><span>0—100 SEC</span></div>
              </div>
            </div>
          </EdgeBlurMarqueeHero>
        </motion.section>

        <section className="archive">
          <div className="archive-head" id="build-grid">
            <div><small>BUILD ARCHIVE // 2026</small><h2>THE NIGHT RUNS</h2></div>
            <span>{filtered.length.toString().padStart(2, '0')} BUILDS</span>
          </div>
          <div className="garage-filter-strip">
            <label className="garage-search">
              <Search size={14} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search model, build, chassis or mod…" aria-label="Search builds" />
            </label>
            <select value={sortMode} onChange={(event) => setSortMode(event.target.value as SortMode)} aria-label="Sort builds">
              <option value="default">Default order</option>
              <option value="hp">Highest HP</option>
              <option value="fastest">Fastest 0–100</option>
              <option value="lightest">Lightest</option>
              <option value="respected">Most Respected</option>
            </select>
            <button className={savedOnly ? 'active' : ''} onClick={() => setSavedOnly(!savedOnly)} aria-pressed={savedOnly}>
              <Bookmark size={13} fill={savedOnly ? 'currentColor' : 'none'} /> Saved ({savedBuildIds.length})
            </button>
          </div>
          <div className={`build-grid ${viewMode === 'compact' ? 'compact' : ''}`}>
            {filtered.map((build, index) => (
              <BuildCard
                key={build.id}
                build={build}
                audioEnabled={audioEnabled}
                onOpen={openDossier}
                index={index}
                featured={index === 0}
                saved={savedBuildIds.includes(build.id)}
                compareSelected={compareIds.includes(build.id)}
                onToggleSaved={toggleSaved}
                onToggleCompare={toggleCompare}
                respectCount={likeCounts[build.id] ?? 0}
                respected={likedBuildIds.includes(build.id)}
                onToggleRespect={toggleRespect}
                onDelete={deleteBuild}
              />
            ))}
          </div>
        </section>
        </main>
      </div>
      <CinematicFooter
        cloudEnabled={isCloudEnabled}
        onSubmit={() => setDrawer(true)}
        onCompareGuide={() => {
          scrollToArchive()
          notify('Select Compare on any 2 build cards')
        }}
        onBrowse={scrollToArchive}
        onInspect={() => openDossier(featured)}
        onGuide={() => setWelcomeOpen(true)}
        onReplay={replayIntro}
        onTop={resetToTop}
      />
      <div className="waypoint-rail">
        <div className="rail-line"><i style={{ height: `${scrollProgress * 100}%` }} /></div>
        {[['hero', '01 // HERO'], ['archive', '02 // THE NIGHT RUNS'], ['footer', '03 // NIGHT PROTOCOL']].map(([id, label]) => (
          <button key={id} className={activeSection === id ? 'active' : ''} onClick={() => document.querySelector(id === 'hero' ? '.marquee-hero-shell' : id === 'archive' ? '.archive' : '.cinematic-footer')?.scrollIntoView({ behavior: 'smooth' })}>
            <span />{label}
          </button>
        ))}
      </div>
      <AnimatePresence>
        {utilityVisible && (
          <motion.div className="scroll-utility" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
            <button className={viewMode === 'editorial' ? 'active' : ''} onClick={() => setViewMode('editorial')}>Editorial Grid</button>
            <button className={viewMode === 'compact' ? 'active' : ''} onClick={() => setViewMode('compact')}>Compact List</button>
            <button onClick={() => openDossier(builds[Math.floor(Math.random() * builds.length)])}>Shuffle Spotlight</button>
          </motion.div>
        )}
      </AnimatePresence>
      <DossierTransition build={transitionBuild} onComplete={completeTransition} />
      <BuildModal
        key={selected?.id ?? 'closed'}
        build={selected}
        audioEnabled={audioEnabled}
        saved={selected ? savedBuildIds.includes(selected.id) : false}
        onToggleSaved={toggleSaved}
        respectCount={selected ? likeCounts[selected.id] ?? 0 : 0}
        respected={selected ? likedBuildIds.includes(selected.id) : false}
        onToggleRespect={toggleRespect}
        onClose={() => setSelected(null)}
        onToast={notify}
      />
      <AddBuildDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        onSave={saveBuild}
        onReset={resetCustomBuilds}
        customBuildCount={customBuilds.length}
      />
      <Toast toast={toast} />
      {compareBuilds && compareIds.length === 2 && (
        <div className="compare-dock">
          <span>{compareBuilds[0].name} <b>vs</b> {compareBuilds[1].name}</span>
          <button onClick={() => setCompareOpen(true)}>Launch Comparison <ArrowRight size={14} /></button>
          <button className="compare-clear" onClick={() => setCompareIds([])} aria-label="Clear comparison"><X size={14} /> Clear</button>
        </div>
      )}
      <CompareModal builds={compareOpen ? compareBuilds : null} onClose={() => setCompareOpen(false)} />
      <CommandPalette open={paletteOpen} builds={builds} onClose={() => setPaletteOpen(false)} onOpenBuild={openDossier} onAction={handlePaletteAction} />
      <WelcomeBriefing open={welcomeOpen} onDismiss={() => setWelcomeOpen(false)} onEnter={enterGarage} onExplore={exploreCars} />
      <PreloaderCurtain key={preloaderRun} open={preloaderOpen} onComplete={completePreloader} />
    </div>
  )
}

export default App
