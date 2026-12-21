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
const social = new URL('/social.png', site).href
const template = await readFile('dist/index.html', 'utf8')
for (const [path, title, description] of [
  [
    '/',
    'Your internet, itemized.',
    'Turn your day online into a private receipt. Explore browsing personalities, Weekly Wrapped and shareable prints for desktop Chrome.',
  ],
  [
    '/privacy',
    'Privacy policy',
    'How the InternetReceipt extension handles browsing activity, local storage, sharing and deletion.',
  ],
  [
    '/support',
    'Support',
    'Get help with InternetReceipt, from toolbar setup and time estimates to private sharing and Focus sessions.',
  ],
  ['/404', 'Page missing', 'This page could not be found.'],
]) {
  let html = template
    .replace(
      /<title>.*?<\/title>/,
      `<title>${title} | InternetReceipt</title>
  <meta name="description" content="${description}">
  <meta property="og:title" content="${title} | InternetReceipt">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:image" content="${social}">
  ${path === '/404' ? '' : `<link rel="canonical" href="${new URL(path, site).href}">
  <meta property="og:url" content="${new URL(path, site).href}">`}
  <meta name="twitter:card" content="summary_large_image">`,
    )
    .replace(
      '<div id="root"></div>',
      () => `<div id="root">${renderToString(createElement(App, { path }))}</div>`,
    )
  if (path !== '/') html = html.replace(/<script type="module"[^>]*><\/script>/g, '')
  await writeFile('dist' + (path === '/' ? '/index' : path) + '.html', html)
}
