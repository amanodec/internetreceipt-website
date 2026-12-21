import type { CharacterId } from './characters'

export type Day = {
  id: CharacterId
  date: string
  quote: string
  evidence: string
  sites: [string, number][]
  opens: number
  closes: number
  visits: number
  longest: number
}

// Hand-authored fictional days. Durations are in minutes, in descending order.
export const days: Day[] = [
  {
    id: 'collector',
    date: 'Dec 17, 2026',
    quote: 'I’ll read these later.',
    evidence: '47 tabs opened in a single day.',
    sites: [
      ['youtube.com', 84],
      ['github.com', 52],
      ['reddit.com', 38],
      ['wikipedia.org', 23],
      ['figma.com', 21],
      ['spotify.com', 20],
    ],
    opens: 47,
    closes: 23,
    visits: 38,
    longest: 34,
  },
  {
    id: 'owl',
    date: 'Dec 16, 2026',
    quote: 'I’m going to bed early.',
    evidence: 'Two of three hours online fell between 10 pm and 5 am.',
    sites: [
      ['netflix.com', 72],
      ['youtube.com', 43],
      ['reddit.com', 38],
      ['spotify.com', 27],
    ],
    opens: 18,
    closes: 12,
    visits: 24,
    longest: 52,
  },
  {
    id: 'rabbit',
    date: 'Dec 15, 2026',
    quote: 'One quick question.',
    evidence: 'Three quarters of the day’s browsing time went to one site.',
    sites: [
      ['wikipedia.org', 108],
      ['google.com', 16],
      ['archive.org', 12],
      ['youtube.com', 8],
    ],
    opens: 25,
    closes: 18,
    visits: 32,
    longest: 41,
  },
  {
    id: 'regular',
    date: 'Dec 14, 2026',
    quote: 'Just checking in. Again.',
    evidence: '18 of 30 visits were to the same site.',
    sites: [
      ['reddit.com', 53],
      ['github.com', 36],
      ['google.com', 23],
      ['notion.so', 10],
    ],
    opens: 15,
    closes: 12,
    visits: 30,
    longest: 24,
  },
  {
    id: 'diver',
    date: 'Dec 13, 2026',
    quote: 'I’m in the zone.',
    evidence: 'One uninterrupted stretch lasted 56 minutes.',
    sites: [
      ['figma.com', 79],
      ['github.com', 45],
      ['notion.so', 31],
      ['google.com', 17],
    ],
    opens: 12,
    closes: 11,
    visits: 16,
    longest: 56,
  },
  {
    id: 'explorer',
    date: 'Dec 12, 2026',
    quote: 'Where does this link go?',
    evidence: '10 different sites in just 12 visits.',
    sites: [
      ['archive.org', 24],
      ['mozilla.org', 22],
      ['google.com', 14],
      ['youtube.com', 12],
      ['wikipedia.org', 10],
      ['apple.com', 8],
      ['github.com', 7],
      ['figma.com', 6],
      ['reddit.com', 5],
      ['spotify.com', 3],
    ],
    opens: 14,
    closes: 9,
    visits: 12,
    longest: 24,
  },
  {
    id: 'surfer',
    date: 'Dec 11, 2026',
    quote: 'What else is on?',
    evidence: '36 visits across six sites in two hours.',
    sites: [
      ['youtube.com', 28],
      ['spotify.com', 24],
      ['reddit.com', 23],
      ['twitch.tv', 20],
      ['vimeo.com', 14],
      ['google.com', 11],
    ],
    opens: 22,
    closes: 19,
    visits: 36,
    longest: 16,
  },
  {
    id: 'minimalist',
    date: 'Dec 10, 2026',
    quote: 'That’s enough internet for today.',
    evidence: 'Just three sites and six visits in 90 minutes.',
    sites: [
      ['notion.so', 42],
      ['figma.com', 32],
      ['google.com', 16],
    ],
    opens: 5,
    closes: 5,
    visits: 6,
    longest: 28,
  },
]

export const total = (day: Day) => day.sites.reduce((sum, [, time]) => sum + time, 0)
export function duration(minutes: number) {
  if (minutes < 60) return minutes + 'm'
  return Math.floor(minutes / 60) + 'h ' + String(minutes % 60).padStart(2, '0') + 'm'
}
