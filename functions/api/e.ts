import { campaignKeys, isAction, readCampaign } from '../../src/campaign'

// Bind a Workers Analytics Engine dataset named ANALYTICS when enabling VITE_ENABLE_METRICS=1.

type Env = {
  VITE_ENABLE_METRICS?: string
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

const ROUTES = new Set(['/', '/get', '/personality'])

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

const fields = new Set(['e', 'r', 'd', 's', 'campaign'])

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  if (env.VITE_ENABLE_METRICS !== '1') return new Response(null, { status: 404 })
  if (!env.ANALYTICS) return new Response(null, { status: 503 })
  const invalid = () => new Response(null, { status: 400 })
  if (request.headers.get('Origin') !== new URL(request.url).origin) return invalid()
  if (request.headers.get('Content-Type') !== 'application/json') return invalid()
  try {
    const body = (await request.json()) as Record<string, unknown>
    if (Object.keys(body).some(key => !fields.has(key))) return invalid()
    const { e, r, d, s, campaign } = body
    if (typeof e !== 'string' || !EVENTS.has(e) ||
        typeof r !== 'string' || !ROUTES.has(r) ||
        typeof d !== 'string' || !DEVICES.has(d) ||
        (s !== undefined && !isAction(s))) return invalid()

    const params = new URLSearchParams()
    if (campaign !== undefined) {
      if (!campaign || typeof campaign !== 'object' || Object.keys(campaign).length !== campaignKeys.length) return invalid()
      for (const key of campaignKeys) {
        const value = (campaign as Record<string, unknown>)[key]
        if (typeof value !== 'string') return invalid()
        params.set(key, value)
      }
      if (!readCampaign(params)) return invalid()
    }

    // Keep the former result column blank so existing action reports still use blob5.
    env.ANALYTICS.writeDataPoint({
      blobs: [e, r, d, '', s ?? '', ...campaignKeys.map(key => params.get(key) ?? '')],
      doubles: [1],
      indexes: [e],
    })
    return new Response(null, { status: 204 })
  } catch {
    return invalid()
  }
}
