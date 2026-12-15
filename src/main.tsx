import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './styles/play.css';
import './styles/experience.css';
import './styles/osahitz.css';
import './styles/centres.css';

createRoot(document.getElementById('root')!).render(<App />);

if (import.meta.env.PROD && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration is progressive and optional.
    });
  });
}
