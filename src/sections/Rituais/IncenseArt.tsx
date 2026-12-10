import { useRef } from 'react';
import type { RitualProduct } from '../../data/fases';
import { useThreeHost } from '../../hooks/useThreeHost';
import type { LoadScene } from '../../three/hostTypes';
import styles from './Rituais.module.scss';

const photos = import.meta.glob<string>(
  '../../assets/generated/catalogo/{salvia-e-roma,laranja-e-cravo,rosas-e-sandalo,turmalina-negra}.{avif,webp}',
  { eager: true, import: 'default', query: '?url' },
);

const loadScene: LoadScene = async () =>
  (await import('../../three/incenso/createRitualScene')).createRitualScene;

export function IncenseArt({ product }: { readonly product: RitualProduct }) {
  const host = useRef<HTMLDivElement>(null);
  useThreeHost(host, { load: loadScene });
  let observedHost;
  if (typeof IntersectionObserver === 'function' && typeof ResizeObserver === 'function') {
    observedHost = host;
  }
  const { arquivos, dimensoes, slug } = product;
  const path = '../../assets/generated/catalogo/';

  return (
    <div className={styles['card-art']} aria-hidden="true">
      <picture className={styles['card-photo']}>
        <source type="image/avif" srcSet={photos[path + arquivos.avif]} />
        <img
          src={photos[path + arquivos.webp]}
          alt=""
          width={dimensoes.largura}
          height={dimensoes.altura}
          loading="lazy"
          decoding="async"
        />
      </picture>
      <div
        ref={observedHost}
        data-incense-host
        data-product={slug}
        className={styles['card-scene']}
      />
    </div>
  );
}
