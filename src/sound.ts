// A short, locally synthesized foley track. No audio device is opened until opt-in.
let audio: AudioContext | undefined

export function toggleSound() {
  if (audio) {
    void audio.close()
    audio = undefined
    return false
  }
  if (!window.AudioContext) return false
  audio = new AudioContext()
  play('click')
  return true
}

export function play(effect: 'print' | 'tear' | 'click' | 'stamp') {
  const ctx = audio
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()
  const duration = { print: 1.48, tear: 0.245, click: 0.065, stamp: 0.125 }[effect]
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  const tau = 2 * Math.PI
  let noise = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate
    const raw = Math.random() * 2 - 1
    noise += 0.32 * (raw - noise)
    let value = 0
    if (effect === 'print') {
      // Three short runs of the feed motor, with a soft ratchet at each stop.
      const phase = (t - 0.32) % 0.39
      if (phase > 0 && phase < 0.32) {
        const speed = Math.min(1, phase * 32, (0.32 - phase) * 17)
        const gear = Math.sin(tau * (360 * phase - 135 * phase ** 2))
        value = speed * (0.12 * gear + 0.45 * noise) * (0.7 + 0.3 * Math.cos(phase * tau * 47))
      }
    } else if (effect === 'tear') {
      const tooth = (t * (55 + 115 * t)) % 1
      value = (0.55 * noise + 0.32 * raw) * (1 - tooth) * Math.sin((Math.PI * t) / duration)
    } else {
      const stamp = effect === 'stamp'
      value =
        (0.6 * noise + 0.32 * Math.sin(tau * (stamp ? 105 : 840) * t)) *
        Math.exp(-t * (stamp ? 39 : 105))
    }
    samples[i] = value * 0.32
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.connect(ctx.destination)
  source.start()
}
