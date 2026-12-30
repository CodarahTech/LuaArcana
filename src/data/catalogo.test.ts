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
  it('preserva 52 produtos únicos e a distribuição das coleções', () => {
    expect(catalogo).toHaveLength(52);
    expect(new Set(catalogo.map((item) => item.slug)).size).toBe(52);
    expect(Object.keys(fotosCatalogo)).toHaveLength(52);
    expect(contar((item) => item.colecao)).toEqual({
      'Incensos Lua Arcana': 10,
      'Incensos Naturais Artesanais': 14,
      'Palo Santo': 2,
      'Incensários e Castiçais': 16,
      'Tarots e Baralhos': 8,
      Cristais: 2,
    });
  });

  it('põe os pires novos depois do Mandala Preta e o dragão entre os incensários', () => {
    const slugs = catalogo.map((item) => item.slug);
    const inicio = slugs.indexOf('prato-mandala-preto-dourado');
    expect(slugs.slice(inicio, inicio + 5)).toEqual([
      'prato-mandala-preto-dourado',
      'prato-yin-yang',
      'prato-buda',
      'prato-mandala-dourada',
      'escultura-dragao',
    ]);
    const dragao = catalogo.find((item) => item.slug === 'escultura-dragao');
    expect(dragao?.colecao).toBe('Incensários e Castiçais');
    expect(dragao?.categoria).toBe('incensario');
    expect(catalogo.filter((item) => item.colecao === 'Cristais').map((item) => item.slug)).toEqual(
      ['crisocola', 'bastao-com-pedras'],
    );
  });

  it('mantém os 18 incensos na frente, na mesma ordem e todos a R$ 18,00', () => {
    const incensos = catalogo.slice(0, 18);
    expect(incensos.map((item) => item.slug)).toEqual(INCENSOS_ORIGINAIS);
    expect(incensos.every((item) => item.categoria === 'incenso')).toBe(true);
    expect(catalogo.filter((item) => item.categoria === 'incenso')).toHaveLength(24);
    expect(incensos.every((item) => item.preco === 'R$ 18,00' && item.precoCentavos === 1800)).toBe(
      true,
    );
    for (const item of incensos.filter(({ colecao }) => colecao === 'Incensos Lua Arcana')) {
      const texto = new URL(item.whatsappUrl).searchParams.get('text');
      expect(texto).toBe(`Olá! Tenho interesse em ${item.nome} — Incensos Lua Arcana — R$ 18,00.`);
    }
    expect(incensos.filter((item) => item.cores?.status === 'a confirmar')).toHaveLength(8);
  });

  it('cadastra os seis Sagrada Madre com foto, preço, quantidade e disponibilidade', () => {
    const novos = catalogo.filter((item) => item.slug.startsWith('sagrada-madre-'));
    expect(novos.map((item) => item.unidades)).toEqual([9, 9, 9, 9, 9, 10]);
    for (const item of novos) {
      expect(item).toMatchObject({
        colecao: 'Incensos Naturais Artesanais',
        precoCentavos: 3800,
        emEstoque: true,
        foto: item.slug + '.jpg',
      });
      expect(fotosCatalogo).toHaveProperty(item.slug);
    }
    expect(
      catalogo
        .slice(0, 18)
        .filter((item) => item.emEstoque)
        .map((item) => item.slug),
    ).toEqual(['turmalina-negra', 'sandalo-para-acalmar', 'rosas-e-sandalo', 'pera-e-fresia']);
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
    expect(erroCatalogo()).toEqual({
      status: 'erro',
      mensagem: 'Não foi possível carregar o catálogo.',
    });
  });
});
