import { createRoot, hydrateRoot } from 'react-dom/client'
import { entryPoint, readCampaign } from './campaign'
import { parseCharacterId } from './quiz'
import { App } from './App'
import { initMobileAudio } from './sound'

initMobileAudio()

const root = document.getElementById('root')!
const normalized = location.pathname.replace(/\/$/, '') || '/'
// Keep browser-level copy/share safe too. The first HTTP request still reaches the host.
if (location.search) {
  const input = new URLSearchParams(location.search)
  const safe = new URLSearchParams(readCampaign(input))
  const key = normalized === '/get' ? 'guess' : normalized === '/personality' ? 'from' : null
  if (key && input.getAll(key).length === 1) {
    const id = parseCharacterId(input.get(key))
    if (id) safe.set(key, id)
  }
  const source = entryPoint(input)
  if (normalized === '/get' && source !== 'direct') safe.set('src', source)
  const url = new URL(location.href)
  url.search = safe.toString()
  if (url.href !== location.href) history.replaceState(history.state, '', url.href)
}

const page = <App path={normalized} />
if (root.hasChildNodes() && ['/', '/get', '/personality', '/privacy', '/support'].includes(normalized)) {
  hydrateRoot(root, page)
} else {
  createRoot(root).render(page)
}
