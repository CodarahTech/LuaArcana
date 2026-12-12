import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { setupManifestoMotion } from './manifestoMotion';
import styles from './Manifesto.module.scss';

const quote: readonly { text: string; emphatic?: true; suffix?: string }[] = [
  { text: 'Cada fumaça carrega' },
  { text: 'uma intenção', emphatic: true, suffix: '.' },
  { text: 'Na Lua Arcana, cada incenso nasce para acompanhar um ciclo:' },
  { text: 'o da lua', emphatic: true, suffix: ',' },
  { text: 'o seu, o da casa.' },
];

const words = quote.flatMap(({ text, emphatic, suffix = '' }, part) =>
  text.split(' ').map((word, index, group) => {
    let content: ReactNode = word;
    if (emphatic) {
      content = <em>{word}</em>;
    }
    return {
      key: `${part}-${index}`,
      content,
      suffix: index === group.length - 1 && suffix || '',
    };
  }),
);

function useManifestoAtmosphere(
  rootRef: RefObject<HTMLElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  visible: boolean,
) {
  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!visible || !root || !canvas) {
      return;
    }

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let stop: (() => void) | undefined;
    const syncMotion = () => {
      stop?.();
      stop = undefined;
      if (!preference.matches) {
        stop = setupManifestoMotion(root, canvas);
      }
    };

    syncMotion();
    preference.addEventListener('change', syncMotion);
    return () => {
      preference.removeEventListener('change', syncMotion);
      stop?.();
    };
  }, [rootRef, canvasRef, visible]);
}

export function Manifesto() {
  const [progress, setProgress] = useState(1);
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useManifestoAtmosphere(rootRef, canvasRef, true);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) {return;}
    const update = () => {
      const distance = Math.max(1, root.offsetHeight - window.innerHeight);
      setProgress(Math.max(0, Math.min(1, -root.getBoundingClientRect().top / distance)));
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <section
      id="manifesto"
      ref={rootRef}
      className={styles.manifesto}
      aria-labelledby="manifesto-titulo"
    >
      <canvas ref={canvasRef} className={styles.ash} aria-hidden="true" />
      <div className={styles.inner}>
        <h2 id="manifesto-titulo" className={styles['sr-only']}>
          Manifesto
        </h2>
        <p
          className={styles.text}
        >
          {words.map(({ key, content, suffix }, index) => (
            <span key={key} className={styles.word} style={{ opacity: Math.max(0.15, Math.min(1,
              (progress * words.length - index) * 0.85 + 0.15)) }}>
              {content}{suffix}{' '}
            </span>
          ))}
        </p>
        <div className={styles.stats}>
          <div>
            <strong data-stat-to="4">4</strong>
            <span>fases, quatro rituais</span>
          </div>
          <div>
            <strong data-stat-to="28">28</strong>
            <span>dias de um ciclo lunar</span>
          </div>
          <div>
            <strong data-stat-to="100" data-suffix="%">
              100%
            </strong>
            <span>feito à mão, com calma</span>
          </div>
        </div>
      </div>
    </section>
  );
}
