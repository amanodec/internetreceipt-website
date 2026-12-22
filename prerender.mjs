// Generate independent HTML documents so direct visits work on any static host.
import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'

await build({
  configFile: false,
  build: { ssr: 'src/App.tsx', outDir: 'node_modules/.prerender', copyPublicDir: false },
})
const { App } = await import('./node_modules/.prerender/App.js')
const site = process.env.SITE_URL || 'https://internetreceipt.pages.dev'
const template = await readFile('dist/index.html', 'utf8')
const pages = [
  [
    '/',
    'InternetReceipt | Browsing Time Tracker for Chrome',
    'Track time spent on websites with InternetReceipt, a free Chrome extension for private daily receipts, browsing personalities and weekly summaries.',
  ],
  [
    '/get',
    'Get InternetReceipt for Desktop Chrome',
    'Save InternetReceipt for your laptop or install directly on desktop Chrome. Free, offline, private daily browsing receipts with no account.',
  ],
  [
    '/personality',
    'Which Internet Creature Are You? | InternetReceipt',
    'Take the 4-question, 15-second tab audit to meet your browsing personality prediction. No email required. Shareable receipt cards included.',
  ],
  [
    '/privacy',
    'Privacy Policy | InternetReceipt',
    'How the InternetReceipt extension handles browsing activity, local storage, sharing and deletion.',
  ],
  [
    '/support',
    'InternetReceipt Support | Setup, Tracking & Sharing',
    'Get help installing InternetReceipt on Chrome, tracking browsing time, sharing receipts, using Focus sessions and managing your data.',
  ],
]

function escapeMarkup(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

const homeUrl = new URL('/', site).href
const website = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'InternetReceipt',
  url: homeUrl,
}).replaceAll('<', '\\u003c')
const image = escapeMarkup(new URL('/social.png', site).href)
const imageAlt = 'InternetReceipt with a fictional daily browsing time receipt and the Tab Collector character.'

for (const [path, title, description] of [...pages, ['/404', 'Page Missing | InternetReceipt', 'This page could not be found.']]) {
  const url = escapeMarkup(new URL(path, site).href)
  const pageTitle = escapeMarkup(title)
  const pageDescription = escapeMarkup(description)
  let metadata = `<title>${pageTitle}</title>
  <meta name="description" content="${pageDescription}">`
  if (path === '/404') {
    metadata += '\n  <meta name="robots" content="noindex">'
  } else {
    metadata += `
  <link rel="canonical" href="${url}">
  <meta property="og:site_name" content="InternetReceipt">
  <meta property="og:title" content="${pageTitle}">
  <meta property="og:description" content="${pageDescription}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${imageAlt}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${pageTitle}">
  <meta name="twitter:description" content="${pageDescription}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${imageAlt}">`
  }
  if (path === '/') metadata += `\n  <script type="application/ld+json">${website}</script>`

  let html = template
    .replace(/<title>.*?<\/title>/, () => metadata)
    .replace(
      '<div id="root"></div>',
      () => `<div id="root">${renderToString(createElement(App, { path }))}</div>`,
    )
  if (path !== '/' && path !== '/get' && path !== '/personality') {
    html = html.replace(/<script type="module"[^>]*><\/script>/g, '')
  }
  await writeFile('dist' + (path === '/' ? '/index' : path) + '.html', html)
}

await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${new URL('/sitemap.xml', site).href}\n`)
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(([path]) => `  <url><loc>${escapeMarkup(new URL(path, site).href)}</loc></url>`).join('\n')}
</urlset>
`)
