import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import DeviceFrame from './components/DeviceFrame'

// Pilih tampilan:
//   http://localhost:5173/            → aplikasi di dalam bingkai laptop (seperti mockup Figma)
//   http://localhost:5173/?mode=app   → aplikasi layar penuh
// Aplikasi di dalam bingkai dimuat lewat iframe. Di dalam iframe selalu mode aplikasi,
// supaya bingkai tidak muncul bertumpuk.
const inIframe = window.self !== window.top
const isAppMode = inIframe || new URLSearchParams(window.location.search).get('mode') === 'app'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAppMode ? (
      <BrowserRouter>
        <App />
      </BrowserRouter>
    ) : (
      <DeviceFrame />
    )}
  </StrictMode>,
)
