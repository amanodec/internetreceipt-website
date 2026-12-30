import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { characters, type CharacterId } from './characters'
import { useDevice } from './device'
import { days } from './samples'
import Get from './Get'
import Personality from './Personality'
import { Privacy, Support } from './Pages'
import { Printer, Line } from './Printer'
import { Icon } from './Icons'
import { storeUrl, useCampaignLink } from './links'
import { track } from './metrics'
import Editor from './Editor'
import Wrapped from './Wrapped'

function Logo() {
  const link = useCampaignLink()
  return (
    <a href={link('/')} className="wordmark">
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
      <div className="modal-inner" tabIndex={-1} autoFocus>
        <button
          type="button"
          className="round close"
          aria-label="Close"
          onClick={() => ref.current?.close()}
        >
          <Icon name="close" />
        </button>
        {children}
      </div>
    </dialog>
  )
}

// Start with the Night Owl while keeping the printer's sample order.
const gallery = [...days.slice(1), days[0]]

function Personalities() {
  const link = useCampaignLink()
  const [index, setIndex] = useState(0)
  const start = useRef({ x: 0, y: 0 })
  function turn(amount: number) {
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
        <div className="personality-intro">
          <h2>
            Who are you
            <br />
            online?
          </h2>
          <p>Lots of tabs? Late nights? Meet eight personalities inspired by the way you browse.</p>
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
        <div className="personality-controls flex items-center gap-5">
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
        <div className="personality-cta">
          <a className="button dark personality-quiz-cta" href={link('/personality')}>
            Find yours · 15s quiz <Icon name="diagonal" size={16} />
          </a>
        </div>
      </div>
    </section>
  )
}

type Panel = 'torn' | 'editor' | 'wrapped'

function Home({
  open,
  index,
  advance,
  useDesktopInstall,
}: {
  open: (panel: Panel) => void
  index: number
  advance: () => void
  useDesktopInstall: boolean
}) {
  const day = days[index]
  const link = useCampaignLink()
  const heroHref = link(useDesktopInstall ? storeUrl('website', 'home_hero') : '/get?src=home_hero')
  const finalHref = link(useDesktopInstall ? storeUrl('website', 'home_final') : '/get?src=home_final')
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
            <a
              className="button primary"
              href={heroHref}
              onClick={() => {
                if (useDesktopInstall) track('cws_click', { source: 'home_hero' })
              }}
            >
              <Icon name={useDesktopInstall ? 'chrome' : 'laptop'} size={22} />
              {useDesktopInstall ? 'Add to Chrome' : 'Save for desktop'}
            </a>
            <button className="text-link" onClick={advance}>
              <Icon name="print" size={18} />
              Print another day
            </button>
          </div>
          <div className="promise">
            <Icon name="lock" size={16} />
            Free. Works offline. No account.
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
            Once you opt in, InternetReceipt estimates the time you spend on the active website in your
            focused window. Your records stay in your browser profile.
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
          <Line name="Extension analytics" value="None" />
          <Line name="Data stored" value="Your browser" />
          <a className="text-link" href={link('/privacy')}>
            Read the privacy policy <Icon name="diagonal" size={16} />
          </a>
        </div>
      </section>
      <section className="final">
        <div className="wrap flex flex-wrap items-center justify-between gap-6">
          <h2>Keep the receipt.</h2>
          <a
            className="button primary"
            href={finalHref}
            onClick={() => {
              if (useDesktopInstall) track('cws_click', { source: 'home_final' })
            }}
          >
            <Icon name={useDesktopInstall ? 'chrome' : 'laptop'} size={23} />
            {useDesktopInstall ? 'Add to Chrome' : 'Save for desktop'}
          </a>
        </div>
      </section>
    </main>
  )
}

export function App({ path }: { path: string }) {
  const link = useCampaignLink()
  const [panel, setPanel] = useState<Panel | null>(null)
  const [index, setIndex] = useState(0)
  const device = useDevice()
  const home = path === '/'
  const getPage = path === '/get'
  const quizPage = path === '/personality'
  const [prediction, setPrediction] = useState<CharacterId | null>(null)
  const quizHandoff = prediction ? `/get?guess=${prediction}&src=quiz_nav` : '/get?src=quiz_nav'
  const quizInstall = device.ready && device.isDesktopChromium
  const useDesktopInstall = !device.ready || device.isDesktopChromium
  const headerHref = link(useDesktopInstall ? storeUrl('website', 'home_header') : '/get?src=home_header')

  useEffect(() => {
    if (home) track('page_view', { source: 'home' })
  }, [home])

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className={`wrap site-header${quizPage ? ' quiz-header' : ''}`}>
        {quizPage ? (
          <div>
            <Logo />
            <span className="quiz-product">Free Chrome extension</span>
          </div>
        ) : <Logo />}
        <nav aria-label="Main">
          {getPage ? (
            <a className="keep-mobile" href={link('/personality')}>15s quiz</a>
          ) : quizPage ? (
            <a
              className="keep-mobile button primary quiz-acquire"
              href={link(quizInstall ? storeUrl('personality', 'quiz_nav') : quizHandoff)}
              onClick={() => {
                if (quizInstall) track('cws_click', { source: 'quiz_nav' })
              }}
            >
              {!device.ready || device.isMobile ? 'Get for desktop' : quizInstall ? 'Add to Chrome' : 'Get for Chrome'}
              <Icon name="diagonal" size={16} />
            </a>
          ) : (
            <>
              <a href={link('/#how')}>How it works</a>
              <a href={link('/privacy')} aria-current={path === '/privacy' ? 'page' : undefined}>
                Privacy
              </a>
              <a href={link('/support')} aria-current={path === '/support' ? 'page' : undefined}>
                Support
              </a>
            </>
          )}
          {home && (
            <>
              <a
                className="button dark"
                href={headerHref}
                onClick={() => {
                  if (useDesktopInstall) track('cws_click', { source: 'home_header' })
                }}
              >
                <Icon name={useDesktopInstall ? 'chrome' : 'laptop'} />
                {useDesktopInstall ? 'Add to Chrome' : 'Get link'}
              </a>
              <button className="menu" aria-label="Navigation" popoverTarget="menu">
                <svg width="22" height="22" aria-hidden="true" viewBox="0 0 22 22">
                  <path d="M1 5h20M1 11h20M1 17h20" stroke="currentColor" strokeWidth="2" />
                </svg>
              </button>
              <div popover="auto" id="menu" onClick={(e) => e.currentTarget.hidePopover()}>
                <a href={link('/personality')}>Quiz</a>
                <a href="#personalities">Personalities</a>
                <a href="#how">How it works</a>
                <a href={link('/get?src=home_menu')}>Get for desktop</a>
                <a href={link('/privacy')}>Privacy</a>
                <a href={link('/support')}>Support</a>
              </div>
            </>
          )}
        </nav>
      </header>
      {home ? (
        <Home
          open={setPanel}
          index={index}
          advance={() => setIndex((i) => (i + 1) % days.length)}
          useDesktopInstall={useDesktopInstall}
        />
      ) : getPage ? (
        <Get />
      ) : quizPage ? (
        <Personality onPrediction={setPrediction} />
      ) : path === '/privacy' ? (
        <Privacy />
      ) : path === '/support' ? (
        <Support />
      ) : (
        <main className="document" id="main">
          <h1>Lost a tab?</h1>
          <a href={link('/')}>Back to InternetReceipt</a>
        </main>
      )}
      <footer className="wrap flex flex-wrap items-center justify-between gap-5">
        <Logo />
        <nav aria-label="Footer">
          <a href={link('/personality')}>Quiz</a>
          <a href={link('/#how')}>How it works</a>
          <a href={link('/privacy')}>Privacy</a>
          <a href={link('/support')}>Support</a>
        </nav>
      </footer>
      {panel && (
        <Modal key={panel} close={() => setPanel(null)}>
          {panel === 'wrapped' ? (
            <Wrapped />
          ) : (
            <Editor torn={panel === 'torn'} day={days[index]} />
          )}
        </Modal>
      )}
    </>
  )
}
