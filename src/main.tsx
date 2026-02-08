import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

console.log("Main.tsx executing...");
window.onerror = (msg, _url, _line, _col, error) => {
  const errorMsg = error instanceof Error ? error.message : String(msg);
  // Safe fallback if document body exists
  if (document.body) {
    console.error("Global Error:", errorMsg, error);
  }
};

try {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
  console.log("React render called");
} catch (e) {
  console.error("React render crashed:", e);
}
