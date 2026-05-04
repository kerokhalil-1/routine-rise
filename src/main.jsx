import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

// Polyfill window.storage using localStorage for local dev
window.storage = {
  get: async (key) => {
    const value = localStorage.getItem(key)
    if (value === null) throw new Error('Not found')
    return { value }
  },
  set: async (key, value) => {
    localStorage.setItem(key, value)
  },
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
