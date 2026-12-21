import { useEffect, useState, type CSSProperties } from 'react'
import { type Day } from './samples'
import { formats, renderSample, stocks, type Format, type Stock } from './print'
import { play } from './sound'
import { Icon } from './Icons'

type Proof = Awaited<ReturnType<typeof renderSample>> & {
  key: string
  stock: Stock
  // Only a matching selection may be used under a stock change.
  content: string
  previousStock?: string
  names: string[]
  removed?: number
}

function PrintLayers({ proof, format }: { proof: Proof; format: Format }) {
  const { url, stock, previousStock, removed } = proof
  const height = formats[format]
  const split = removed === undefined ? 0 : proof.rowStart + removed * proof.rowHeight
  const style = {
    '--split': (100 * split) / height + '%',
    '--step': (100 * proof.rowHeight) / height + '%',
    backgroundColor: stocks[stock][0],
    color: stocks[stock][1],
  } as CSSProperties
  return (
    <span className="print-layers" style={style} aria-hidden="true">
      {previousStock && <img className="underprint" alt="" src={previousStock} />}
      {removed !== undefined && (
        <>
          <img className="print-top" alt="" src={url} />
          <i className="retract" />
        </>
      )}
      <img
        alt=""
        src={url}
        className={previousStock ? 'ink-wipe' : removed !== undefined ? 'close-gap' : ''}
      />
    </span>
  )
}

export default function Editor({ day, torn }: { day: Day; torn: boolean }) {
  const [stock, setStock] = useState<Stock>('Original')
  const [format, setFormat] = useState<Format>('Portrait')
  const [names, setNames] = useState<string[]>([])
  const [personality, setPersonality] = useState(false)
  const [result, setResult] = useState<Proof | null>(null)
  const [stamp, setStamp] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const content = JSON.stringify([day.id, format, personality, names, retry])
  const key = stock + content
  const proof = result?.key === key ? result : null
  const preview = result?.content === content ? result : null

  useEffect(() => {
    let stale = false
    setFailed(false)
    setStamp(0)
    renderSample({ day, names, stock, format, personality }).then(
      (image) => {
        if (stale) return
        setResult((previous) => {
          // Never animate a removed domain. Slide the new, sanitized pixels
          // into place behind a retracting ink mark instead.
          const hidden = previous?.names.findIndex((name) => !names.includes(name)) ?? -1
          return {
            key,
            stock,
            content,
            names,
            ...image,
            previousStock:
              previous?.content === content && previous.stock !== stock ? previous.url : undefined,
            removed: !personality && hidden !== -1 ? hidden : undefined,
          }
        })
      },
      () => {
        if (!stale) setFailed(true)
      },
    )
    return () => {
      stale = true
    }
  }, [day, names, stock, format, personality, content, key])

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
                    setNames(
                      day.sites
                        .map(([site]) => site)
                        .filter((site) =>
                          site === name ? e.target.checked : names.includes(site),
                        ),
                    )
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
            data-torn={torn}
            disabled={!proof}
            aria-label={zoomed ? 'Back to print options' : 'Enlarge preview'}
            aria-describedby="print-text"
            aria-expanded={zoomed}
            onClick={() => setZoomed(!zoomed)}
            style={{ aspectRatio: 1080 / formats[format] }}
          >
            {preview && <PrintLayers key={preview.key} proof={preview} format={format} />}
            {proof && stamp > 0 && (
              <b key={stamp} className="printed" aria-hidden="true">
                Printed
              </b>
            )}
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
        <div className="sr-only" role="status">
          {stamp > 0 && <span key={stamp}>Sample download requested.</span>}
        </div>
        {proof ? (
          <a
            className="button primary"
            href={proof.url}
            download="InternetReceipt-fictional-sample.png"
            onClick={() => {
              play('stamp')
              setStamp((n) => n + 1)
            }}
          >
            <Icon name="download" />
            Save sample PNG
          </a>
        ) : (
          <div className="button invisible" aria-hidden="true" />
        )}
      </div>
    </div>
  )
}
