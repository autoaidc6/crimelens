import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress benign Vite WebSocket / HMR connection errors in sandboxed environments
if (typeof window !== 'undefined') {
  const isBenignError = (msg: string) => {
    return msg.includes('WebSocket') || msg.includes('vite') || msg.includes('HMR') || msg.includes('Outdated Optimize Dep');
  };

  window.addEventListener('unhandledrejection', (event) => {
    const errorMsg = event.reason?.message || String(event.reason);
    if (isBenignError(errorMsg)) {
      event.preventDefault();
      console.warn('Suppressed benign sandbox HMR/WebSocket rejection:', errorMsg);
    }
  });

  window.addEventListener('error', (event) => {
    const errorMsg = event.message || '';
    if (isBenignError(errorMsg)) {
      event.preventDefault();
      console.warn('Suppressed benign sandbox HMR/WebSocket error:', errorMsg);
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

