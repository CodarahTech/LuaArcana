import { describe, expect, it } from 'vitest';
import { catalogo, erroCatalogo, fotosCatalogo } from './catalogo.js';

describe('catálogo', () => {
  it('preserva 18 produtos únicos e a distribuição de preços', () => {
    expect(catalogo).toHaveLength(18);
    expect(new Set(catalogo.map((item) => item.slug)).size).toBe(18);
    expect(catalogo.filter((item) => item.precoCentavos === 1500)).toHaveLength(10);
    expect(catalogo.filter((item) => item.precoCentavos === 1800)).toHaveLength(8);
    expect(catalogo.filter((item) => item.cores.status === 'a confirmar')).toHaveLength(8);
    expect(Object.keys(fotosCatalogo)).toHaveLength(18);
  });

  it('identifica cada produto na mensagem de WhatsApp', () => {
    for (const item of catalogo) {
      const url = new URL(item.whatsappUrl);
      expect(url.origin + url.pathname).toBe('https://wa.me/556892627164');
      expect(url.searchParams.get('text')).toContain(item.nome);
      expect(url.searchParams.get('text')).toContain(item.colecao);
      expect(url.searchParams.get('text')).toContain(item.preco);
    }
  });

  it('fornece estado de erro para a interface', () => {
    expect(erroCatalogo()).toEqual({ status: 'erro', mensagem: 'Não foi possível carregar o catálogo.' });
  });
});
