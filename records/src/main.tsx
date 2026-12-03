import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../../site/theme.css'
import '../../site/home-name.js'
import './styles.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
