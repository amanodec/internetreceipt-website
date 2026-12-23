// Only called from interaction handlers. Audio is optional on restricted devices.
import { detectDevice } from './device'

let audio: AudioContext | undefined
let mobile: boolean | undefined
let mobileUnlockBound = false
let mobileSilentPlayed = false

export function isMobileAudio() {
  if (typeof window === 'undefined') return false
  mobile ??= detectDevice().isMobile
  return mobile
}

function nudgeSilent(ctx: AudioContext) {
  if (mobileSilentPlayed) return
  try {
    const buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.start(0)
    mobileSilentPlayed = true
  } catch {
    // Ignore if the browser still blocks playback before unlock completes.
  }
}

export function prepareAudio() {
  if (typeof window === 'undefined' || !window.AudioContext) return
  try {
    audio ??= new AudioContext({ latencyHint: 'interactive' })
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
    if (isMobileAudio() && audio.state === 'running') nudgeSilent(audio)
    return audio
  } catch {
    // Keep the demo usable when the browser cannot open an audio device.
  }
}

// On mobile browsers, warm up Web Audio on the first completed user gesture
// so dragging the receipt later plays immediately without waiting for resume().
export function initMobileAudio() {
  if (!isMobileAudio() || mobileUnlockBound) return
  mobileUnlockBound = true

  const events = ['pointerup', 'touchend', 'click'] as const
  const cleanup = () => {
    for (const type of events) window.removeEventListener(type, unlock, true)
  }

  function unlock() {
    const ctx = prepareAudio()
    if (!ctx) {
      cleanup()
      return
    }
    if (ctx.state === 'running') {
      nudgeSilent(ctx)
      cleanup()
      return
    }
    void ctx
      .resume()
      .then(() => {
        if (ctx.state === 'running') {
          nudgeSilent(ctx)
          cleanup()
        }
      })
      .catch(() => {})
  }

  for (const type of events) {
    window.addEventListener(type, unlock, { capture: true, passive: true })
  }
}

function start(ctx: AudioContext, buffer: AudioBuffer) {
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.connect(ctx.destination)
  source.start()
}

function playWhenReady(ctx: AudioContext, buffer: AudioBuffer) {
  if (!isMobileAudio() || ctx.state === 'running') {
    start(ctx, buffer)
    return
  }
  void ctx
    .resume()
    .then(() => {
      if (ctx.state === 'running') start(ctx, buffer)
    })
    .catch(() => {})
}

function buildRipBuffer(ctx: AudioContext, count: number, dragging: boolean) {
  const spacing = dragging ? Math.min(0.007, 0.024 / count) : 0.005
  const duration = (count - 1) * spacing + 0.032
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  let body = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate
    const age = t - Math.min(count - 1, Math.floor(t / spacing)) * spacing
    const noise = Math.random() * 2 - 1
    body += 0.36 * (noise - body)
    // A sharp fibre snap followed by a softer paper rustle.
    const snap = noise * Math.exp(-age * 800)
    const rustle = body * Math.exp(-age * 155)
    samples[i] = (0.085 * snap + 0.2 * rustle) * Math.min(1, t * 2000)
  }
  return buffer
}

// A pull breaks about 25 perforations. Group the ones crossed in a single
// pointer event into one short burst so fast drags never build a playback queue.
export function ripDrag(teeth: number): boolean {
  const ctx = audio
  if (!ctx || ctx.state !== 'running') return false
  start(ctx, buildRipBuffer(ctx, teeth, true))
  return true
}

export function rip(teeth?: number) {
  const onMobile = isMobileAudio()
  const dragging = !onMobile && teeth !== undefined
  const ctx = dragging ? audio : prepareAudio()
  if (!ctx || (dragging && ctx.state !== 'running')) return
  const count = teeth ?? 25
  playWhenReady(ctx, buildRipBuffer(ctx, count, dragging))
}

// Short mechanical tick when printing a line onto the live quiz receipt tape.
export function tick() {
  const ctx = prepareAudio()
  if (!ctx) return
  const duration = 0.022
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate
    const click = (Math.random() * 2 - 1) * Math.exp(-t * 480)
    const body = Math.sin(t * 2 * Math.PI * 190) * Math.exp(-t * 260)
    samples[i] = (0.04 * click + 0.055 * body) * Math.min(1, t * 2500)
  }
  playWhenReady(ctx, buffer)
}
