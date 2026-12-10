import { erroCatalogo } from '../../data/catalogo.js';
import { CATALOGO_GERAL_URL, type ProdutoVitrine } from './vitrineCatalog';
import { WhatsAppIcon } from './VitrineParts';
import styles from './Vitrine.module.scss';

export function VitrineErro() {
  const estado = erroCatalogo();
  let mensagem = 'Não foi possível carregar o catálogo.';
  if (estado.status === 'erro') {
    mensagem = estado.mensagem;
  }
  return (
    <section id="produtos" className={styles['vitrine-erro']} aria-labelledby="produtos-titulo">
      <div className={styles['error-inner']}>
        <h2 id="produtos-titulo" className={styles.title}>
          Incensos para cada <em>intenção.</em>
        </h2>
        <div className={styles['error-box']} role="alert">
          <p className={styles['error-title']}>{mensagem}</p>
          <p className={styles['error-hint']}>
            Você ainda pode consultar os aromas disponíveis diretamente pelo nosso catálogo no WhatsApp.
          </p>
          <a className={styles.cta} href={CATALOGO_GERAL_URL} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon />
            <span>Ver catálogo no WhatsApp</span>
          </a>
        </div>
      </div>
    </section>
  );
}

export function AccessibleCatalogList({
  itens,
  onFocusItem,
}: {
  readonly itens: readonly ProdutoVitrine[];
  readonly onFocusItem: (index: number) => void;
}) {
  return (
    <nav className={styles['a11y-catalog']} aria-label="Catálogo completo por teclado">
      <ul className={styles['a11y-list']}>
        {itens.map((item, index) => (
          <li key={item.slug} className={styles['a11y-item']}>
            <article data-slug={item.slug}>
              <button
                type="button"
                className={styles['a11y-focus-btn']}
                onClick={() => onFocusItem(index)}
              >
                Ver {item.nome} ({item.colecao}, {item.preco})
              </button>
              <a
                className={styles['a11y-wa-link']}
                href={item.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Pedir ${item.nome} (${item.linha}, ${item.preco}) no WhatsApp`}
              >
                Pedir {item.nome} no WhatsApp
              </a>
            </article>
          </li>
        ))}
      </ul>
    </nav>
  );
}
