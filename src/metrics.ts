import type { CharacterId } from './characters'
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
  g?: CharacterId
  s?: string
}

declare global {
  interface Window {
    __irEvents?: Payload[]
  }
}

const cleanTag = (value?: string) =>
  value ? value.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) || undefined : undefined

/**
 * Privacy-conscious aggregate event emission:
 * zero cookies, zero IP storage, zero user/session IDs, strict enum fields.
 * Live network beacons send only when VITE_ENABLE_METRICS=1 is configured.
 */
export function track(event: MetricEvent, extra?: { guess?: CharacterId; source?: string }) {
  if (typeof window === 'undefined') return
  const payload: Payload = {
    e: event,
    r: location.pathname.replace(/\/$/, '') || '/',
    d: detectDevice().coarseClass,
    ...(extra?.guess ? { g: extra.guess } : {}),
    ...(cleanTag(extra?.source) ? { s: cleanTag(extra?.source) } : {}),
  }
  const host = location.hostname
  if (host === 'localhost' || host === '127.0.0.1') {
    ;(window.__irEvents ??= []).push(payload)
  }
  if (import.meta.env.VITE_ENABLE_METRICS !== '1') return
  try {
    const body = JSON.stringify(payload)
    if (navigator.sendBeacon?.('/api/e', new Blob([body], { type: 'application/json' }))) return
    void fetch('/api/e', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
      credentials: 'omit',
    }).catch(() => {})
  } catch {
    // Measurement never blocks interaction.
  }
}
