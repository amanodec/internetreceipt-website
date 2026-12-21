import { characters, type CharacterId } from './characters'

// Traces from the extension's Two Inks artwork, in the original pixel grids.
const accents: Record<CharacterId, [number, number, string]> = {
  collector: [
    386,
    315,
    'M14 159L19 177Q20 184 28 179 M29 174L35 191Q37 198 45 192 M44 184L51 202Q54 210 63 202',
  ],
  minimalist: [370, 353, 'M116 122L120 108Q122 100 133 102L239 105Q249 105 245 116'],
  owl: [350, 316, 'M98 279L88 207Q86 195 100 196H164'],
  rabbit: [333, 309, 'M30 70L274 66'],
  regular: [366, 323, 'M232 179Q251 185 273 179'],
  diver: [379, 353, 'M290 62L316 60Q325 59 319 71L291 72Z'],
  explorer: [349, 353, 'M176 151L207 128L194 163Z'],
  surfer: [349, 353, 'M112 225Q191 183 248 166'],
}

export function Portrait({ id }: { id: CharacterId }) {
  const [w, h, path] = accents[id]
  return (
    <div className="art">
      <img loading="lazy" src={'/assets/' + id + '-original.png'} alt={characters[id].alt} />
      <svg viewBox={'0 0 ' + w + ' ' + h} aria-hidden="true">
        <path
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth={6}
          strokeLinecap="round"
          pathLength={1}
        />
      </svg>
    </div>
  )
}
