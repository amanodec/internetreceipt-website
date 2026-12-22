// Run after npm run build, with Playwright available on NODE_PATH and Chrome installed.
// No live requests, clipboard writes, outbound shares, calendar imports or analytics writes.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { build } from 'vite'
import { onRequestPost } from './campaign.mjs'

const { chromium } = createRequire(import.meta.url)('playwright')
const { output } = await build({
  configFile: false, logLevel: 'silent',
  define: { 'import.meta.env.VITE_ENABLE_METRICS': JSON.stringify('1') },
  build: { write: false, rollupOptions: { input: 'src/client.tsx' } },
})
const enabledJS = output.find(file => file.isEntry).code
const origin = 'https://campaign.test'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
async function page(userAgent, enabled, rows) {
  const mobile = userAgent.includes('Mobile')
  const p = await browser.newPage({
    userAgent, reducedMotion: 'reduce', hasTouch: mobile,
    viewport: { width: mobile ? 390 : 1366, height: 850 },
  })
  p.setDefaultTimeout(15000)
  p.on('pageerror', err => errors.push(err.message))
  await p.route('**/*', async route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== origin) {
      errors.push(url.href)
      return route.abort()
    }
    if (url.pathname === '/api/e') {
      if (!enabled || req.headers().referer || req.headers().cookie) errors.push('Unexpected telemetry or headers')
      const response = await onRequestPost({
        request: new Request(url, { method: req.method(), headers: req.headers(), body: req.postData() }),
        env: { VITE_ENABLE_METRICS: '1', ANALYTICS: { writeDataPoint: row => rows.push(row.blobs) } },
      })
      if (response.status !== 204) errors.push(req.postData())
      return route.fulfill({ status: response.status })
    }
    if (enabled && url.pathname.endsWith('.js')) return route.fulfill({ contentType: 'text/javascript', body: enabledJS })
    const path = url.pathname === '/' ? '/index.html' : url.pathname
    return route.fulfill({ path: 'dist' + path + (path.includes('.') ? '' : '.html') })
  })
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: async data => { window.shared = data.url } })
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copied = text } } })
    const create = URL.createObjectURL
    URL.createObjectURL = blob => { window.calendar = blob; return create(blob) }
    document.addEventListener('click', event => {
      if (event.target.closest('a[download], a[href^="https://chromewebstore.google.com"]')) event.preventDefault()
    })
  })
  return p
}

async function journey(source, enabled) {
  const rows = []
  const ig = source === 'instagram'
  const tags = new URLSearchParams({
    utm_source: source, utm_medium: ig ? 'organic_social' : 'video',
    utm_campaign: ig ? 'night_owl_reel' : 'night_owl_short',
  })
  function check(href, store = false) {
    const url = new URL(href, origin)
    for (const [key, value] of tags) assert.deepEqual(url.searchParams.getAll(key), [value], href)
    if (store) {
      assert.equal(url.hostname, 'chromewebstore.google.com')
      assert.equal(url.searchParams.size, 3)
    }
    assert.doesNotMatch(url.href, /private|email|click_id/)
    return url
  }
  const p = await page(ig ? 'iPhone Mobile Instagram' : 'Android Mobile Chrome/130 YouTube/20; wv)', enabled, rows)
  const desktop = await page('Chrome/130', enabled, rows)
  const click = label => p.getByRole('button', { name: label, exact: true }).click()
  const visit = async (tab, url) => {
    await tab.goto(url)
    await tab.waitForFunction(() => document.querySelector('.wordmark').href.includes('utm_campaign'))
    check(tab.url())
    assert.equal(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  }
  await visit(p, origin + '/?' + tags + '&click_id=private&src=private')
  for (const selector of ['footer a[href^="/privacy"]','footer a[href^="/support"]','header .wordmark']) {
    await visit(p, check(await p.locator(selector).getAttribute('href')).href)
    if (p.url().includes('/support?')) check(await p.locator('main a[href^="https://chromewebstore"]').getAttribute('href'), true)
  }
  check(await p.locator('header .button').getAttribute('href'))
  await click('Try sharing')
  check(await p.locator('.modal-bridge').getAttribute('href'))
  await click('Close')
  await click('Try Weekly Wrapped')
  for (let i = 0; i < 3; i++) await click('Next scene')
  check(await p.locator('.wrapped-bridge').getAttribute('href'))
  await click('Close')
  await p.locator('.personality-quiz-cta').click()
  await p.waitForFunction(() => document.querySelector('.wordmark').href.includes('utm_campaign'))
  check(p.url())
  async function quiz(tab) {
    for (let i = 0; i < 4; i++) {
      if (tab === p) {
        const nav = tab.getByRole('link', { name: 'Get for desktop' })
        await nav.waitFor()
        assert.equal(check(await nav.getAttribute('href')).searchParams.get('src'), 'quiz_nav')
      }
      await tab.locator('.answer-row').first().click()
      await tab.waitForTimeout(400)
    }
    await tab.locator('.result-layout').waitFor()
    check(tab.url())
  }
  await quiz(p)
  const headerLink = check(await p.locator('.quiz-acquire').getAttribute('href'))
  assert.equal(headerLink.searchParams.get('guess'), 'diver')
  assert.equal(headerLink.searchParams.get('src'), 'quiz_nav')
  assert.equal(await p.locator('.result-lines').isVisible(), true)
  await click('Challenge a friend')
  const referral = check(await p.evaluate(() => window.shared))
  assert.equal(referral.searchParams.get('from'), 'diver')
  await click('Share desktop link')
  const bet = check(await p.evaluate(() => window.shared))
  assert.equal(bet.searchParams.get('guess'), 'diver')
  await p.evaluate(() => {
    window.copied = null
    Object.defineProperty(navigator, 'share', {
      value: async () => { throw new DOMException('Dismissed', 'AbortError') },
    })
  })
  await click('Share desktop link')
  await click('Challenge a friend')
  assert.equal(await p.evaluate(() => window.copied), null)
  assert.equal(await p.locator('.bet-note').textContent(), '')
  await p.evaluate(() => Object.defineProperty(navigator, 'share', {
    value: async () => { throw new DOMException('Blocked', 'NotAllowedError') },
  }))
  for (const [label, target] of [['Challenge a friend', referral], ['Share desktop link', bet]]) {
    await click(label)
    assert.equal(await p.evaluate(() => window.copied.split(' ').at(-1)), target.href)
  }
  assert.equal(await p.evaluate(() => window.copied), bet.href)
  await click('Share Story card')
  await p.locator('.card-png').waitFor()
  await p.getByRole('button', { name: /Copy .*caption/ }).first().click()
  assert.equal(await p.evaluate(() => window.copied.split(' ').at(-1)), referral.href)
  await click('Close')
  await p.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw Error('denied') }
    document.execCommand = () => false
  })
  await click('Share desktop link')
  assert.equal(await p.locator('.manual-copy textarea').inputValue(), bet.href)
  assert.equal(await p.locator('.bet-note').textContent(), '')
  await visit(desktop, referral.href)
  await quiz(desktop)
  await desktop.locator('.pair-match').waitFor()
  check(await desktop.locator('.bet-card a').getAttribute('href'), true)
  check(await desktop.locator('header nav a').getAttribute('href'), true)
  await visit(p, await p.locator('.bet-get-link').getAttribute('href'))
  await click('Share desktop link')
  assert.equal(await p.locator('.rubber-stamp').count(), 0)
  const slip = check(await p.evaluate(() => window.shared))
  await click('Copy laptop link')
  assert.equal(await p.evaluate(() => window.copied), slip.href)
  assert.equal(slip.searchParams.get('guess'), 'diver')
  await visit(desktop, slip.href)
  await desktop.locator('.guess-pill').waitFor()
  const store = desktop.locator('.get-cta')
  check(await store.getAttribute('href'), true)
  await store.click()
  const firefox = await page('Firefox/130', enabled, rows)
  await visit(firefox, slip.href)
  await firefox.getByRole('button', { name: 'Copy link for Chrome' }).click()
  check(await firefox.evaluate(() => window.copied), true)
  await firefox.close()
  const phone = await page('Android Mobile Chrome/130', enabled, rows)
  await visit(phone, bet.href)
  await phone.getByText(/Remind me .*ics/).click()
  const raw = await phone.evaluate(() => window.calendar.text())
  for (const line of raw.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75)
  const ics = raw.replaceAll('\r\n ', '')
  assert.ok(ics.includes('URL:' + slip.href + '\r\n') && ics.includes('\\n\\n' + slip.href))
  await phone.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw Error('denied') }
    document.execCommand = () => false
  })
  await phone.getByText('Copy laptop link', { exact: true }).click()
  assert.equal(await phone.locator('.manual-copy textarea').inputValue(), slip.href)
  assert.deepEqual(await p.context().cookies(), [])
  assert.equal(await p.evaluate(() => localStorage.length + sessionStorage.length), 0)
  if (enabled) {
    for (const event of ['quiz_complete','friend_share','handoff_copy','handoff_share','handoff_calendar','cws_click']) {
      assert.ok(rows.some(row => row[0] === event), event)
    }
    for (const row of rows) {
      assert.deepEqual(row.slice(5), [...tags.values()])
      assert.doesNotMatch(JSON.stringify(row), /diver|private|answers|guess/)
    }
  } else assert.equal(rows.length, 0)
  for (const tab of [p, desktop, phone]) await tab.close()
  console.log(source, enabled ? 'mock analytics' : 'disabled', rows.length, 'events')
}

try {
  for (const enabled of [false, true]) for (const source of ["instagram", "youtube"]) await journey(source, enabled)
  const rows = []
  const p = await page('iPhone Mobile Instagram', true, rows)
  for (const bad of ['private%40example.org', '5551234567', 'launch&ut%6d_campaign=launch', '%E0%A4%A', 'night_owl_reel%0A', 'private'.repeat(200)]) {
    await p.goto(origin + '/get?guess=owl&src=private&email=private&utm_source=instagram&utm_medium=social&utm_campaign=' + bad)
    await p.getByText('Copy laptop link', { exact: true }).click()
    assert.equal(p.url(), origin + '/get?guess=owl')
    const safe = origin + '/get?guess=owl&src=handoff'
    assert.equal(await p.evaluate(() => window.copied), safe)
    await p.getByText('Share desktop link').click()
    assert.equal(await p.evaluate(() => window.shared), safe)
    const target = new URL(await p.locator('.tertiary-cws a').getAttribute('href'))
    assert.equal(target.search, '?utm_source=get&utm_medium=mobile_tertiary&utm_campaign=direct')
  }
  const laptop = await page('Chrome/130', true, rows)
  for (const source of ['instagram', 'youtube']) {
    await p.goto(origin + '/personality?from=owl&utm_source=' + source + '&utm_medium=video&utm_campaign=private%40example.org')
    await p.locator('.friend-chip').waitFor()
    assert.equal(p.url(), origin + '/personality?from=owl')
    for (let i = 0; i < 4; i++) {
      await p.locator('.answer-row').first().click()
      await p.waitForTimeout(400)
    }
    await p.locator('.pair-match').waitFor()
    await p.getByText('Share desktop link').click()
    const handoff = await p.evaluate(() => window.shared)
    assert.equal(handoff, origin + '/get?guess=diver&src=quiz_result')
    await laptop.goto(handoff)
    await laptop.locator('.guess-pill').waitFor()
    const target = new URL(await laptop.locator('.get-cta').getAttribute('href'))
    assert.equal(target.search, '?utm_source=get&utm_medium=desktop_chromium&utm_campaign=direct')
  }
  await p.waitForTimeout(200)
  assert.ok(rows.length >= 18)
  for (const row of rows) {
    assert.deepEqual(row.slice(5), ['', '', ''])
    assert.doesNotMatch(JSON.stringify(row), /private|owl|diver|5551234567/)
  }
  console.log('Sensitive, duplicate and malformed URLs passed')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
