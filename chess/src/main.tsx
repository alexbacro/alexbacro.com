import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../../site/theme.css' // shared site tokens + fonts (see CLAUDE.md)
import './theme.css'
import './app.css'
import App from './App.tsx'
import { installSound } from './lib/sound'

installSound()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
