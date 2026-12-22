import type { CharacterId } from './characters'

export const PRECEDENCE: CharacterId[] = [
  'collector',
  'owl',
  'rabbit',
  'regular',
  'diver',
  'explorer',
  'surfer',
  'minimalist',
]

export function personalityLabel(id: CharacterId) {
  return `TYPE ${String(PRECEDENCE.indexOf(id) + 1).padStart(2, '0')} / ${String(PRECEDENCE.length).padStart(2, '0')}`
}

export const quizDisclosure = 'Based only on your quiz answers'

// Four real behavioral axes mirroring src/samples.ts: [tabs, focus, variety, night].
export const PROFILES: Record<CharacterId, readonly [number, number, number, number]> = {
  collector: [2.0, -0.5, 0.4, 0.2],
  owl: [0.1, 0.2, -0.1, 2.0],
  rabbit: [0.3, 1.6, 1.6, 0.4],
  regular: [-0.3, -0.3, -2.0, 0.1],
  diver: [-0.5, 2.0, -0.4, -0.3],
  explorer: [0.4, -0.6, 2.0, -0.5],
  surfer: [0.3, -2.0, 0.4, 0.2],
  minimalist: [-2.0, 0.4, -0.6, -0.7],
}

export type QuizOption = {
  label: string
  short: string
  v: readonly [number, number, number, number]
}

export type QuizQuestion = {
  key: string
  tapeLabel: string
  prompt: string
  options: readonly [QuizOption, QuizOption, QuizOption, QuizOption]
}

// Clean zero-sum integer vectors across all 16 options ([0, 0, 0, 0]).
// Exhaustively validated across all 4^4 = 256 combinations: 0 exact ties, 8/8 reachable.
export const QUESTIONS: readonly QuizQuestion[] = [
  {
    key: 'TABS',
    tapeLabel: 'Open now',
    prompt: 'How many tabs are open on your laptop right now?',
    options: [
      { label: '1–3. I close things like an adult.', short: '1–3 tabs', v: [-2, 1, -1, -1] },
      { label: '5–10. Mostly my usual comfort spots.', short: '5–10 tabs', v: [-1, 0, -2, 0] },
      { label: '15–25. One link kept leading to another.', short: '15–25 tabs', v: [1, 0, 2, 0] },
      { label: 'Just favicons. Half are from last night.', short: 'Too many to count', v: [2, -1, 1, 1] },
    ],
  },
  {
    key: 'HOUR',
    tapeLabel: 'Tab style',
    prompt: 'Someone watches your screen for an hour. What do they see?',
    options: [
      { label: 'One tab, locked in, zero switching.', short: 'One tab, full focus', v: [-1, 2, -1, 0] },
      { label: 'Twelve links deep into a 1978 footnote.', short: '12 links deep', v: [0, 2, 2, 1] },
      { label: 'Flicking between video, chat, and music.', short: 'Nonstop switching', v: [1, -2, 0, 0] },
      { label: 'Ten brand-new websites, zero repeats.', short: '10 new sites', v: [0, -2, 2, -1] },
    ],
  },
  {
    key: '11:45PM',
    tapeLabel: 'Late night',
    prompt: 'It’s 11:45 pm. You open Chrome for “one quick thing.”',
    options: [
      { label: 'Lid shut by 11:50 pm. Peacefully asleep.', short: 'Asleep by 11:50 pm', v: [-2, 1, -1, -2] },
      { label: 'I check the exact site I closed 90s ago.', short: 'Same site again', v: [0, -1, -2, 0] },
      { label: 'I save five tabs for tomorrow-me to read.', short: '5 tabs for tomorrow', v: [2, -1, 1, 0] },
      { label: 'Suddenly it’s 2:10 am and the room is blue.', short: 'Still up at 2:10 am', v: [0, 1, 0, 2] },
    ],
  },
  {
    key: 'UPDATE',
    tapeLabel: 'Restart?',
    prompt: 'Chrome wants to restart for an update. Instant reaction?',
    options: [
      { label: 'Panic. Those 30 tabs are my active memory.', short: 'Wait, my 30 tabs!', v: [2, 0, 0, 0] },
      { label: 'Not at 1:30 am. I’m finally awake.', short: 'Not at 1:30 am!', v: [0, 1, 0, 2] },
      { label: 'Sure. I’ll just reopen my usual 3 sites.', short: 'Reopen three sites', v: [-1, 1, -2, -1] },
      { label: 'Clean slate! Fresh room to bounce around.', short: 'A fresh start', v: [-1, -2, 1, -1] },
    ],
  },
]

export const QUOTES: Record<CharacterId, string> = {
  collector: 'I’ll read these later.',
  owl: 'I’m going to bed early.',
  rabbit: 'One quick question.',
  regular: 'Just checking in. Again.',
  diver: 'I’m in the zone.',
  explorer: 'Where does this link go?',
  surfer: 'What else is on?',
  minimalist: 'That’s enough internet for today.',
}

export const VERDICTS: Record<CharacterId, string> = {
  collector:
    'You keep tabs like backup plans. Closing one feels like deleting a future version of yourself.',
  owl: 'You promise an early night and somehow watch the bedroom turn blue. The quiet hours own you.',
  rabbit:
    'One innocent question turns into a 1978 footnote and a map of a town you’ll never visit.',
  regular:
    'Thirty million websites out there, and you still visit the same three like a neighborhood café.',
  diver:
    'When the tab is right, the clock disappears. Zero switching until the thing is actually done.',
  explorer:
    'Every link is a doorway. You rarely land on the same page twice in the same afternoon.',
  surfer:
    'Six tabs, constant motion, always half a second away from seeing what else is on.',
  minimalist:
    'Rare sighting. You open the tab, finish the job, and close the lid without looking back.',
}

// All 36 unique unordered pairs (8 same-character + 28 cross-character).
export const PAIR_MATCHES: Record<string, string> = {
  'collector+collector':
    'Double trouble. Neither of you has seen the edge of your tab bar since 2024.',
  'collector+owl': '64 open tabs at 2:14 am and nobody is sleeping.',
  'collector+rabbit': 'One “quick lookup” and both of you own a new hobby by Friday.',
  'collector+regular': 'One hoards new links; the other reloads the same three like rent is due.',
  'collector+diver': 'Forty tabs waiting patiently outside one uninterrupted focus sprint.',
  'collector+explorer': 'One discovers shiny corners of the web; the other keeps every receipt.',
  'collector+surfer': 'Maximum tab velocity, zero closure. Browser RAM sends its regards.',
  'collector+minimalist': 'One keeps the evidence; the other deletes the crime scene.',

  'owl+owl': 'Two people claiming “one last scroll” while the birds start warming up.',
  'owl+rabbit': 'Peak research happens at 1:40 am on a topic neither of you needed.',
  'owl+regular': 'Late-night silence, same comfort tab, suspiciously high refresh count.',
  'diver+owl': 'After midnight you two could probably rebuild the internet in peace.',
  'explorer+owl': 'Every weird link on Earth has been clicked by you two between 1 and 4 am.',
  'owl+surfer': 'Channel-flipping through the glow long after everyone else plugged in their phone.',
  'minimalist+owl': 'One shuts the lid at 11:50 pm. The other asks why the night just started.',

  'rabbit+rabbit': 'A casual text between you two requires twelve citations and a map.',
  'rabbit+regular': 'One falls down Wikipedia stairs; the other watches from the same familiar porch.',
  'diver+rabbit': 'Unstoppable curiosity meets terrifying concentration. See you in three hours.',
  'explorer+rabbit': 'You click every footnote and follow every tangent to the bitter end.',
  'rabbit+surfer': 'One digs straight down. The other skims across every wave at once.',
  'minimalist+rabbit': 'One closes the tab after one sentence; the other finds the 1978 prequel.',

  'regular+regular': 'Comfortable silence, matching muscle memory, identical bookmarks bar.',
  'diver+regular': 'Zero wasted clicks. You know exactly where you belong and stay there.',
  'explorer+regular': 'One leaves home for ten new domains; the other keeps the porch light on.',
  'regular+surfer': 'Same three comfort tabs, flipped at twice the legal speed.',
  'minimalist+regular': 'Short, tidy, predictable. Honestly intimidating levels of calm.',

  'diver+diver': 'Two hours pass without a single sentence spoken. Both of you actually finished.',
  'diver+explorer': 'One brings tunnel vision. The other brings twenty shiny detours.',
  'diver+surfer': 'One tab for 56 minutes vs. six tabs every 56 seconds.',
  'diver+minimalist': 'Calm, focused, suspiciously healthy relationship with the close button.',

  'explorer+explorer': 'Not a single repeated domain in sight. Your history reads like a passport.',
  'explorer+surfer': 'Zero loyalty to any single tab. Pure kinetic curiosity.',
  'explorer+minimalist': 'One collects stamps from ten websites; the other travels carry-on only.',

  'surfer+surfer': 'Thirty-six visits in two hours and still asking “what else is on?”',
  'minimalist+surfer': 'One tab, quiet breeze vs. six waves hitting the shore at once.',

  'minimalist+minimalist': 'Combine your tab bars and it’s still only five tabs. Show-offs.',
}

export function parseCharacterId(raw: string | null | undefined): CharacterId | null {
  if (!raw) return null
  const clean = raw.toLowerCase()
  return PRECEDENCE.includes(clean as CharacterId) ? (clean as CharacterId) : null
}

export function pairMatch(a: CharacterId, b: CharacterId): string {
  const key = [a, b].sort().join('+')
  return PAIR_MATCHES[key]
}

export function scoreQuiz(picks: number[]): {
  winner: CharacterId
  runnerUp: CharacterId
  vec: [number, number, number, number]
} {
  const vec: [number, number, number, number] = [0, 0, 0, 0]
  picks.forEach((optIdx, qIdx) => {
    const v = QUESTIONS[qIdx].options[optIdx].v
    vec[0] += v[0]
    vec[1] += v[1]
    vec[2] += v[2]
    vec[3] += v[3]
  })
  const scores = Object.fromEntries(
    PRECEDENCE.map((id) => {
      const p = PROFILES[id]
      const normP = Math.hypot(p[0], p[1], p[2], p[3])
      const dot = (vec[0] * p[0] + vec[1] * p[1] + vec[2] * p[2] + vec[3] * p[3]) / normP
      return [id, dot]
    }),
  ) as Record<CharacterId, number>

  const ranked = [...PRECEDENCE].sort((a, b) => {
    const diff = scores[b] - scores[a]
    if (Math.abs(diff) > 1e-9) return diff
    return PRECEDENCE.indexOf(a) - PRECEDENCE.indexOf(b)
  })
  return { winner: ranked[0], runnerUp: ranked[1], vec }
}
