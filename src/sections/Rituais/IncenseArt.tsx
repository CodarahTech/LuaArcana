import type { RitualProduct } from '../../data/fases';
import styles from './Rituais.module.scss';

const photos = import.meta.glob<string>(
  '../../assets/generated/catalogo/{salvia-e-roma,laranja-e-cravo,rosas-e-sandalo,turmalina-negra}.{avif,webp}',
  { eager: true, import: 'default', query: '?url' },
);

export function IncenseArt({ product }: { readonly product: RitualProduct }) {
  const { arquivos, dimensoes } = product;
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
    </div>
  );
}
