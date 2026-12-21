import { lazy, Suspense, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { characters } from './characters'
import { play, toggleSound } from './sound'
import { days } from './samples'
import { Privacy, Support } from './Pages'
import { Printer, Line } from './Printer'
import { Icon } from './Icons'

const Editor = lazy(() => import('./Editor'))
const Wrapped = lazy(() => import('./Wrapped'))

function Logo() {
  return (
    <a href="/" className="wordmark">
      <img src="/assets/icon-128.png" width="32" height="32" alt="" />
      InternetReceipt
    </a>
  )
}

function Modal({ children, close }: { children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close()
      }}
      aria-labelledby="modal-title"
    >
      <div className="modal-inner">
        <button
          type="button"
          className="round close"
          aria-label="Close"
          onClick={() => ref.current?.close()}
        >
          <Icon name="close" />
        </button>
        <Suspense
          fallback={
            <p className="p-12" role="status">
              Loading sample…
            </p>
          }
        >
          {children}
        </Suspense>
      </div>
    </dialog>
  )
}

function SoundSwitch() {
  const [enabled, setEnabled] = useState(false)
  return (
    <button
      className="sound-switch"
      type="button"
      aria-pressed={enabled}
      aria-label="Sound effects"
      title={enabled ? 'Mute sound effects' : 'Enable sound effects'}
      onClick={() => setEnabled(toggleSound())}
    >
      <Icon name={enabled ? 'sound' : 'muted'} size={18} />
      <span>Sound {enabled ? 'on' : 'off'}</span>
    </button>
  )
}

// Start with the Night Owl while keeping the printer's sample order.
const gallery = [...days.slice(1), days[0]]

function Personalities() {
  const [index, setIndex] = useState(0)
  const start = useRef({ x: 0, y: 0 })
  function turn(amount: number) {
    play('click')
    setIndex((i) => (i + amount + gallery.length) % gallery.length)
  }
  return (
    <section
      id="personalities"
      className="personalities"
      aria-label="Browsing personalities"
      onTouchStart={(e) => (start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - start.current.x
        const dy = e.changedTouches[0].clientY - start.current.y
        if (Math.abs(dx) > Math.max(65, Math.abs(dy))) turn(dx > 0 ? -1 : 1)
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') turn(-1)
        if (e.key === 'ArrowRight') turn(1)
      }}
    >
      <div className="wrap duo">
        <div>
          <h2>
            Who are you
            <br />
            online?
          </h2>
          <p>Lots of tabs? Late nights? Meet eight personalities inspired by the way you browse.</p>
          <div className="flex items-center gap-5">
            <button className="round" aria-label="Previous personality" onClick={() => turn(-1)}>
              <Icon name="back" size={24} />
            </button>
            <span className="font-mono" aria-live="polite" aria-atomic="true">
              <span className="sr-only">{characters[gallery[index].id].title} · </span>0{index + 1}{' '}
              / 08
            </span>
            <button className="round" aria-label="Next personality" onClick={() => turn(1)}>
              <Icon name="next" size={24} />
            </button>
          </div>
        </div>
        <div className="portrait">
          {gallery.map(({ id, quote, evidence }, i) => (
            <div key={id} inert={i !== index} aria-hidden={i !== index}>
              <div className="bubble">“{quote}”</div>
              <img
                loading="lazy"
                src={'/assets/' + id + '-original.png'}
                alt={characters[id].alt}
              />
              <h3>{characters[id].title}</h3>
              <p>{characters[id].caption}</p>
              <small>Sample day · {evidence}</small>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

type Panel = 'torn' | 'editor' | 'wrapped' | 'launch'

function Home({
  open,
  index,
  advance,
}: {
  open: (panel: Panel) => void
  index: number
  advance: () => void
}) {
  const day = days[index]
  return (
    <main id="main">
      <section className="wrap hero">
        <div className="intro">
          <h1>
            Your internet,
            <br />
            <span>
              itemized.
              <svg viewBox="0 0 440 24" preserveAspectRatio="none" aria-hidden="true">
                <path
                  d="M1 15Q91 4 246 3T438 8Q443 14 427 15L192 22Q75 26 9 21Q-2 20 1 15"
                  fill="currentColor"
                />
              </svg>
            </span>
          </h1>
          <p>A Chrome extension that turns your browsing time into a private daily receipt.</p>
          <div className="actions">
            <button className="button primary" onClick={advance}>
              <Icon name="print" size={22} />
              Print another day
            </button>
            <button className="text-link" onClick={() => open('editor')}>
              Try sharing <Icon name="diagonal" size={17} />
            </button>
          </div>
          <div className="promise">
            <Icon name="lock" size={16} />
            Free. Works offline. No account.
            <SoundSwitch />
          </div>
          <span className="sr-only" role="status">
            {day.quote} {characters[day.id].title}. {day.evidence}
          </span>
        </div>
        <Printer key={day.id} day={day} onTear={() => open('torn')} />
      </section>
      <Personalities />
      <section id="how" className="wrap duo how">
        <div>
          <h2>
            From tabs
            <br />
            to totals.
          </h2>
          <p>
            Once you opt in, InternetReceipt estimates time on the active site in your focused
            window. Your records stay in your browser profile.
          </p>
          <p>Check your day anytime, or relive the week in four little stories.</p>
          <button className="button primary" onClick={() => open('wrapped')}>
            Try Weekly Wrapped <Icon name="diagonal" />
          </button>
        </div>
        <div className="privacy-slip">
          <h3>The privacy receipt</h3>
          <Line name="Account required" value="No" />
          <Line name="Past history read" value="No" />
          <Line name="Incognito tracked" value="No" />
          <Line name="Audio recorded" value="No" />
          <Line name="Analytics" value="None" />
          <Line name="Data stored" value="Your browser" />
          <a className="text-link" href="/privacy">
            Read the privacy policy <Icon name="diagonal" size={16} />
          </a>
        </div>
      </section>
      <section className="final">
        <div className="wrap flex flex-wrap items-center justify-between gap-6">
          <h2>Keep the receipt.</h2>
          <button className="button primary" onClick={() => open('launch')}>
            <Icon name="chrome" size={23} />
            Coming soon to Chrome
          </button>
        </div>
      </section>
    </main>
  )
}

export function App({ path }: { path: string }) {
  const [panel, setPanel] = useState<Panel | null>(null)
  const [index, setIndex] = useState(0)
  const home = path === '/'
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="wrap site-header">
        <Logo />
        <nav aria-label="Main">
          <a href="/#how">How it works</a>
          <a href="/privacy" aria-current={path === '/privacy' ? 'page' : undefined}>
            Privacy
          </a>
          <a href="/support" aria-current={path === '/support' ? 'page' : undefined}>
            Support
          </a>
          {home && (
            <>
              <button className="button dark" onClick={() => setPanel('launch')}>
                <Icon name="chrome" />
                Coming soon
              </button>
              <button className="menu" aria-label="Navigation" popoverTarget="menu">
                <svg width="22" height="22" aria-hidden="true" viewBox="0 0 22 22">
                  <path d="M1 5h20M1 11h20M1 17h20" stroke="currentColor" strokeWidth="2" />
                </svg>
              </button>
              <div popover="auto" id="menu" onClick={(e) => e.currentTarget.hidePopover()}>
                <a href="#personalities">Personalities</a>
                <a href="#how">How it works</a>
                <a href="/privacy">Privacy</a>
                <a href="/support">Support</a>
              </div>
            </>
          )}
        </nav>
      </header>
      {home ? (
        <Home
          open={setPanel}
          index={index}
          advance={() => {
            play('print')
            setIndex((i) => (i + 1) % days.length)
          }}
        />
      ) : path === '/privacy' ? (
        <Privacy />
      ) : path === '/support' ? (
        <Support />
      ) : (
        <main className="document" id="main">
          <h1>Lost a tab?</h1>
          <a href="/">Back to InternetReceipt</a>
        </main>
      )}
      <footer className="wrap flex flex-wrap items-center justify-between gap-5">
        <Logo />
        <nav aria-label="Footer">
          <a href="/#how">How it works</a>
          <a href="/privacy">Privacy</a>
          <a href="/support">Support</a>
        </nav>
      </footer>
      {panel && (
        <Modal key={panel} close={() => setPanel(null)}>
          {panel === 'launch' ? (
            <div className="launch">
              <img src="/assets/minimalist-original.png" alt="" width="158" />
              <h2 id="modal-title">
                Coming soon
                <br />
                to Chrome.
              </h2>
              <p>
                InternetReceipt will be free for desktop Chrome. Once it’s approved, you’ll find the
                Chrome Web Store link here.
              </p>
              <button className="button primary" onClick={() => setPanel('editor')}>
                Try a fictional sample <Icon name="next" />
              </button>
            </div>
          ) : panel === 'wrapped' ? (
            <Wrapped />
          ) : (
            <Editor torn={panel === 'torn'} day={days[index]} />
          )}
        </Modal>
      )}
    </>
  )
}
