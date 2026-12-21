import { useEffect, useState } from 'react'
import { type Day } from './samples'
import { formats, renderSample, stocks, type Format, type Stock } from './print'
import { Icon } from './Icons'

export default function Editor({ day }: { day: Day }) {
  const [stock, setStock] = useState<Stock>('Original')
  const [format, setFormat] = useState<Format>('Portrait')
  const [names, setNames] = useState<string[]>([])
  const [personality, setPersonality] = useState(false)
  const [result, setResult] = useState<{ key: string; url: string; alt: string } | null>(null)
  const [zoomed, setZoomed] = useState(false)
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const key = JSON.stringify([day.id, stock, format, personality, names, retry])
  const proof = result?.key === key ? result : null

  useEffect(() => {
    let stale = false
    setFailed(false)
    renderSample({ day, names, stock, format, personality }).then(
      (image) => {
        if (!stale) setResult({ key, ...image })
      },
      () => {
        if (!stale) setFailed(true)
      },
    )
    return () => {
      stale = true
    }
  }, [day, names, stock, format, personality, key])

  return (
    <div className={zoomed ? 'editor enlarged' : 'editor'}>
      <div className="editor-options">
        <h2 id="modal-title">
          What would
          <br />
          you share?
        </h2>
        <p>Try it on a fictional day. Nothing gets posted.</p>
        <div className="choice" role="group" aria-label="Print content">
          <button aria-pressed={!personality} onClick={() => setPersonality(false)}>
            Receipt
          </button>
          <button
            aria-pressed={personality}
            onClick={() => {
              setPersonality(true)
              setNames([])
            }}
          >
            Personality only
          </button>
        </div>
        {!personality && (
          <fieldset>
            <legend>Show website names</legend>
            {day.sites.slice(0, 3).map(([name]) => (
              <label className="check" key={name}>
                <input
                  type="checkbox"
                  checked={names.includes(name)}
                  onChange={(e) =>
                    setNames(e.target.checked ? [...names, name] : names.filter((n) => n !== name))
                  }
                />
                {name}
              </label>
            ))}
          </fieldset>
        )}
        <div className="flex gap-3">
          <label>
            Style
            <select
              className="select-field"
              value={stock}
              onChange={(e) => setStock(e.target.value as Stock)}
            >
              {Object.keys(stocks).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Format
            <select
              className="select-field"
              value={format}
              onChange={(e) => setFormat(e.target.value as Format)}
            >
              {Object.keys(formats).map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="proof">
        {failed ? (
          <div role="alert">
            Couldn’t create the print.{' '}
            <button className="text-link" onClick={() => setRetry((n) => n + 1)}>
              Retry
            </button>
          </div>
        ) : (
          <button
            className="proof-frame"
            disabled={!proof}
            aria-label={zoomed ? 'Back to print options' : 'Enlarge preview'}
            aria-describedby="print-text"
            aria-expanded={zoomed}
            onClick={() => setZoomed(!zoomed)}
            style={{ aspectRatio: 1080 / formats[format] }}
          >
            {proof && <img alt="" src={proof.url} />}
            <span>
              {zoomed ? (
                <>
                  <Icon name="back" size={16} /> Edit
                </>
              ) : (
                <Icon name="zoom" size={17} />
              )}
            </span>
          </button>
        )}
        <span className="sr-only" id="print-text">
          {proof?.alt}
        </span>
        <p role="status">
          {!proof
            ? failed
              ? 'Preview unavailable'
              : 'Preparing sample…'
            : personality
              ? 'No date, numbers or sites'
              : !names.length
                ? 'Numbers only · No site names'
                : names.length + (names.length === 1 ? ' site visible' : ' sites visible')}
        </p>
        {proof && (
          <a
            className="button primary"
            href={proof.url}
            download="InternetReceipt-fictional-sample.png"
          >
            <Icon name="download" />
            Save sample PNG
          </a>
        )}
      </div>
    </div>
  )
}
