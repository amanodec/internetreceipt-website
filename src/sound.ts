// Only called from interaction handlers. Audio is optional on restricted devices.
let audio: AudioContext | undefined

export function prepareAudio() {
  if (!window.AudioContext) return
  try {
    audio ??= new AudioContext({ latencyHint: 'interactive' })
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
    return audio
  } catch {
    // Keep the demo usable when the browser cannot open an audio device.
  }
}

function start(ctx: AudioContext, buffer: AudioBuffer) {
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.connect(ctx.destination)
  source.start()
}

// A pull breaks about 25 perforations. Group the ones crossed in a single
// pointer event into one short burst so fast drags never build a playback queue.
export function rip(teeth?: number) {
  const dragging = teeth !== undefined
  const ctx = dragging ? audio : prepareAudio()
  if (!ctx || (dragging && ctx.state !== 'running')) return
  const count = teeth ?? 25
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
  start(ctx, buffer)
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
  start(ctx, buffer)
}
