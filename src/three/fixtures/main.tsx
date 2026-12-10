import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useThreeHost } from '../../hooks/useThreeHost';

async function load() {
  const { createReferenceScene } = await import('./referenceScene');
  return createReferenceScene;
}

function Reference() {
  const host = useRef<HTMLDivElement>(null);
  useThreeHost(host, { load, allowTierOverride: true });
  return (
    <div style={{ position: 'relative', width: 480, maxWidth: '100%', height: 300 }}>
      <svg width="100%" height="100%" viewBox="0 0 480 300" aria-label="Vareta de incenso">
        <path d="M195 245L285 55" stroke="#a36c41" strokeWidth="7" />
        <path d="M177 280L195 245" stroke="#d8b983" strokeWidth="3" />
      </svg>
      <div ref={host} style={{ position: 'absolute', inset: 0, background: '#fff0' }} />
    </div>
  );
}

function Fixture() {
  const [mounted, setMounted] = useState(true);
  if (!mounted) {
    return (
      <button type="button" onClick={() => setMounted(true)}>
        Montar cena
      </button>
    );
  }
  return (
    <main>
      <h1>Baunilha Black</h1>
      <button type="button" onClick={() => setMounted(false)}>
        Desmontar cena
      </button>
      <Reference />
    </main>
  );
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Fixture />
    </StrictMode>,
  );
}
