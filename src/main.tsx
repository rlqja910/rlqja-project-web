import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { YoutubeAudioPage } from './views/YoutubeAudioPage.tsx'

const LegacyApp = lazy(() => import('./App.tsx'))

const isLegacyMode =
  new URLSearchParams(window.location.search).get('legacy') === 'korekore'

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isLegacyMode ? (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#07070b] text-zinc-400 flex items-center justify-center text-sm">
            Loading...
          </div>
        }
      >
        <LegacyApp />
      </Suspense>
    ) : (
      <YoutubeAudioPage />
    )}
  </StrictMode>,
)
