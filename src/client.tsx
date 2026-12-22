import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'

const root = document.getElementById('root')!
const normalized = location.pathname.replace(/\/$/, '') || '/'
const page = <App path={normalized} />
if (root.hasChildNodes() && (normalized === '/' || normalized === '/get' || normalized === '/personality')) {
  hydrateRoot(root, page)
} else {
  createRoot(root).render(page)
}
