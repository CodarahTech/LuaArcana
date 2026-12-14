import { useEffect, useId, useRef, useState, useSyncExternalStore, type FocusEvent, type KeyboardEvent } from 'react';
import {
  getQualityMode, setManualQuality, subscribeQualityMode, useQuality, type Quality,
} from './quality';
import styles from './QualityToggle.module.scss';

const options = [
  { value: 'alto', label: 'Alta' },
  { value: 'medio', label: 'Média' },
  { value: 'baixo', label: 'Leve' },
] as const satisfies readonly { value: Quality; label: string }[];

function radioOffset(key: string): number {
  if (key === 'ArrowRight' || key === 'ArrowDown') { return 1; }
  if (key === 'ArrowLeft' || key === 'ArrowUp') { return -1; }
  return 0;
}

export function QualityToggle() {
  const quality = useQuality();
  const mode = useSyncExternalStore(subscribeQualityMode, getQualityMode, () => 'auto');
  const label = options.find(option => option.value === quality)?.label;
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);

  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) { panel.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus(); }
  }, [open]);

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); }
  }

  function onEscape(event: KeyboardEvent<HTMLButtonElement>) {
    if (!open || event.key !== 'Escape') { return; }
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
    trigger.current?.focus();
  }

  function onRadioKey(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    onEscape(event);
    const offset = radioOffset(event.key);
    if (offset === 0) { return; }
    const index = (currentIndex + offset + options.length) % options.length;
    const next = options[index];
    if (!next) { return; }
    event.preventDefault();
    setManualQuality(next.value);
    panel.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[index]?.focus();
  }

  return (
    <div className={styles.control} onBlur={onBlur}>
      <button
        type="button"
        ref={trigger}
        className={styles.trigger}
        aria-label={'Qualidade visual: ' + label}
        aria-controls={id}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onKeyDown={onEscape}
      >
        {label}
        <span aria-hidden="true" className={styles.caret} />
      </button>
      <div className={styles.panel} id={id} hidden={!open} ref={panel}>
        <div role="radiogroup" aria-label="Qualidade visual" className={styles.options}>
          {options.map((option, index) => {
            const active = quality === option.value;
            let tabIndex = -1;
            if (active) { tabIndex = 0; }
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={tabIndex}
                onClick={() => setManualQuality(option.value)}
                onKeyDown={event => onRadioKey(event, index)}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <button type="button" aria-pressed={mode === 'auto'} onClick={() => setManualQuality(null)} onKeyDown={onEscape}>
          Automático
        </button>
      </div>
    </div>
  );
}
