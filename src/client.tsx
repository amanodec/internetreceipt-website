import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'

const root = document.getElementById('root')!
const page = <App path={location.pathname.replace(/\/$/, '') || '/'} />
if (root.hasChildNodes() && location.pathname === '/') hydrateRoot(root, page)
else createRoot(root).render(page)
