// src/main.jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

// PWA service worker registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      // vite-plugin-pwa handles SW registration automatically via `registerType: 'autoUpdate'`
      // The below is optional manual registration for update prompts
      const { registerSW } = await import('virtual:pwa-register')
      registerSW({
        onNeedRefresh() {
          // Could show a toast/banner here to notify user of update
          console.log('[PWA] New content available, will refresh...')
        },
        onOfflineReady() {
          console.log('[PWA] App is ready to work offline.')
        },
      })
    } catch (e) {
      // vite-plugin-pwa not yet configured — skip in dev
    }
  })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
