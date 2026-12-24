import type { IncomingMessage, ServerResponse } from 'node:http'

type Env = Record<string, string | undefined>
type ApiRequest = IncomingMessage & { body?: unknown }
type JsonRecord = Record<string, unknown>

type GenerateBuildRequest = {
  prompt?: string
  imageBase64?: string
  mimeType?: string
}

type AskEngineerRequest = {
  build?: JsonRecord
  question?: string
  history?: Array<{ role?: string; content?: string }>
}

const buildSchema = {
  type: 'object',
  properties: {
    carModel: { type: 'string' },
    buildName: { type: 'string' },
    chassisCode: { type: 'string' },
    mood: { type: 'string', enum: ['2AM Highway', 'Touge', 'Track Weapon', 'OEM+'] },
    hp: { type: 'number' },
    weight: { type: 'number' },
    zeroToHundred: { type: 'number' },
    redlineRpm: { type: 'number' },
    engineLabel: { type: 'string' },
    engineType: { type: 'string' },
    tagline: { type: 'string' },
    hotspots: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          brand: { type: 'string' },
          partName: { type: 'string' },
          category: { type: 'string' },
          impact: { type: 'string' },
          note: { type: 'string' },
        },
        required: ['brand', 'partName', 'category', 'impact', 'note'],
      },
      minItems: 5,
      maxItems: 5,
    },
  },
  required: ['carModel', 'buildName', 'chassisCode', 'mood', 'hp', 'weight', 'zeroToHundred', 'redlineRpm', 'engineLabel', 'engineType', 'tagline', 'hotspots'],
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

async function readBody(req: ApiRequest): Promise<unknown> {
  if (req.body !== undefined) return req.body
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  if (!chunks.length) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new Error('Request body must contain valid JSON.')
  }
}

function cleanJson(text: string) {
  const trimmed = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()
  return JSON.parse(trimmed) as JsonRecord
}

function fallbackBuild(prompt: string): JsonRecord {
  const hint = prompt.trim() || 'custom street build'
  return {
    carModel: hint.slice(0, 72),
    buildName: 'Midnight Spec',
    chassisCode: 'CUSTOM',
    mood: '2AM Highway',
    hp: 523,
    weight: 1725,
    zeroToHundred: 3.5,
    redlineRpm: 7200,
    engineLabel: 'CUSTOM TWIN-TURBO INLINE-6',
    engineType: 'Inline-6',
    tagline: 'A balanced local template ready for your own tuning.',
    hotspots: [
      { brand: 'Custom Spec', partName: 'Performance ECU', category: 'Engine / Induction', impact: '+30 HP', note: 'Street-focused calibration with a broad torque curve.' },
      { brand: 'Custom Spec', partName: 'Forged Wheel Set', category: 'Wheels & Fitment', impact: '-12 KG', note: 'Reduced unsprung mass for sharper turn-in.' },
      { brand: 'Custom Spec', partName: 'Carbon Aero Kit', category: 'Aero & Body', impact: '+60 KG downforce', note: 'Balanced high-speed stability.' },
      { brand: 'Custom Spec', partName: 'Adaptive Coilovers', category: 'Suspension', impact: 'Track tune', note: 'Responsive damping without sacrificing road compliance.' },
      { brand: 'Custom Spec', partName: 'Titanium Exhaust', category: 'Exhaust', impact: '-8 KG', note: 'Reduced backpressure and a sharper exhaust note.' },
    ],
  }
}

async function geminiGenerate(apiKey: string, prompt: string, imageBase64?: string, mimeType?: string) {
  const parts: JsonRecord[] = [{ text: prompt }]
  if (imageBase64) {
    parts.push({
      inline_data: {
        mime_type: mimeType || 'image/jpeg',
        data: imageBase64.replace(/^data:[^;]+;base64,/, ''),
      },
    })
  }
  let response: Response | null = null
  for (const model of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: buildSchema },
      }),
    })
    if (response.ok) break
  }
  if (!response?.ok) throw new Error(`Gemini request failed (${response?.status ?? 0}).`)
  const payload = await response.json() as JsonRecord
  const candidates = payload.candidates as Array<JsonRecord> | undefined
  const content = candidates?.[0]?.content as JsonRecord | undefined
  const partsOut = content?.parts as Array<JsonRecord> | undefined
  const text = partsOut?.[0]?.text
  if (typeof text !== 'string') throw new Error('Gemini returned no structured text.')
  return cleanJson(text)
}

async function geminiText(apiKey: string, prompt: string) {
  let response: Response | null = null
  for (const model of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: .35, maxOutputTokens: 900 },
      }),
    })
    if (response.ok) break
  }
  if (!response?.ok) throw new Error(`Gemini request failed (${response?.status ?? 0}).`)
  const payload = await response.json() as JsonRecord
  const candidates = payload.candidates as Array<JsonRecord> | undefined
  const content = candidates?.[0]?.content as JsonRecord | undefined
  const parts = content?.parts as Array<JsonRecord> | undefined
  const text = parts?.[0]?.text
  if (typeof text !== 'string') throw new Error('Gemini returned no text.')
  return text
}

async function groqChat(apiKey: string, messages: Array<{ role: string; content: string }>) {
  let response: Response | null = null
  for (const model of ['llama-3.3-70b-versatile', 'openai/gpt-oss-20b']) {
    response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, temperature: .35, max_tokens: 1200 }),
    })
    if (response.ok) break
  }
  if (!response?.ok) throw new Error(`Groq request failed (${response?.status ?? 0}).`)
  const payload = await response.json() as JsonRecord
  const choices = payload.choices as Array<JsonRecord> | undefined
  const message = choices?.[0]?.message as JsonRecord | undefined
  const content = message?.content
  if (typeof content !== 'string') throw new Error('Groq returned no text.')
  return content
}

async function generateBuild(body: GenerateBuildRequest, env: Env) {
  const prompt = body.prompt?.trim() || 'Create a realistic premium automotive build.'
  const geminiKey = env.GEMINI_API_KEY?.trim()
  const groqKey = env.GROQ_API_KEY?.trim()
  if (geminiKey) {
    try {
      return { source: 'gemini', data: await geminiGenerate(geminiKey, `Generate a realistic automotive build from this request. Return only JSON. Request: ${prompt}`, body.imageBase64, body.mimeType) }
    } catch {
      // Continue to Groq or the local template.
    }
  }
  if (groqKey && !body.imageBase64) {
    try {
      const text = await groqChat(groqKey, [
        { role: 'system', content: `Return only valid JSON matching this schema: ${JSON.stringify(buildSchema)}. Use mood exactly from 2AM Highway, Touge, Track Weapon, or OEM+. Include exactly 5 hotspots.` },
        { role: 'user', content: prompt },
      ])
      return { source: 'groq', data: cleanJson(text) }
    } catch {
      // Continue to the local template.
    }
  }
  return { source: 'fallback', data: fallbackBuild(prompt) }
}

async function askEngineer(body: AskEngineerRequest, env: Env) {
  const build = body.build ?? {}
  const question = body.question?.trim()
  if (!question) throw new Error('A question is required.')
  const mods = Array.isArray(build.mods) ? build.mods as Array<JsonRecord> : []
  const modText = mods.map((mod) => `${String(mod.label ?? '')}: ${String(mod.brand ?? '')} ${String(mod.spec ?? '')}`).join('\n')
  const system = `You are a concise motorsport race engineer. Reference this exact car and installed setup. Answer in 3-5 crisp bullet points or short paragraphs. Car: ${String(build.chassis ?? '')} / ${String(build.name ?? '')}. HP: ${String(build.hp ?? '')}. Weight: ${String(build.weight ?? '')} kg. Redline: ${String(build.redlineRpm ?? '')} RPM. Mods:\n${modText}`
  const history = (body.history ?? []).filter((item) => item.role && item.content).map((item) => ({ role: item.role ?? 'user', content: item.content ?? '' }))
  const messages = [{ role: 'system', content: system }, ...history, { role: 'user', content: question }]
  const groqKey = env.GROQ_API_KEY?.trim()
  if (groqKey) {
    try {
      return { source: 'groq', message: await groqChat(groqKey, messages) }
    } catch {
      // Continue to Gemini.
    }
  }
  const geminiKey = env.GEMINI_API_KEY?.trim()
  if (geminiKey) {
    try {
      return { source: 'gemini', message: await geminiText(geminiKey, `${system}\n\nQuestion: ${question}`) }
    } catch {
      // Continue to the local fallback.
    }
  }
  return {
    source: 'fallback',
    message: 'Offline fallback: add GEMINI_API_KEY or GROQ_API_KEY to .env, then restart the dev server. For now, start with tire pressure, alignment, and a 0.3s launch consistency check.',
  }
}

export async function handleEngineerRequest(req: ApiRequest, res: ServerResponse, env: Env = process.env) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'POST required.' })
    return
  }
  try {
    const body = await readBody(req)
    if (!body || typeof body !== 'object') throw new Error('Invalid request body.')
    const payload = body as JsonRecord
    if (payload.action === 'generate-build') {
      sendJson(res, 200, await generateBuild(payload as GenerateBuildRequest, env))
      return
    }
    if (payload.action === 'ask-engineer') {
      sendJson(res, 200, await askEngineer(payload as AskEngineerRequest, env))
      return
    }
    sendJson(res, 400, { error: 'Unknown action.' })
  } catch (error) {
    sendJson(res, 400, { error: error instanceof Error ? error.message : 'Request failed.' })
  }
}

export default async function handler(req: ApiRequest, res: ServerResponse) {
  await handleEngineerRequest(req, res)
}
