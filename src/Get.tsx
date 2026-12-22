import { useEffect, useState } from 'react'
import { characters, type CharacterId } from './characters'
import { useDevice } from './device'
import { Icon } from './Icons'
import { storeUrl } from './links'
import { ManualCopy } from './ManualCopy'
import { track } from './metrics'
import { Line } from './Printer'
import { parseCharacterId, QUOTES } from './quiz'
import { copyText, downloadIcsReminder, nextReminderSlot, shareNative } from './share'
import { rip } from './sound'

function PreInoculation() {
  return (
    <div className="inoculation-slip">
      <h3>Before you click install</h3>
      <p>
        Chrome will say <strong>“Read your browsing history.”</strong> That’s the standard warning
        for the active-tab API. We never read past history or incognito windows.
      </p>
      <div className="inoculation-lines">
        <Line name="Tracking on install" value="OFF" />
        <Line name="Starts when you click" value="Start tracking" />
        <Line name="First personality" value="30m & 3 sites" />
      </div>
      <a className="text-link" href="/privacy">
        Read the privacy policy <Icon name="diagonal" size={15} />
      </a>
    </div>
  )
}

export default function Get() {
  const device = useDevice()
  const [guess, setGuess] = useState<CharacterId | null>(null)
  const [srcTag, setSrcTag] = useState('direct')
  const [manualUrl, setManualUrl] = useState<string | null>(null)
  const [stamp, setStamp] = useState<'SAVED' | 'COPIED' | null>(null)
  const [calNote, setCalNote] = useState<string | null>(null)
  const [hostOrigin, setHostOrigin] = useState('https://internetreceipt.pages.dev')
  const [hostLabel, setHostLabel] = useState('internetreceipt.pages.dev')
  const [slotLabel, setSlotLabel] = useState('tonight at 8:00 pm')

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const parsedGuess = parseCharacterId(params.get('guess'))
    const rawSrc = params.get('src') || 'direct'
    setGuess(parsedGuess)
    setSrcTag(rawSrc)
    setHostOrigin(location.origin)
    setHostLabel(location.host || 'internetreceipt.pages.dev')
    setSlotLabel(nextReminderSlot().label)
    track('page_view', { guess: parsedGuess ?? undefined, source: rawSrc })
  }, [])

  const campaign = guess ? `quiz_${guess}` : srcTag === 'direct' ? 'direct_get' : srcTag
  const desktopCws = storeUrl('get', device.isDesktopChromium ? 'desktop_chromium' : 'desktop_other', campaign)
  const mobileCws = storeUrl('get', 'mobile_tertiary', campaign)

  const laptopUrl = guess
    ? `${hostOrigin}/get?guess=${guess}&src=handoff`
    : `${hostOrigin}/get?src=handoff`

  const laptopDisplayUrl = guess ? `${hostLabel}/get?guess=${guess}` : `${hostLabel}/get`

  const shareText = guess
    ? `When you’re at your laptop, install InternetReceipt on Chrome and see if you’re really ${characters[guess].title}:`
    : 'When you’re at your laptop, install InternetReceipt on Chrome (private daily browsing receipts):'

  async function handleCopy(medium: string, targetUrl: string) {
    const ok = await copyText(targetUrl)
    setManualUrl(ok ? null : targetUrl)
    if (!ok) {
      setStamp(null)
      return
    }
    rip(14)
    setStamp('COPIED')
    track('handoff_copy', { guess: guess ?? undefined, source: medium })
  }

  async function handleShare() {
    const result = await shareNative({
      title: 'Open InternetReceipt on your laptop',
      text: shareText,
      url: laptopUrl,
    })
    if (result === 'shared') {
      rip(16)
      setManualUrl(null)
      setStamp('SAVED')
      track('handoff_share', { guess: guess ?? undefined, source: 'primary_share' })
    } else if (result === 'unsupported') {
      await handleCopy('share_fallback_copy', laptopUrl)
    }
  }

  function handleCalendar() {
    const label = downloadIcsReminder({
      title: guess
        ? `Test ${characters[guess].title} on Chrome (InternetReceipt)`
        : 'Install InternetReceipt on Chrome',
      description: guess
        ? `Open on your laptop to see if 30 minutes of real tabs match ${characters[guess].title}.`
        : 'Open on your laptop to add InternetReceipt to Chrome. It’s free and private. No account needed.',
      url: laptopUrl,
    })
    rip(10)
    setCalNote(`Reminder downloaded for ${label}.`)
    track('handoff_calendar', { guess: guess ?? undefined, source: 'ics' })
  }

  const guessChar = guess ? characters[guess] : null

  // Desktop Chromium: straight into 1-click Chrome Web Store install + pre-inoculation.
  if (device.ready && device.isDesktopChromium) {
    return (
      <main id="main" className="get-page wrap">
        <div className="get-grid">
          <div className="get-copy">
            {guessChar && (
              <div className="guess-pill">
                <img src={`/assets/${guess}-original.png`} alt="" width="44" height="44" />
                <span>
                  <small>Testing quiz prediction</small>
                  <strong>{guessChar.title}</strong>
                </span>
              </div>
            )}
            <h1>{guessChar ? <>Let’s test<br />the theory.</> : <>Your laptop<br />is ready.</>}</h1>
            <p>
              {guessChar
                ? `You guessed ${guessChar.title} (“${QUOTES[guess!]}”). Add InternetReceipt to Chrome and see what real tabs print.`
                : 'One click to add InternetReceipt to Chrome. Private daily receipts stay right in this browser.'}
            </p>
            <div className="actions">
              <a
                className="button primary get-cta"
                href={desktopCws}
                onClick={() => track('cws_click', { guess: guess ?? undefined, source: 'get_desk' })}
              >
                <Icon name="chrome" size={22} />
                Add to Chrome for free
              </a>
            </div>
            <div className="promise">
              <Icon name="lock" size={16} />
              Free. Works offline. No account.
            </div>
          </div>
          <PreInoculation />
        </div>
      </main>
    )
  }

  // Desktop Non-Chromium (Safari, Firefox): honest browser detection + Copy for Chrome.
  if (device.ready && !device.isMobile && !device.isDesktopChromium) {
    return (
      <main id="main" className="get-page wrap">
        <div className="get-grid">
          <div className="get-copy">
            {guessChar && (
              <div className="guess-pill">
                <img src={`/assets/${guess}-original.png`} alt="" width="44" height="44" />
                <span>
                  <small>Saved prediction</small>
                  <strong>{guessChar.title}</strong>
                </span>
              </div>
            )}
            <h1>Built for<br />Chrome.</h1>
            <p>
              Also runs on Arc, Brave, Edge, and Vivaldi. Copy the store link and paste it there to
              install in one click.
            </p>
            <div className="actions">
              <button
                type="button"
                className="button primary get-cta"
                onClick={() => void handleCopy('desk_other_copy', desktopCws)}
              >
                <Icon name={stamp === 'COPIED' ? 'check' : 'copy'} size={20} />
                {stamp === 'COPIED' ? 'Copied. Paste in Chrome' : 'Copy link for Chrome'}
              </button>
            </div>
            {manualUrl && <ManualCopy text={manualUrl} />}
            <div className="get-links">
              <a
                className="text-link"
                href={desktopCws}
                onClick={() =>
                  track('cws_click', { guess: guess ?? undefined, source: 'get_desk_other' })
                }
              >
                View Chrome Web Store listing <Icon name="diagonal" size={16} />
              </a>
              <a className="text-link" href="/personality">
                Take the 15-second quiz <Icon name="diagonal" size={16} />
              </a>
            </div>
            <div className="promise">
              <Icon name="lock" size={16} />
              Free. Works offline. No account.
            </div>
            <span className="sr-only" role="status">
              {stamp === 'COPIED' ? 'Chrome Web Store link copied to clipboard.' : ''}
            </span>
          </div>
          <PreInoculation />
        </div>
      </main>
    )
  }

  // Mobile (or initial SSR shell before hydration): focused Pickup Slip handoff.
  const shareIsPrimary = device.ready && device.canNativeShare
  return (
    <main id="main" className="get-page get-mobile wrap">
      <div className="get-mobile-inner">
        <h1>Save this for<br />your laptop.</h1>
        <p className="get-sub">
          Chrome extensions can’t run on phones. Keep this pickup slip handy for the next time
          you’re at a desk.
        </p>

        <section className={`pickup-slip${stamp ? ' stamped' : ''}`} aria-label="Laptop pickup slip">
          <div className="slot-cap" aria-hidden="true">
            <span className="slot-lights">
              <i />
              <i />
              <i />
            </span>
            <span className="slot-label">PICKUP SLIP · DESKTOP</span>
          </div>

          <div className="pickup-body">
            {stamp && (
              <b key={stamp} className="rubber-stamp" aria-hidden="true">
                {stamp}
              </b>
            )}
            <div className="pickup-head">
              <strong>InternetReceipt</strong>
              <span>Chrome · Arc · Brave · Edge</span>
            </div>

            {guessChar && (
              <div className="pickup-guess">
                <img src={`/assets/${guess}-original.png`} alt="" width="48" height="48" />
                <div>
                  <small>QUIZ BET ATTACHED</small>
                  <strong>{guessChar.title}</strong>
                </div>
              </div>
            )}

            <hr className="slip-rule" />

            <div className="pickup-lines">
              <Line name="Status" value={stamp ? 'Ready for laptop' : 'Waiting for desk'} />
              <Line name="Price" value="Free" />
              <Line name="Account required" value="No" />
              <Line name="Works offline" value="Yes" />
            </div>

            <div className="pickup-url" aria-label="Link to open on desktop">
              <Icon name="laptop" size={16} />
              <span>{laptopDisplayUrl}</span>
            </div>

            {shareIsPrimary ? (
              <button
                type="button"
                className="button primary get-full"
                onClick={() => void handleShare()}
              >
                <Icon name="share" size={20} />
                {stamp === 'SAVED' ? 'Sent to your apps ✓' : 'Send pickup slip to myself'}
              </button>
            ) : (
              <button
                type="button"
                className="button primary get-full"
                onClick={() => void handleCopy('primary_copy', laptopUrl)}
              >
                <Icon name={stamp === 'COPIED' ? 'check' : 'copy'} size={20} />
                {stamp === 'COPIED' ? 'Laptop link copied ✓' : 'Copy laptop link'}
              </button>
            )}

            {manualUrl ? <ManualCopy text={manualUrl} /> : (
              <p className="pickup-hint">
                {shareIsPrimary
                  ? 'Drop it in Notes, WhatsApp self-chat, AirDrop, or email.'
                  : `Paste it into your notes or self-chat, or type ${hostLabel}/get in Chrome.`}
              </p>
            )}
            <span className="sr-only" role="status">
              {stamp === 'SAVED'
                ? 'Pickup slip shared.'
                : stamp === 'COPIED'
                  ? 'Laptop link copied to clipboard.'
                  : ''}
            </span>
          </div>
        </section>

        {stamp && (
          <div className="pickup-after" role="status">
            <strong>Got 15 seconds while you’re here?</strong>
            <a className="text-link" href="/personality">
              Guess your browsing personality <Icon name="diagonal" size={16} />
            </a>
          </div>
        )}

        <div className="or-rule" aria-hidden="true">
          <span>OR</span>
        </div>

        <div className="secondary-actions">
          {shareIsPrimary && (
            <button
              type="button"
              className="button secondary-ghost get-full"
              onClick={() => void handleCopy('secondary_copy', laptopUrl)}
            >
              <Icon name={stamp === 'COPIED' ? 'check' : 'copy'} size={18} />
              {stamp === 'COPIED' ? 'Link copied' : 'Copy laptop link'}
            </button>
          )}

          {device.ready && !device.isIAB && (
            <button
              type="button"
              className="button secondary-ghost get-full"
              onClick={handleCalendar}
            >
              <Icon name="calendar" size={18} />
              Remind me {slotLabel} (.ics)
            </button>
          )}

          {calNote && (
            <p className="micro-note" role="status">
              {calNote}
            </p>
          )}

          {device.ready && device.isMobileChrome && !device.isIAB && (
            <p className="micro-note">
              Tip: In mobile Chrome, tap <strong>Share → Send to your devices</strong> to beam this
              tab straight to your laptop.
            </p>
          )}

          {device.ready && device.isIAB && device.isIOS && (
            <p className="micro-note">
              On a Mac? Tap <strong>··· → Open in Safari</strong> to use Handoff or save a
              calendar reminder.
            </p>
          )}
        </div>

        <details className="get-faq">
          <summary>What Chrome will ask when you install</summary>
          <p>
            Chrome shows a standard <em>“Read your browsing history”</em> warning for the active-tab
            permission. InternetReceipt never reads past history or incognito windows, and tracking
            stays off until you click <strong>Start tracking</strong>.
          </p>
        </details>

        <p className="tertiary-cws">
          Just browsing?{' '}
          <a
            href={mobileCws}
            onClick={() => track('cws_click', { guess: guess ?? undefined, source: 'get_mob_cws' })}
          >
            View Chrome Web Store listing ↗
          </a>
        </p>
      </div>
    </main>
  )
}
