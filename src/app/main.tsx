import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/300-italic.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/montserrat/300.css';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/500.css';
import { hydrateRoot } from 'react-dom/client';
import { StrictMode } from 'react';
import { App } from './App';
import { initQuality } from './quality';
import '../styles/index.scss';

initQuality();

const root = document.getElementById('root');
if (!root) {
  throw new Error('Elemento #root ausente.');
}
hydrateRoot(
  root,
  <StrictMode>
    <App />
  </StrictMode>,
);
