import { useState } from 'react'
import { Tearable } from './Tearable'
import { play } from './sound'
import { characters } from './characters'
import { duration, total, type Day } from './samples'

const startingTabs = 9
const fullBar = 14

function Browser({ count, add }: { count: number; add: () => void }) {
  return (
    <div className="machine">
      <div className="tabs">
        <span className="lights">
          <i />
          <i />
          <i />
        </span>
        {Array.from({ length: count }, (_, i) => (
          <i key={i} style={{ animationDelay: (i < startingTabs ? i * 60 : 0) + 'ms' }} />
        ))}
        <button
          type="button"
          aria-label={count === fullBar ? 'Reset sample tabs' : 'Add a sample tab'}
          onClick={add}
        >
          +
        </button>
      </div>
      <div className="roller">
        <i />
        <div />
        <span />
      </div>
      <svg aria-hidden="true" className="rays" viewBox="0 0 66 58" fill="currentColor">
        <path d="M6 39C4 35 16 4 20 3c9-1-8 34-14 36ZM19 44c-2-2 20-28 26-28 9 5-25 30-26 28ZM27 54c-2-3 30-15 34-11 7 6-32 13-34 11Z" />
      </svg>
    </div>
  )
}

export function Line({ name, value }: { name: string; value: string }) {
  return (
    <div className="line">
      <span>{name}</span>
      <i />
      <strong>{value}</strong>
    </div>
  )
}

export function Printer({ day, onTear }: { day: Day; onTear: () => void }) {
  const [count, setCount] = useState(startingTabs)
  const surprise = count === fullBar
  function add() {
    play('click')
    setCount(surprise ? startingTabs : count + 1)
  }
  const person = characters[day.id]
  const sites = day.sites.slice(0, 6)
  if (day.sites.length > 6) {
    sites[5] = ['Other sites', total(day) - sites.slice(0, 5).reduce((n, [, time]) => n + time, 0)]
  }
  return (
    <div className="printer">
      <span role="status" className={surprise ? 'tab-surprise' : 'sr-only'}>
        {surprise ? '“Just one more for the collection.”' : count + ' sample tabs'}
      </span>
      <div className="assembly">
        <Browser count={count} add={add} />
        <Tearable onTear={onTear}>
          <article className="paper" aria-label="Fictional sample receipt">
            <div className="text-center">
              <strong className="print-brand">InternetReceipt</strong>
              <p className="print-date">{day.date}</p>
            </div>
            <div className="printed-sites">
              {sites.map(([site, mins]) => (
                <Line key={site} name={site} value={duration(mins)} />
              ))}
            </div>
            <div className="flex items-center justify-between">
              <span>Est. time</span>
              <strong className="print-total">{duration(total(day))}</strong>
            </div>
            <div className="flex justify-between print-count">
              <span>{day.opens} tabs opened</span>
              <span>{day.sites.length} sites</span>
            </div>
            <div className="stamp">{person.title}</div>
            <div className="sample-label">Fictional sample</div>
          </article>
        </Tearable>
      </div>
      <div className="guest">
        <img
          className={surprise ? 'swoop' : undefined}
          src={'/assets/' + (surprise ? 'collector' : day.id) + '-original.png'}
          alt={surprise ? characters.collector.alt : person.alt}
          fetchPriority="high"
        />
      </div>
    </div>
  )
}
