import { describe, expect, it } from 'vitest';
import { catalogo, erroCatalogo, fotosCatalogo } from './catalogo.js';

const INCENSOS_ORIGINAIS = [
  'baunilha-black',
  'patchouli-e-ylang-ylang',
  'laranja-e-cravo',
  'laranja-pimenta',
  'gardenia',
  'sandalo',
  'noite-mistica',
  'palo-santo',
  'rosas',
  'turmalina-negra',
  'mil-flores',
  'figo-e-magnolia',
  'cha-verde-e-jasmim',
  'sete-ervas',
  'sandalo-para-acalmar',
  'salvia-e-roma',
  'rosas-e-sandalo',
  'pera-e-fresia',
];

function contar(chave: (item: (typeof catalogo)[number]) => string) {
  const total: Record<string, number> = {};
  for (const item of catalogo) {
    total[chave(item)] = (total[chave(item)] ?? 0) + 1;
  }
  return total;
}

describe('catálogo', () => {
  it('preserva 43 produtos únicos e a distribuição das coleções', () => {
    expect(catalogo).toHaveLength(43);
    expect(new Set(catalogo.map((item) => item.slug)).size).toBe(43);
    expect(Object.keys(fotosCatalogo)).toHaveLength(43);
    expect(contar((item) => item.colecao)).toEqual({
      'Incensos Lua Arcana': 10,
      'Incensos Naturais Artesanais': 8,
      'Palo Santo': 2,
      'Incensários e Castiçais': 12,
      'Tarots e Baralhos': 8,
      'Cristais e Esculturas': 3,
    });
  });

  it('mantém os 18 incensos na frente, na mesma ordem e com os mesmos preços', () => {
    const incensos = catalogo.slice(0, 18);
    expect(incensos.map((item) => item.slug)).toEqual(INCENSOS_ORIGINAIS);
    expect(incensos.every((item) => item.categoria === 'incenso')).toBe(true);
    expect(catalogo.filter((item) => item.categoria === 'incenso')).toHaveLength(18);
    expect(incensos.filter((item) => item.precoCentavos === 1500)).toHaveLength(10);
    expect(incensos.filter((item) => item.precoCentavos === 1800)).toHaveLength(8);
    expect(incensos.filter((item) => item.cores?.status === 'a confirmar')).toHaveLength(8);
  });

  it('só leva cores para incensos e não publica notas internas', () => {
    for (const item of catalogo) {
      expect('cores' in item).toBe(item.categoria === 'incenso');
      expect(item).not.toHaveProperty('origemTexto');
      expect(item).not.toHaveProperty('aConfirmar');
    }
  });

  it('trata "Sob consulta" sem preço em centavos', () => {
    const sobConsulta = catalogo.filter((item) => item.preco === 'Sob consulta');
    expect(sobConsulta.length).toBeGreaterThan(0);
    for (const item of sobConsulta) {
      expect(item.precoCentavos).toBeNull();
      const texto = new URL(item.whatsappUrl).searchParams.get('text') ?? '';
      expect(texto).toBe(`Olá! Tenho interesse em ${item.nome} — ${item.colecao}.`);
      expect(texto).not.toContain('R$');
      expect(texto).not.toContain('Sob consulta');
    }
    const comPreco = catalogo.find((item) => item.slug === 'castical-anjo');
    expect(comPreco?.precoCentavos).toBe(13000);
    expect(catalogo.find((item) => item.slug === 'palo-santo-natural')?.precoCentavos).toBe(2000);
  });

  it('identifica cada produto na mensagem de WhatsApp', () => {
    for (const item of catalogo) {
      const url = new URL(item.whatsappUrl);
      expect(url.origin + url.pathname).toBe('https://wa.me/556892627164');
      expect(url.searchParams.get('text')).toContain(item.nome);
      expect(url.searchParams.get('text')).toContain(item.colecao);
      if (item.precoCentavos !== null) {
        expect(url.searchParams.get('text')).toContain(item.preco);
      }
    }
  });

  it('fornece estado de erro para a interface', () => {
    expect(erroCatalogo()).toEqual({ status: 'erro', mensagem: 'Não foi possível carregar o catálogo.' });
  });
});
