import { useState } from 'react'
import { Icon } from './Icons'
import { duration } from './samples'

const rhythm = [154, 180, 142, 246, 176, 96, 128]
const regulars = [
  ['youtube.com', 312],
  ['github.com', 224],
  ['wikipedia.org', 127],
] as const
const weeklyTotal = duration(rhythm.reduce((sum, n) => sum + n))
const titles = ['Your week online.', 'Your regulars.', 'The Tab Collector', 'Keep the week.']

export default function Wrapped() {
  const [page, setPage] = useState(0)
  return (
    <div
      className={'wrapped scene-' + page}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') setPage(Math.min(3, page + 1))
        if (e.key === 'ArrowLeft') setPage(Math.max(0, page - 1))
      }}
    >
      <div className="week-meta">Weekly Wrapped · Fictional sample</div>
      <div className="progress" aria-hidden="true">
        {titles.map((t, i) => (
          <i className={i <= page ? 'filled' : ''} key={t} />
        ))}
      </div>
      <div className="story" aria-live="polite" aria-atomic="true">
        <div key={page}>
          <h2 id="modal-title">{titles[page]}</h2>
          {page === 0 && (
            <>
              <small>Estimated browsing time · Dec 7–13, 2026</small>
              <strong className="weekly-total">{weeklyTotal}</strong>
              <div className="rhythm">
                {rhythm.map((mins, i) => (
                  <div key={i}>
                    <span
                      style={{ height: (100 * mins) / 246 + '%', animationDelay: i * 60 + 'ms' }}
                    />
                    <small>
                      {'MTWTFSS'[i]}
                      <span className="sr-only"> {duration(mins)}</span>
                    </small>
                  </div>
                ))}
              </div>
              <p>Thursday took the lead at {duration(rhythm[3])}.</p>
            </>
          )}
          {page === 1 && (
            <>
              <ol>
                {regulars.map(([site, mins]) => (
                  <li key={site}>
                    <div className="flex justify-between">
                      <b>{site}</b> {duration(mins)}
                    </div>
                    <i style={{ width: (mins / 312) * 100 + '%' }} />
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
            <div className="mini">
              <b>InternetReceipt</b>
              <p>Dec 7–13, 2026</p>
              <strong>{weeklyTotal}</strong>
              <p>Est. browsing time</p>
              <p>242 tabs opened</p>
              <p>32 sites · 7 days</p>
              <small>Fictional sample</small>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between">
        <button
          className="round"
          aria-label="Previous scene"
          disabled={!page}
          onClick={() => setPage(page - 1)}
        >
          <Icon name="back" />
        </button>
        <span className="font-mono">0{page + 1} / 04</span>
        <button
          className="round"
          aria-label={page === 3 ? 'Replay' : 'Next scene'}
          onClick={() => setPage((page + 1) % 4)}
        >
          <Icon name={page === 3 ? 'replay' : 'next'} />
        </button>
      </div>
    </div>
  )
}
