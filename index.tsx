
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Register Service Worker for offline-resilient cultural learning modules
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('OoduaVerse Service Worker registered successfully with scope: ', registration.scope);
      })
      .catch((err) => {
        console.error('OoduaVerse Service Worker registration failed: ', err);
      });
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
