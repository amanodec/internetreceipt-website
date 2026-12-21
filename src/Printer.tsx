import { characters } from './characters'
import { duration, total, type Day } from './samples'

function Browser() {
  return (
    <div className="machine" aria-hidden="true">
      <div className="tabs">
        <span className="lights">
          <i />
          <i />
          <i />
        </span>
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} style={{ animationDelay: i * 60 + 'ms' }} />
        ))}
        <b>+</b>
      </div>
      <div className="roller">
        <i />
        <div />
        <span />
      </div>
      <svg className="rays" viewBox="0 0 66 58" fill="currentColor">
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

export function Printer({ day }: { day: Day }) {
  const person = characters[day.id]
  const sites = day.sites.slice(0, 6)
  if (day.sites.length > 6) {
    sites[5] = ['Other sites', total(day) - sites.slice(0, 5).reduce((n, [, time]) => n + time, 0)]
  }
  return (
    <div className="printer" key={day.id}>
      <div className="assembly">
        <Browser />
        <div className="feed">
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
        </div>
      </div>
      <img
        className={'guest ' + day.id}
        src={'/assets/' + day.id + '-original.png'}
        alt={person.alt}
        fetchPriority="high"
      />
    </div>
  )
}
