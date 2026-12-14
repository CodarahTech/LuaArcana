import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { type Quality, useQuality } from '../../app/quality';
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
  textRef: RefObject<HTMLParagraphElement | null>,
  quality: Quality,
) {
  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const text = textRef.current;
    if (!root || !canvas || !text) {
      return;
    }

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let stop: (() => void) | undefined;
    const syncMotion = () => {
      stop?.();
      stop = undefined;
      if (!preference.matches && quality !== 'baixo') {
        stop = setupManifestoMotion(root, canvas, text, quality);
      }
    };

    syncMotion();
    preference.addEventListener('change', syncMotion);
    return () => {
      preference.removeEventListener('change', syncMotion);
      stop?.();
    };
  }, [rootRef, canvasRef, textRef, quality]);
}

export function Manifesto() {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const quality = useQuality();
  useManifestoAtmosphere(rootRef, canvasRef, textRef, quality);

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
        <p ref={textRef} className={styles.text}>
          {words.map(({ key, content, suffix }) => (
            <span key={key} className={styles.word}>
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
