import { createRoot } from 'react-dom/client'
import { BrowserChecks } from './browser-check'

// Keep the application root outside the component's Fast Refresh boundary.
// Rebuilding shared contracts can refresh BrowserChecks while a run is open;
// disposing/remounting a root in that component module races React Refresh.
createRoot(document.getElementById('root')!).render(<BrowserChecks />)
