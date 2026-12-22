import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { characters, type CharacterId } from './characters'
import { useDevice } from './device'
import { Icon } from './Icons'
import { storeUrl, useCampaignLink } from './links'
import { ManualCopy } from './ManualCopy'
import { track } from './metrics'
import { formats, renderQuizCard, type Format, type Stock } from './print'
import { Line } from './Printer'
import {
  QUESTIONS,
  QUOTES,
  VERDICTS,
  pairMatch,
  personalityLabel,
  quizDisclosure,
  parseCharacterId,
  scoreQuiz,
} from './quiz'
import { copyText, shareNative, sharePngFile } from './share'
import { rip, tick } from './sound'

const stockList: Stock[] = ['Original', 'Midnight', 'Terminal']
const formatList: Format[] = ['Story', 'Portrait', 'Square']

function CardModal({
  id,
  picks,
  stock,
  setStock,
  friendId,
  hostOrigin,
  hostLabel,
  isIAB,
  isIOS,
  isMobile,
  close,
}: {
  id: CharacterId
  picks: number[]
  stock: Stock
  setStock: (next: Stock) => void
  friendId: CharacterId | null
  hostOrigin: string
  hostLabel: string
  isIAB: boolean
  isIOS: boolean
  isMobile: boolean
  close: () => void
}) {
  const link = useCampaignLink()
  const ref = useRef<HTMLDialogElement>(null)
  const [format, setFormat] = useState<Format>('Story')
  const [proof, setProof] = useState<{ url: string; alt: string } | null>(null)
  const [failed, setFailed] = useState(false)
  const [status, setStatus] = useState('')
  const [manualCaption, setManualCaption] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showHoldHint, setShowHoldHint] = useState(false)

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  useEffect(() => {
    let stale = false
    setProof(null)
    setFailed(false)
    setShowHoldHint(false)
    renderQuizCard({ id, picks, stock, format, friendId, hostLabel }).then(
      (res) => {
        if (!stale) setProof(res)
      },
      () => {
        if (!stale) setFailed(true)
      },
    )
    return () => {
      stale = true
    }
  }, [id, picks, stock, format, friendId, hostLabel])

  const referralUrl = link(`${hostOrigin}/personality?from=${id}`)
  const caption = `I got ${characters[id].title} on the InternetReceipt quiz. Who are you online? ${referralUrl}`

  async function handleShareCard() {
    if (!proof) return
    setStatus('')
    const result = await sharePngFile({
      dataUrl: proof.url,
      filename: `InternetReceipt-${id}.png`,
      title: `I got ${characters[id].title}`,
      text: caption,
      isIAB,
    })
    if (result === 'shared') {
      rip(14)
      track('card_save', { source: `share_${format.toLowerCase()}` })
    } else if (result === 'fallback') {
      setShowHoldHint(true)
      track('card_save', { source: `hold_${format.toLowerCase()}` })
    }
  }

  async function handleCopyCaption() {
    setStatus('')
    const ok = await copyText(caption)
    setManualCaption(!ok)
    setCopied(ok)
    if (!ok) return
    setStatus('Caption and friend link copied.')
    track('friend_share', { source: 'card_caption_copy' })
    window.setTimeout(() => setCopied(false), 2200)
  }

  const showShare = isMobile && !isIAB && !showHoldHint
  const showDownload = !isMobile || !isIOS

  return (
    <dialog
      ref={ref}
      className="card-dialog"
      onClose={close}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close()
      }}
      aria-labelledby="card-dialog-title"
    >
      <div className="modal-inner card-sheet" tabIndex={-1} autoFocus>
        <button
          type="button"
          className="round close"
          aria-label="Close"
          onClick={() => ref.current?.close()}
        >
          <Icon name="close" />
        </button>

        <div className="card-sheet-head">
          <h2 id="card-dialog-title">Your result card</h2>
          <p className="micro-note" role="status">
            {isIAB || showHoldHint
              ? 'Press and hold to save the card, or take a screenshot.'
              : 'Choose a format and paper for your receipt.'}
          </p>
        </div>

        <div className="card-stage">
          {failed ? (
            <p role="alert">Couldn’t render the card. Try switching paper stock or reopening.</p>
          ) : proof ? (
            <img
              className="card-png"
              src={proof.url}
              alt={proof.alt}
              style={{ aspectRatio: 1080 / formats[format] }}
            />
          ) : (
            <p role="status" className="micro-note">
              Printing card…
            </p>
          )}
        </div>

        <div className="card-switches">
          <div className="pill-group" role="group" aria-label="Card format">
            {formatList.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={format === f}
                onClick={() => setFormat(f)}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="pill-group" role="group" aria-label="Paper stock">
            {stockList.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={stock === s}
                onClick={() => setStock(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="card-actions">
          {showShare ? (
            <button
              type="button"
              className="button primary get-full"
              disabled={!proof}
              onClick={() => void handleShareCard()}
            >
              <Icon name="share" size={19} />
              Share {format} card
            </button>
          ) : showDownload ? (
            <a
              className="button primary get-full"
              aria-disabled={!proof}
              href={proof?.url}
              download={`InternetReceipt-${id}-${format.toLowerCase()}.png`}
              onClick={() => {
                if (!proof) return
                rip(14)
                setStatus('Check your downloads for the card.')
                track('card_save', { source: `dl_${format.toLowerCase()}` })
              }}
            >
              <Icon name="download" size={19} />
              Save {format} PNG
            </a>
          ) : (
            <button
              type="button"
              className="button primary get-full"
              disabled={!proof}
              onClick={() => void handleCopyCaption()}
            >
              <Icon name={copied ? 'check' : 'copy'} size={19} />
              {copied ? 'Caption & link copied ✓' : 'Copy caption & link'}
            </button>
          )}

          {(showShare || showDownload) && (
            <button
              type="button"
              className="button secondary-ghost get-full"
              onClick={() => void handleCopyCaption()}
            >
              <Icon name={copied ? 'check' : 'copy'} size={17} />
              {copied ? 'Copied ✓' : 'Copy caption & friend link'}
            </button>
          )}
        </div>

        {manualCaption && <ManualCopy text={caption} caption />}
        <span className="sr-only" role="status">
          {status}
        </span>
      </div>
    </dialog>
  )
}

export default function Personality({ onPrediction }: { onPrediction: (id: CharacterId | null) => void }) {
  const device = useDevice()
  const link = useCampaignLink()
  const [friendId, setFriendId] = useState<CharacterId | null>(null)
  const [picks, setPicks] = useState<number[]>([])
  const [step, setStep] = useState(0)
  const [phase, setPhase] = useState<'quiz' | 'printing' | 'result'>('quiz')
  const [stock, setStock] = useState<Stock>('Original')
  const [cardOpen, setCardOpen] = useState(false)
  const [friendCopied, setFriendCopied] = useState(false)
  const [manualLink, setManualLink] = useState<'friend' | 'bet' | null>(null)
  const [betNote, setBetNote] = useState<string | null>(null)
  const [hostOrigin, setHostOrigin] = useState('https://internetreceipt.pages.dev')
  const [hostLabel, setHostLabel] = useState('internetreceipt.pages.dev')
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)
  const lockedRef = useRef(false)
  const advanceTimer = useRef<number | undefined>(undefined)
  const unlockTimer = useRef<number | undefined>(undefined)
  const revealTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const from = parseCharacterId(params.get('from'))
    setFriendId(from)
    setHostOrigin(location.origin)
    setHostLabel(location.host || 'internetreceipt.pages.dev')
    track('page_view', { source: from ? 'friend_ref' : 'direct' })
    return () => {
      window.clearTimeout(advanceTimer.current)
      window.clearTimeout(unlockTimer.current)
      window.clearTimeout(revealTimer.current)
    }
  }, [])

  // Keyboard shortcuts 1–4 / A–D during quiz.
  useEffect(() => {
    if (phase !== 'quiz') return
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const key = e.key.toLowerCase()
      const idx = ['1', '2', '3', '4'].indexOf(key)
      const alpha = ['a', 'b', 'c', 'd'].indexOf(key)
      const choice = idx !== -1 ? idx : alpha
      if (choice !== -1) {
        e.preventDefault()
        choose(choice)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  function clearTimers() {
    window.clearTimeout(advanceTimer.current)
    window.clearTimeout(unlockTimer.current)
    window.clearTimeout(revealTimer.current)
  }

  function choose(optIdx: number) {
    if (phase !== 'quiz' || lockedRef.current) return
    lockedRef.current = true
    setSelectedIdx(optIdx)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()

    const nextPicks = [...picks.slice(0, step), optIdx]
    const still = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches
    if (step === 0) track('quiz_q1')

    if (nextPicks.length < QUESTIONS.length) {
      tick()
      advanceTimer.current = window.setTimeout(
        () => {
          setPicks(nextPicks)
          setStep(nextPicks.length)
          setSelectedIdx(null)
          unlockTimer.current = window.setTimeout(
            () => {
              lockedRef.current = false
            },
            still ? 220 : 300,
          )
        },
        still ? 0 : 130,
      )
      return
    }

    // Complete! Run a quick tactile print reveal (instant under reduced motion).
    track('quiz_complete', { source: friendId ? 'friend_ref' : 'fresh' })
    rip(still ? 8 : 22)
    advanceTimer.current = window.setTimeout(
      () => {
        setPicks(nextPicks)
        setSelectedIdx(null)
        lockedRef.current = false
        onPrediction(scoreQuiz(nextPicks).winner)
        if (still) {
          setPhase('result')
          return
        }
        setPhase('printing')
        revealTimer.current = window.setTimeout(() => {
          setPhase('result')
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }, 680)
      },
      still ? 0 : 130,
    )
  }

  function back() {
    if (step === 0 || phase !== 'quiz') return
    clearTimers()
    lockedRef.current = false
    setSelectedIdx(null)
    const prev = step - 1
    setStep(prev)
    setPicks(picks.slice(0, prev))
  }

  function retake() {
    clearTimers()
    lockedRef.current = false
    setSelectedIdx(null)
    setManualLink(null)
    setPicks([])
    setStep(0)
    onPrediction(null)
    setPhase('quiz')
    setBetNote(null)
    setFriendCopied(false)
    setCardOpen(false)
    track('quiz_retake')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Active quiz view (persistent masthead & reserved Back slot for zero layout jump).
  if (phase === 'quiz') {
    const q = QUESTIONS[step]
    const friend = friendId ? characters[friendId] : null
    return (
      <main id="main" className="quiz-page wrap">
        <div className="quiz-shell">
          {friend && (
            <div className="friend-chip">
              <img src={`/assets/${friendId}-original.png`} alt="" width="28" height="28" />
              <span>
                Your friend got <strong>{friend.title}</strong> · What are you?
              </span>
            </div>
          )}

          <header className="quiz-masthead">
            <h1>Who are you online?</h1>
            <p>4 questions · 15 seconds · No email</p>
          </header>

          <div className="quiz-top">
            <span className="quiz-step">0{step + 1} / 04</span>
            <button
              type="button"
              className="inline-back"
              onClick={back}
              disabled={step === 0}
              tabIndex={step === 0 ? -1 : 0}
              aria-hidden={step === 0}
            >
              <Icon name="back" size={16} /> Back
            </button>
          </div>

          <div className="quiz-progress" aria-hidden="true">
            {QUESTIONS.map((item, i) => (
              <i key={item.key} className={i <= step ? 'filled' : ''} />
            ))}
          </div>

          <section key={step} className="quiz-stage" aria-live="polite">
            <div className="quiz-kicker">
              <span>Q{step + 1} · {q.key}</span>
              <span className="quiz-hint">Tap to print line</span>
            </div>
            <div className="quiz-prompt-wrap">
              <h2>{q.prompt}</h2>
            </div>
            <div className="answer-list">
              {q.options.map((opt, idx) => (
                <button
                  key={opt.label}
                  type="button"
                  className="answer-row"
                  data-selected={selectedIdx === idx ? 'true' : undefined}
                  aria-pressed={selectedIdx === idx}
                  onClick={() => choose(idx)}
                >
                  <span>{opt.label}</span>
                  <kbd aria-hidden="true">{'ABCD'[idx]}</kbd>
                </button>
              ))}
            </div>
          </section>

          <aside className="live-tape" aria-label="Answers printed so far">
            <div className="tape-head">
              <span>LIVE RECEIPT TAPE</span>
              <span>{picks.length} / 4</span>
            </div>
            {picks.length === 0 ? (
              <p className="tape-empty">Waiting for your first confession…</p>
            ) : (
              picks.map((pIdx, qi) => (
                <div key={QUESTIONS[qi].key} className="tape-row">
                  <Line
                    name={QUESTIONS[qi].tapeLabel}
                    value={QUESTIONS[qi].options[pIdx].short}
                  />
                </div>
              ))
            )}
          </aside>
        </div>
      </main>
    )
  }

  const { winner } = scoreQuiz(picks)
  const char = characters[winner]
  const friend = friendId ? characters[friendId] : null
  const referralUrl = link(`${hostOrigin}/personality?from=${winner}`)
  const betUrl = link(`${hostOrigin}/get?guess=${winner}&src=quiz_result`)
  const cwsQuizUrl = link(storeUrl('personality', 'desktop_result'))

  // Brief thermal printing interlude right after Q4.
  if (phase === 'printing') {
    return (
      <main id="main" className="quiz-page wrap">
        <div className="printing-stage" role="status" aria-live="polite">
          <div className="mini-roller">
            <span className="slot-lights">
              <i />
              <i />
              <i />
            </span>
            <div className="slot-bar" />
          </div>
          <div className="printing-slip">
            <strong>InternetReceipt</strong>
            <span>{personalityLabel(winner)}</span>
            <hr className="slip-rule" />
            {picks.map((pIdx, qi) => (
              <Line
                key={QUESTIONS[qi].key}
                name={QUESTIONS[qi].tapeLabel}
                value={QUESTIONS[qi].options[pIdx].short}
              />
            ))}
            <hr className="slip-rule" />
            <p className="printing-label">Printing your creature…</p>
          </div>
        </div>
      </main>
    )
  }

  async function handleChallenge() {
    setFriendCopied(false)
    setBetNote(null)
    setManualLink(null)
    const text = `I got ${char.title} on the InternetReceipt quiz. Take it to see how we match!`
    const res = await shareNative({
      title: `I got ${char.title}`,
      text,
      url: referralUrl,
    })
    if (res === 'shared') {
      setManualLink(null)
      track('friend_share', { source: 'native_share' })
      return
    }
    if (res === 'unsupported') {
      const ok = await copyText(`${text} ${referralUrl}`)
      setManualLink(ok ? null : 'friend')
      setFriendCopied(ok)
      if (ok) {
        track('friend_share', { source: 'copy_link' })
        window.setTimeout(() => setFriendCopied(false), 2400)
      }
    }
  }

  async function handleDesktopLink() {
    setBetNote(null)
    setFriendCopied(false)
    setManualLink(null)
    if (device.isMobile && device.canNativeShare) {
      const result = await shareNative({
        title: 'InternetReceipt for desktop Chrome',
        text: `My quiz result was ${char.title}. Open this on desktop Chrome to see if my tabs agree.`,
        url: betUrl,
      })
      if (result === 'cancelled') return
      if (result === 'shared') {
        rip(12)
        setBetNote('Open the link in Chrome on your computer to install InternetReceipt.')
        track('handoff_share', { source: 'quiz_bet' })
        return
      }
    }

    if (!(await copyText(betUrl))) {
      setManualLink('bet')
      return
    }
    rip(12)
    setBetNote(device.isMobile
      ? 'Link copied. Paste it into a message to yourself, then open it on your computer.'
      : 'Link copied. Paste it into desktop Chrome.')
    track('handoff_copy', { source: 'quiz_bet_copy' })
  }

  return (
    <main id="main" className="quiz-page wrap">
      <div className="result-layout">
        <div className="result-receipt-col">
          <div className="mini-roller result-roller" aria-hidden="true">
            <span className="slot-lights">
              <i />
              <i />
              <i />
            </span>
            <div className="slot-bar" />
          </div>

          <article
            className={`result-receipt stock-${stock.toLowerCase()}`}
            aria-label={`Quiz estimate result: ${char.title}`}
          >
            <div className="result-head">
              <strong>InternetReceipt</strong>
              <span>{personalityLabel(winner)}</span>
            </div>
            <hr className="slip-rule" />

            <div className="result-quote-bubble">“{QUOTES[winner]}”</div>
            <img
              key={stock}
              className="result-art"
              src={`/assets/${winner}-${stock.toLowerCase()}.png`}
              alt={char.alt}
            />
            <div className="result-stamp">{char.title}</div>
            <p className="result-verdict">{VERDICTS[winner]}</p>

            <hr className="slip-rule" />
            <div className="result-lines">
              {picks.map((pIdx, qi) => (
                <Line
                  key={QUESTIONS[qi].key}
                  name={QUESTIONS[qi].tapeLabel}
                  value={QUESTIONS[qi].options[pIdx].short}
                />
              ))}
            </div>

            {friend && friendId && (
              <>
                <hr className="slip-rule" />
                <div className="pair-match">
                  <small>PAIR MATCH · YOU + {friend.title.toUpperCase()}</small>
                  <p>{pairMatch(winner, friendId)}</p>
                </div>
              </>
            )}

            <hr className="slip-rule" />
            <p className="result-footer">{quizDisclosure}</p>
          </article>

          <div className="stock-switch" role="group" aria-label="Paper stock">
            {stockList.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={stock === s}
                onClick={() => setStock(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="result-actions-col">
          <section className="bet-card" aria-label="Verify your result on Chrome">
            <h2>Do your tabs agree?</h2>
            <p className="bet-pitch">
              We guessed. Your tabs keep receipts.<br />
              Our Chrome extension reveals your daily browsing personality.
            </p>
            {device.ready && device.isDesktopChromium ? (
              <a
                className="button primary get-full"
                href={cwsQuizUrl}
                onClick={() => track('cws_click', { source: 'personality_desk_cws' })}
              >
                <Icon name="chrome" size={21} />
                Add to Chrome for free
              </a>
            ) : (
              <button
                type="button"
                className="button primary get-full"
                onClick={() => void handleDesktopLink()}
              >
                <Icon name={device.isMobile && device.canNativeShare ? 'share' : 'copy'} size={19} />
                {device.isMobile && device.canNativeShare ? 'Share desktop link' : 'Copy desktop link'}
              </button>
            )}
            {manualLink === 'bet' && <ManualCopy text={betUrl} />}
            <p className="bet-note" role="status">{betNote}</p>
            <p className="bet-trust">
              <Icon name="lock" size={14} /> Free · Private · No account
            </p>
            <div className="bet-options">
              {device.isMobile && (
                <a className="text-link bet-get-link" href={betUrl}>
                  More install options <Icon name="diagonal" size={14} />
                </a>
              )}
              <details className="bet-info">
                <summary>How it works</summary>
                <p>
                  {device.isMobile && 'Save the link in Notes or message it to yourself. '}
                  Add InternetReceipt to desktop Chrome. Your daily receipt shows your browsing
                  personality once you’ve spent at least 30 minutes across 3 sites and 5 visits
                  with a clear pattern. Your browsing data stays in your browser.
                </p>
              </details>
            </div>
          </section>

          <div className="result-action-stack">
            <button
              type="button"
              className="button dark get-full"
              onClick={() => {
                setCardOpen(true)
                track('card_open', { source: stock.toLowerCase() })
              }}
            >
              <Icon name="share" size={19} />
              Share Story card
            </button>
            <button
              type="button"
              className="button secondary-ghost get-full"
              onClick={() => void handleChallenge()}
            >
              <Icon name={friendCopied ? 'check' : 'friends'} size={18} />
              {friendCopied ? 'Friend link copied ✓' : 'Challenge a friend'}
            </button>
            {manualLink === 'friend' && <ManualCopy text={referralUrl} />}
            <button type="button" className="text-link retake-link" onClick={retake}>
              <Icon name="replay" size={16} /> Retake quiz
            </button>
          </div>
        </div>
      </div>

      {cardOpen && (
        <CardModal
          id={winner}
          picks={picks}
          stock={stock}
          setStock={setStock}
          friendId={friendId}
          hostOrigin={hostOrigin}
          hostLabel={hostLabel}
          isIAB={device.isIAB}
          isIOS={device.isIOS}
          isMobile={device.isMobile}
          close={() => setCardOpen(false)}
        />
      )}
    </main>
  )
}
