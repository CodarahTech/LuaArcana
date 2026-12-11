import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { ProgressSpec, SectionAdapter, SectionProgressEvent } from '../../hooks/sectionRegistry';
import { useSectionAdapter } from '../../hooks/useSectionAdapter';
import { setupManifestoMotion } from './manifestoMotion';
import styles from './Manifesto.module.scss';

const steps: ProgressSpec['ids'] = ['manifesto-intro', 'manifesto-1', 'manifesto-2', 'manifesto-3', 'manifesto-4'];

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

function revealedWordCount(progress: SectionProgressEvent | undefined) {
  if (!progress) {
    return words.length;
  }
  const stage = Math.max(0, steps.indexOf(progress.progress.step));
  return Math.ceil(words.length * stage / (steps.length - 1));
}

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
  const [progress, setProgress] = useState<SectionProgressEvent>();
  const adapter = useMemo<SectionAdapter>(() => ({
    id: 'manifesto',
    progress: { kind: 'steps', ids: steps },
    onProgress: setProgress,
  }), []);
  const { visible } = useSectionAdapter(adapter);
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useManifestoAtmosphere(rootRef, canvasRef, visible);
  const revealed = revealedWordCount(progress);

  return (
    <section
      id="manifesto"
      ref={rootRef}
      className={styles.manifesto}
      data-section-drag
      aria-labelledby="manifesto-titulo"
    >
      <canvas ref={canvasRef} className={styles.ash} aria-hidden="true" />
      <div className={styles.inner}>
        <h2 id="manifesto-titulo" className={styles['sr-only']}>
          Manifesto
        </h2>
        <p
          className={styles.text}
          data-manifesto-step={progress?.progress.step}
          data-manifesto-animate={progress?.phase === 'commit'}
        >
          {words.map(({ key, content, suffix }, index) => (
            <span key={key} className={styles.word} data-manifesto-word={index < revealed}>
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
