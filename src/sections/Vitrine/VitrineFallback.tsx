import { erroCatalogo } from '../../data/catalogo.js';
import { CATALOGO_GERAL_URL } from './vitrineCatalog';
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
            Você ainda pode consultar os aromas disponíveis diretamente pelo nosso catálogo no
            WhatsApp.
          </p>
          <a
            className={styles.cta}
            href={CATALOGO_GERAL_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon />
            <span>Ver catálogo no WhatsApp</span>
          </a>
        </div>
      </div>
    </section>
  );
}
