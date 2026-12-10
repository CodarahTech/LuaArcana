import { catalogo } from './catalogo.js';

export type RitualProduct = (typeof catalogo)[number];

export interface FaseRitual {
  readonly id: 'nova' | 'crescente' | 'cheia' | 'minguante';
  readonly nome: string;
  readonly fase: number;
  readonly intencao: string;
  readonly texto: string;
  readonly ritual: string;
  readonly incenso: RitualProduct;
}

function produto(slug: string): RitualProduct {
  const registro = catalogo.find((item) => item.slug === slug);
  if (!registro) {
    throw new Error('SKU de Rituais indisponível: ' + slug);
  }
  return registro;
}

// Pareamentos propostos pelo Maestro, pendentes de aprovação do cliente.
export const fases: readonly FaseRitual[] = [
  {
    id: 'nova',
    nome: 'Lua Nova',
    fase: 0.0,
    intencao: 'Começos',
    texto: 'O céu escuro é terra fértil. Escreva o que deseja plantar e acenda em silêncio.',
    ritual: 'Escreva 3 intenções · acenda · guarde o papel',
    incenso: produto('salvia-e-roma'),
  },
  {
    id: 'crescente',
    nome: 'Crescente',
    fase: 0.25,
    intencao: 'Expansão',
    texto: 'O que foi plantado ganha força. Mova o corpo, abra a janela, deixe a fumaça subir.',
    ritual: 'Uma ação pequena por dia · incenso pela manhã',
    incenso: produto('laranja-e-cravo'),
  },
  {
    id: 'cheia',
    nome: 'Lua Cheia',
    fase: 0.5,
    intencao: 'Gratidão',
    texto: 'Tudo fica visível. Agradeça o que floresceu e deixe a luz entrar pela casa toda.',
    ritual: 'Lista de gratidão · cristais na janela · acenda',
    incenso: produto('rosas-e-sandalo'),
  },
  {
    id: 'minguante',
    nome: 'Minguante',
    fase: 0.75,
    intencao: 'Limpeza',
    texto: 'Hora de soltar. A fumaça leva o que pesa: hábitos, palavras, cantos esquecidos.',
    ritual: 'Defume os cantos · abra as portas · deixe ir',
    incenso: produto('turmalina-negra'),
  },
];
