export type AiSource = 'gemini' | 'groq' | 'fallback'

export type AiHotspot = {
  brand: string
  partName: string
  category: string
  impact: string
  note: string
}

export type GeneratedBuild = {
  carModel: string
  buildName: string
  chassisCode: string
  mood: '2AM Highway' | 'Touge' | 'Track Weapon' | 'OEM+'
  hp: number
  weight: number
  zeroToHundred: number
  redlineRpm: number
  engineLabel: string
  engineType: string
  tagline: string
  hotspots: AiHotspot[]
}

export type EngineerHistoryItem = {
  role: 'user' | 'assistant'
  content: string
}

export async function requestEngineer<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch('/api/engineer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const payload = await response.json() as T & { error?: string }
  if (!response.ok) throw new Error(payload.error || 'AI engineer request failed.')
  return payload
}
