import { useEffect, useState } from 'react'
import { useDevice } from './device'
import { Icon } from './Icons'
import { storeUrl, useCampaignLink } from './links'
import { track } from './metrics'
import { duration } from './samples'

const rhythm = [154, 180, 142, 246, 176, 96, 128]
const regulars = [
  ['youtube.com', 312],
  ['github.com', 224],
  ['wikipedia.org', 127],
] as const
const weeklyTotal = duration(rhythm.reduce((sum, n) => sum + n))
const titles = ['Your week online.', 'Your regulars.', 'The Tab Collector', 'Keep the week.']

// The seven bars stay mounted. Three become the ranked sites, then all seven
// join into a single rule behind the character and fold into the last print.
function barPosition(scene: number, i: number) {
  const height = (22 * rhythm[i]) / Math.max(...rhythm)
  if (scene === 0) return [i * 14.8, 73 - height, 11.2, height]
  if (scene === 1)
    return [0, 36 + 18 * (i % 3), i < 3 ? (100 * regulars[i][1]) / regulars[0][1] : 0, 2.45]
  if (scene === 2) return [(i * 100) / 7, 46, 14.5, 0.5]
  return [24, 32 + i * 7, 52, 0.5]
}

function WeekInk({ page }: { page: number }) {
  return (
    <div className="week-ink" aria-hidden="true">
      {rhythm.map((_, i) => {
        const [left, top, width, height] = barPosition(page, i)
        return (
          <i
            key={i}
            style={{
              left: left + '%',
              top: top + '%',
              width: width + '%',
              height: height + '%',
              transitionDelay: i * 21 + 'ms',
              animationDelay: i * 55 + 'ms',
            }}
          />
        )
      })}
    </div>
  )
}

export default function Wrapped() {
  const [page, setPage] = useState(0)
  const device = useDevice()
  const link = useCampaignLink()
  const useDesktopInstall = !device.ready || device.isDesktopChromium
  const bridgeHref = link(useDesktopInstall ? storeUrl('website', 'wrapped_bridge') : '/get?src=wrapped_bridge')
  function turn(direction: number) {
    setPage((previous) => Math.max(0, previous + direction) % titles.length)
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowRight') turn(1)
      if (e.key === 'ArrowLeft') turn(-1)
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [])
  return (
    <div className={'wrapped scene-' + page}>
      <div className="week-meta">Weekly Wrapped · Fictional sample</div>
      <div className="progress" aria-hidden="true">
        {titles.map((t, i) => (
          <i className={i <= page ? 'filled' : ''} key={t} />
        ))}
      </div>
      <div className="story" aria-live="polite" aria-atomic="true">
        <WeekInk page={page} />
        <div key={page} className="week-content">
          <h2 id="modal-title">{titles[page]}</h2>
          {page === 0 && (
            <>
              <small>Estimated browsing time · Dec 7–13, 2026</small>
              <strong className="weekly-total">{weeklyTotal}</strong>
              <div className="rhythm">
                {rhythm.map((mins, i) => (
                  <small key={i}>
                    {'MTWTFSS'[i]}
                    <span className="sr-only"> {duration(mins)}</span>
                  </small>
                ))}
              </div>
              <p>Thursday took the lead at {duration(rhythm[3])}.</p>
            </>
          )}
          {page === 1 && (
            <>
              <ol>
                {regulars.map(([site, mins], i) => (
                  <li
                    className="flex justify-between"
                    key={site}
                    style={{ top: 36 + 18 * i + '%' }}
                  >
                    <b>{site}</b> {duration(mins)}
                  </li>
                ))}
              </ol>
              <p>Wikipedia climbed from ninth to third.</p>
            </>
          )}
          {page === 2 && (
            <>
              <img src="/assets/collector-original.png" alt="A magpie gripping a fan of tabs" />
              <p>Just one more for the collection.</p>
              <small>242 tabs opened across 7 active days.</small>
            </>
          )}
          {page === 3 && (
            <>
              <div className="mini">
                <b>InternetReceipt</b>
                <p>Dec 7–13, 2026</p>
                <strong>{weeklyTotal}</strong>
                <p>Est. browsing time</p>
                <p>242 tabs opened</p>
                <p>32 sites · 7 days</p>
                <small>Fictional sample</small>
              </div>
              <a
                className="text-link wrapped-bridge"
                href={bridgeHref}
                onClick={() => {
                  if (useDesktopInstall) track('cws_click', { source: 'wrapped_bridge' })
                }}
              >
                {useDesktopInstall ? 'See your real week on Chrome' : 'Save for desktop to see your real week'}{' '}
                <Icon name="diagonal" size={14} />
              </a>
            </>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between">
        <button
          className="round"
          aria-label="Previous scene"
          disabled={!page}
          onClick={() => turn(-1)}
        >
          <Icon name="back" />
        </button>
        <span className="font-mono">0{page + 1} / 04</span>
        <button
          className="round"
          aria-label={page === 3 ? 'Replay' : 'Next scene'}
          onClick={() => turn(1)}
        >
          <Icon name={page === 3 ? 'replay' : 'next'} />
        </button>
      </div>
    </div>
  )
}
