// Firebase side-effects must initialize before anything else.
// This import is the ONLY place src/firebase/app.ts should be imported.
import './firebase/app'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
