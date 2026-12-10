import '@fontsource/montserrat/latin-400.css';
import '@fontsource/cormorant-garamond/latin-400.css';
import { hydrateRoot } from 'react-dom/client';
import { StrictMode } from 'react';
import { App } from './App';
import '../styles/index.scss';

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
