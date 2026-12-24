export type MoodTag = '2AM Highway' | 'Touge' | 'Track Weapon' | 'Clean OEM+'
export type EngineProfile = 'Rotary' | 'Inline-6' | 'Flat-6' | 'Inline-4 Turbo' | 'V6' | 'V8/V10' | 'Turbo 4'

export type Mod = {
  label: string
  brand: string
  spec: string
  note: string
}

export type Build = {
  id: string
  serial: string
  name: string
  chassis: string
  chassisCode?: string
  mood: MoodTag
  bodyColor: string
  accent: string
  engine: EngineProfile
  engineLabel: string
  idleRpm: number
  redlineRpm: number
  audioSrc: string
  image: string
  imagePosition?: string
  hp: number
  weight: number
  zeroToHundred: number
  power: number
  handling: number
  aero: number
  clout: number
  mods: Mod[]
  isCloud?: boolean
  cloudDocId?: string
}

export const initialBuilds: Build[] = [
  {
    id: 'bmw-m4',
    serial: '#NG-001',
    name: 'M4 Night Runner',
    chassis: 'BMW M4 Competition',
    chassisCode: 'G82',
    mood: '2AM Highway',
    bodyColor: '#aab5bc',
    accent: '#00F0FF',
    engine: 'Inline-6',
    engineLabel: '3.0L S58 TWIN-TURBO INLINE-6',
    idleRpm: 800,
    redlineRpm: 7200,
    audioSrc: '/audio/bmw-m4.ogg',
    image: '/cars/m4.jpg',
    imagePosition: '50% 54%',
    hp: 523,
    weight: 1725,
    zeroToHundred: 3.5,
    power: 93,
    handling: 91,
    aero: 78,
    clout: 97,
    mods: [
      { label: 'Engine / Induction', brand: 'BMW M Performance', spec: '3.0L TwinPower / 523 HP', note: 'Instant torque with a broad, linear high-RPM pull.' },
      { label: 'Wheels & Fitment', brand: 'BMW M Forged', spec: '20×9 / 20×10.5', note: 'Track-width stance with forged 826M geometry.' },
      { label: 'Aero & Body', brand: 'M Performance Carbon', spec: 'Front splitter / diffuser', note: 'Carbon aero tuned for high-speed stability.' },
      { label: 'Suspension', brand: 'BMW M Adaptive', spec: 'M Adaptive M Suspension', note: 'Fast damping changes between road and track.' },
      { label: 'Exhaust', brand: 'Akrapovič', spec: 'Titanium Evolution', note: 'Sharper inline-six bark with controlled overrun.' },
    ],
  },
  {
    id: 'huracan',
    serial: '#NG-002',
    name: 'Huracán Apex',
    chassis: 'Lamborghini Huracán STO',
    chassisCode: 'LB724',
    mood: 'Track Weapon',
    bodyColor: '#d5b914',
    accent: '#FF5500',
    engine: 'V8/V10',
    engineLabel: '5.2L NA V10',
    idleRpm: 850,
    redlineRpm: 8500,
    audioSrc: '/audio/huracan-sto.ogg',
    image: '/cars/huracan-sto-2026.jpg',
    imagePosition: '52% 54%',
    hp: 640,
    weight: 1339,
    zeroToHundred: 3.0,
    power: 98,
    handling: 96,
    aero: 99,
    clout: 100,
    mods: [
      { label: 'Engine / Induction', brand: 'Lamborghini Squadra Corse', spec: '5.2L V10 / 640 HP', note: 'Naturally aspirated urgency through 8,500 RPM.' },
      { label: 'Wheels & Fitment', brand: 'Lamborghini Forged', spec: '20×8.5 / 20×11', note: 'Ultra-light forged wheels with Bridgestone Trofeo.' },
      { label: 'Aero & Body', brand: 'Lamborghini Aero', spec: 'STO carbon aero', note: 'Active aero balance with serious circuit downforce.' },
      { label: 'Suspension', brand: 'Lamborghini Magneto', spec: 'MagneRide 2.0', note: 'Instant damping response on broken circuit surfaces.' },
      { label: 'Exhaust', brand: 'Titanium Race', spec: 'Inconel / valved', note: 'A violent V10 crescendo under full load.' },
    ],
  },
  {
    id: 'ferrari-296',
    serial: '#NG-003',
    name: 'Rosso Zero',
    chassis: 'Ferrari 296 GTB',
    chassisCode: 'F171',
    mood: '2AM Highway',
    bodyColor: '#bf1527',
    accent: '#FF2A54',
    engine: 'V6',
    engineLabel: '3.0L TWIN-TURBO 120° V6',
    idleRpm: 900,
    redlineRpm: 8500,
    audioSrc: '/audio/ferrari-296.ogg',
    image: '/cars/ferrari-296.jpg',
    imagePosition: '54% 54%',
    hp: 819,
    weight: 1470,
    zeroToHundred: 2.9,
    power: 100,
    handling: 97,
    aero: 91,
    clout: 99,
    mods: [
      { label: 'Engine / Induction', brand: 'Ferrari Hybrid', spec: '3.0L V6 / 819 HP', note: 'Electric torque fills the gap before the twin turbo arrives.' },
      { label: 'Wheels & Fitment', brand: 'Ferrari Forged', spec: '20×9.5 / 20×11', note: 'Low-mass forged wheels engineered around the hybrid chassis.' },
      { label: 'Aero & Body', brand: 'Ferrari Assetto Fiorano', spec: 'Multimatic aero', note: 'Active rear aero balances drag and downforce.' },
      { label: 'Suspension', brand: 'Multimatic', spec: 'Adaptive dampers', note: 'Fast, precise body control without losing compliance.' },
      { label: 'Exhaust', brand: 'Ferrari Titanium', spec: 'Hot-V exhaust', note: 'Compact V6 pulse with a metallic top-end scream.' },
    ],
  },
  {
    id: 'porsche-911',
    serial: '#NG-004',
    name: 'Carbon 911',
    chassis: 'Porsche 911 GT3 RS',
    chassisCode: '992',
    mood: 'Track Weapon',
    bodyColor: '#b8bdc2',
    accent: '#B026FF',
    engine: 'Flat-6',
    engineLabel: '4.0L NA FLAT-6',
    idleRpm: 950,
    redlineRpm: 9000,
    audioSrc: '/audio/gt3rs.ogg',
    image: '/cars/gt3rs.jpg',
    imagePosition: '53% 54%',
    hp: 518,
    weight: 1450,
    zeroToHundred: 3.2,
    power: 94,
    handling: 100,
    aero: 100,
    clout: 96,
    mods: [
      { label: 'Engine / Induction', brand: 'Porsche Motorsport', spec: '4.0L Flat-6 / 518 HP', note: 'Naturally aspirated response through 9,000 RPM.' },
      { label: 'Wheels & Fitment', brand: 'Porsche Centre Lock', spec: '20×9.5 / 21×12.5', note: 'Ultra-light forged wheels with Cup 2 R rubber.' },
      { label: 'Aero & Body', brand: 'Porsche Weissach', spec: 'DRS carbon aero', note: 'Active downforce with a huge rear wing.' },
      { label: 'Suspension', brand: 'Porsche Active', spec: 'PASM / ball joints', note: 'Track geometry with immediate, repeatable response.' },
      { label: 'Exhaust', brand: 'Akrapovič', spec: 'Titanium Race', note: 'Dry flat-six bark with an explosive redline.' },
    ],
  },
  {
    id: 'silvia-s15',
    serial: '#NG-005',
    name: 'Phantom S15',
    chassis: 'Nissan Silvia S15',
    chassisCode: 'S15',
    mood: 'Touge',
    bodyColor: '#c9d3d2',
    accent: '#00F0FF',
    engine: 'Inline-4 Turbo',
    engineLabel: '2.0L TURBO SR20DET INLINE-4',
    idleRpm: 900,
    redlineRpm: 7800,
    audioSrc: '/audio/jdm-turbo.ogg',
    image: '/cars/silvia-s15.jpg',
    imagePosition: '50% 58%',
    hp: 438,
    weight: 1198,
    zeroToHundred: 4.1,
    power: 89,
    handling: 93,
    aero: 82,
    clout: 98,
    mods: [
      { label: 'Engine / Induction', brand: 'HKS GTIII', spec: '1.5 bar / 438 HP', note: 'Snappy spool with a controlled torque plateau.' },
      { label: 'Wheels & Fitment', brand: 'Volk TE37SL', spec: '18×9.5 +22', note: 'Fender-level stance with 255-width semi-slicks.' },
      { label: 'Aero & Body', brand: 'Origin Lab', spec: 'GT Wing / 60 mm', note: 'Aero balance tuned for fast mountain sweepers.' },
      { label: 'Suspension', brand: 'Öhlins DFV', spec: '10K / 8K', note: 'Low, compliant and predictable over broken asphalt.' },
      { label: 'Exhaust', brand: 'Tomei Expreme Ti', spec: '80 mm titanium', note: 'Fast valve response; sharp crackle on overrun.' },
    ],
  },
  {
    id: 'honda-nsx',
    serial: '#NG-006',
    name: 'Zero-Hour NSX',
    chassis: 'Honda NSX (NC1)',
    chassisCode: 'NC1',
    mood: 'Clean OEM+',
    bodyColor: '#d4d6d4',
    accent: '#FF2A54',
    engine: 'V6',
    engineLabel: '3.5L TWIN-TURBO V6 HYBRID',
    idleRpm: 750,
    redlineRpm: 7500,
    audioSrc: '/audio/v6-hybrid.ogg',
    image: '/cars/honda-nsx.jpg',
    imagePosition: '50% 56%',
    hp: 573,
    weight: 1725,
    zeroToHundred: 2.9,
    power: 76,
    handling: 94,
    aero: 74,
    clout: 93,
    mods: [
      { label: 'Engine / Induction', brand: 'Honda Sport Hybrid', spec: '3.5L / 573 HP', note: 'Twin-turbo V6 torque assisted by three electric motors.' },
      { label: 'Wheels & Fitment', brand: 'Desmond Regamaster', spec: '17×8 / 17×9', note: 'Period-correct fitment with modern tire sizing.' },
      { label: 'Aero & Body', brand: 'OEM NSX-R', spec: 'Rear lip / side skirt', note: 'Factory geometry, restored and subtly sharpened.' },
      { label: 'Suspension', brand: 'Mugen', spec: 'Sports suspension', note: 'Unhurried compliance and excellent mid-corner balance.' },
      { label: 'Exhaust', brand: 'Honda Performance', spec: 'Sport exhaust', note: 'Hybrid V6 resonance with a crisp electric torque fill.' },
    ],
  },
]
