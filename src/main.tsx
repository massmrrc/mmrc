import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

let currentVersion: string | null = null;

async function checkForUpdates() {
  try {
    const response = await fetch('/version.json?t=' + Date.now());
    const data = await response.json();

    if (!currentVersion) {
      currentVersion = data.version;
      return;
    }

    if (currentVersion !== data.version) {
      if (confirm('A new version is available. Reload to update?')) {
        window.location.reload();
      }
    }
  } catch (error) {
    // Ignore errors
  }
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((registration) => {
      registration.update();

      setInterval(() => {
        registration.update();
        checkForUpdates();
      }, 60000);
    }).catch(() => {});

    checkForUpdates();
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
