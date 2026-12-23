import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { isMobileAudio, prepareAudio, rip, ripDrag } from './sound'

type Pull = {
  id: number
  x: number
  y: number
  travel: number
  moved: boolean
  progress: number
  torn: number
  heardSound: boolean
}

export function Tearable({ children, onTear }: { children: ReactNode; onTear: () => void }) {
  const feed = useRef<HTMLDivElement>(null)
  const pull = useRef<Pull | null>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function begin(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0 || timer.current !== undefined) return
    e.currentTarget.setPointerCapture(e.pointerId)
    prepareAudio()
    pull.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      travel: Math.min(96, feed.current!.clientWidth * 0.19),
      moved: false,
      progress: 0,
      torn: 0,
      heardSound: false,
    }
    feed.current!.dataset.handled = 'true'
    feed.current!.dataset.state = 'pulling'
  }

  function move(e: PointerEvent<HTMLButtonElement>) {
    const p = pull.current
    if (!p || p.id !== e.pointerId) return
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y
    if (Math.hypot(dx, dy) > 5) p.moved = true
    p.progress = Math.min(1, Math.max(0, dy + Math.abs(dx) * 0.45) / p.travel)
    feed.current!.style.setProperty('--pull', String(p.progress))
    // Let the sheet flex backwards without tearing the same edge twice.
    const teeth = Math.floor(p.progress * 25)
    if (p.moved && teeth > p.torn) {
      if (ripDrag(teeth - p.torn)) p.heardSound = true
      p.torn = teeth
    }
  }

  function reset() {
    pull.current = null
    feed.current!.removeAttribute('data-state')
    feed.current!.style.removeProperty('--pull')
  }

  function tear() {
    if (timer.current !== undefined) return
    feed.current!.dataset.handled = 'true'
    feed.current!.dataset.state = 'torn'
    feed.current!.style.setProperty('--pull', '1')
    const still = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches
    timer.current = window.setTimeout(
      () => {
        timer.current = undefined
        reset()
        if (!document.querySelector('dialog[open]')) onTear()
      },
      still ? 0 : 260,
    )
  }

  // Drag release is handled here. A normal click or keyboard activation uses onClick.
  const suppressClick = useRef(false)
  return (
    <div className="feed" ref={feed}>
      <div className="slip">
        {children}
        <button
          className="tear-handle"
          type="button"
          aria-label="Pull to tear or press to preview sharing"
          onPointerDown={(e) => {
            suppressClick.current = false
            begin(e)
          }}
          onPointerMove={move}
          onLostPointerCapture={(e) => {
            if (pull.current?.id === e.pointerId) reset()
          }}
          onPointerUp={(e) => {
            const p = pull.current
            if (!p || p.id !== e.pointerId) return
            pull.current = null
            suppressClick.current = p.moved
            if (p.progress >= 0.72) {
              if (isMobileAudio() && !p.heardSound) rip()
              tear()
            } else reset()
          }}
          onClick={(e) => {
            if (timer.current !== undefined || (suppressClick.current && e.detail !== 0)) return
            rip()
            tear()
          }}
        >
          <svg viewBox="0 0 20 22" width="16" height="18" aria-hidden="true">
            <path
              d="M4 2q0 14 13 14m-6-6 6 6-6 4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
          Pull to tear
        </button>
      </div>
    </div>
  )
}
