import { isAction, readCampaign, type Campaign } from './campaign'
import { detectDevice, type CoarseDeviceClass } from './device'

export type MetricEvent =
  | 'page_view'
  | 'quiz_q1'
  | 'quiz_complete'
  | 'quiz_retake'
  | 'card_open'
  | 'card_save'
  | 'friend_share'
  | 'handoff_share'
  | 'handoff_copy'
  | 'handoff_calendar'
  | 'cws_click'

type Payload = {
  e: MetricEvent
  r: string
  d: CoarseDeviceClass
  campaign?: Campaign
  s?: string
}

declare global {
  interface Window {
    __irEvents?: Payload[]
  }
}

// No answers, predictions, free text, persistent IDs or raw URLs in event bodies.
export function track(event: MetricEvent, extra?: { source?: string }) {
  if (typeof window === 'undefined') return
  const route = location.pathname.replace(/\/$/, '') || '/'
  if (!['/', '/get', '/personality'].includes(route)) return
  const payload: Payload = {
    e: event,
    r: route,
    d: detectDevice().coarseClass,
    s: isAction(extra?.source) ? extra.source : undefined,
    campaign: readCampaign(new URLSearchParams(location.search)),
  }
  const host = location.hostname
  if (host === 'localhost' || host === '127.0.0.1') {
    ;(window.__irEvents ??= []).push(payload)
  }
  if (import.meta.env.VITE_ENABLE_METRICS !== '1') return
  void fetch('/api/e', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    mode: 'same-origin',
  }).catch(() => {})
}
