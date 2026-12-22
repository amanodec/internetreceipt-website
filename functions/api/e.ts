// Cloudflare Pages Function: cookie-free, PII-free aggregate event collector.
// Bind a Workers Analytics Engine dataset named ANALYTICS when enabling VITE_ENABLE_METRICS=1.

type Env = {
  ANALYTICS?: {
    writeDataPoint(point: { blobs?: string[]; doubles?: number[]; indexes?: string[] }): void
  }
}

const EVENTS = new Set([
  'page_view',
  'quiz_q1',
  'quiz_complete',
  'quiz_retake',
  'card_open',
  'card_save',
  'friend_share',
  'handoff_share',
  'handoff_copy',
  'handoff_calendar',
  'cws_click',
])

const ROUTES = new Set(['/', '/get', '/personality', '/privacy', '/support'])

const DEVICES = new Set([
  'ig_ios',
  'ig_android',
  'tt_iab',
  'other_iab',
  'mob_safari',
  'mob_chrome',
  'mob_other',
  'desk_chromium',
  'desk_other',
])

const CHARACTERS = new Set([
  'collector',
  'owl',
  'rabbit',
  'regular',
  'diver',
  'explorer',
  'surfer',
  'minimalist',
])

const safeTag = (value: unknown) =>
  typeof value === 'string' ? value.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) : ''

export async function onRequestPost(context: { request: Request; env: Env }) {
  try {
    const body = (await context.request.json()) as Record<string, unknown>
    const e = typeof body.e === 'string' ? body.e : ''
    const r = typeof body.r === 'string' ? body.r : ''
    const d = typeof body.d === 'string' ? body.d : ''
    if (!EVENTS.has(e) || !ROUTES.has(r) || !DEVICES.has(d)) {
      return new Response(null, { status: 400 })
    }
    const g = typeof body.g === 'string' && CHARACTERS.has(body.g) ? body.g : ''
    const s = safeTag(body.s)
    context.env.ANALYTICS?.writeDataPoint({
      blobs: [e, r, d, g, s],
      doubles: [1],
      indexes: [e],
    })
    return new Response(null, { status: 204 })
  } catch {
    return new Response(null, { status: 400 })
  }
}
