// [TechGuild Update: 30-09-2026] CSS load order: Bootstrap first so app styles win without repaint flash (no visual change).
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
// Vendor CSS first so app styles always win the cascade without a
// post-paint override flash.
import "bootstrap/dist/css/bootstrap.min.css";
import './styles/tokens.css'
import './index.css'
import './styles/extracted.css'
import { applyDesignTokens } from '@/constants'
import App from './App.jsx'

applyDesignTokens();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
