import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/playfair-display/wght-italic.css';
import '@fontsource-variable/dm-sans/wght.css';
import './styles/tokens.css';
import './styles/global.css';
import './styles/hero.css';
import './styles/sections.css';
import './styles/pages.css';
import App from './app/App';

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// só em desenvolvimento: permite inspecionar timelines no painel de pré-visualização
if (import.meta.env.DEV) import('gsap').then(({ default: gsap }) => { (window as unknown as { gsap: typeof gsap }).gsap = gsap; });
