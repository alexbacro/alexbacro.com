import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../../site/theme.css' // shared site tokens + fonts (see CLAUDE.md)
import '../../site/home-name.js' // shared <home-name> element: "Alex Bacro" link home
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
