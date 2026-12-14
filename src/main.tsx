import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './app/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Exposed for demo debugging / automated walkthroughs
import { useStore } from './store/store';
(window as unknown as { qqStore: typeof useStore }).qqStore = useStore;
