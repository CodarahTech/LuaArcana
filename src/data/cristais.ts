import { catalogo } from './catalogo.js';

export type FormaCristal = 'ponta' | 'octaedro' | 'bruto' | 'rolado' | 'bastao';
const incensos = {
  lavanda: 'Lavanda',
  'palo-santo': 'Palo Santo',
  'salvia-branca': 'Sálvia Branca',
  olibano: 'Olíbano',
  arruda: 'Arruda',
  mirra: 'Mirra',
} as const;
type Incenso = keyof typeof incensos;
interface Combinacao {
  readonly titulo: string;
  readonly texto: string;
  readonly incenso: Incenso;
}
export interface Cristal {
  readonly n: number;
  readonly simbolo: string;
  readonly nome: string;
  readonly energia: string;
  readonly cor: string;
  readonly forma: FormaCristal;
  readonly dureza: number;
  readonly chakra: string;
  readonly incenso: Incenso;
}

export function incensoDoCristal(id: Incenso) {
  return { nome: incensos[id], produto: catalogo.find((produto) => produto.slug === id) };
}

/**
 * Tabela periódica mística dos cristais.
 * forma: 'ponta' | 'octaedro' | 'bruto' | 'rolado' | 'bastao' (geometria do cristal 3D)
 * dureza: escala de Mohs (aparece como "massa" no bloco, como numa tabela periódica)
 */
export const cristais: readonly Cristal[] = [
  {
    n: 1,
    simbolo: 'Am',
    nome: 'Ametista',
    energia: 'intuição · sono · proteção',
    cor: '#8C6BC8',
    forma: 'ponta',
    dureza: 7,
    chakra: 'Coroa',
    incenso: 'lavanda',
  },
  {
    n: 2,
    simbolo: 'Qr',
    nome: 'Quartzo Rosa',
    energia: 'amor-próprio · ternura',
    cor: '#E8AFC0',
    forma: 'rolado',
    dureza: 7,
    chakra: 'Coração',
    incenso: 'palo-santo',
  },
  {
    n: 3,
    simbolo: 'Qt',
    nome: 'Quartzo Transparente',
    energia: 'clareza · amplificação',
    cor: '#E6EEF7',
    forma: 'ponta',
    dureza: 7,
    chakra: 'Todos',
    incenso: 'salvia-branca',
  },
  {
    n: 4,
    simbolo: 'Ci',
    nome: 'Citrino',
    energia: 'prosperidade · alegria',
    cor: '#E8B45C',
    forma: 'ponta',
    dureza: 7,
    chakra: 'Plexo solar',
    incenso: 'olibano',
  },
  {
    n: 5,
    simbolo: 'Ob',
    nome: 'Obsidiana',
    energia: 'proteção · aterramento',
    cor: '#2A2730',
    forma: 'bruto',
    dureza: 5.5,
    chakra: 'Raiz',
    incenso: 'arruda',
  },
  {
    n: 6,
    simbolo: 'Se',
    nome: 'Selenita',
    energia: 'limpeza · luz lunar',
    cor: '#F2F0EA',
    forma: 'bastao',
    dureza: 2,
    chakra: 'Coroa',
    incenso: 'olibano',
  },
  {
    n: 7,
    simbolo: 'Lp',
    nome: 'Lápis-lazúli',
    energia: 'verdade · expressão',
    cor: '#2F4FA8',
    forma: 'rolado',
    dureza: 5.5,
    chakra: 'Garganta',
    incenso: 'mirra',
  },
  {
    n: 8,
    simbolo: 'Pl',
    nome: 'Pedra da Lua',
    energia: 'ciclos · feminino · sonhos',
    cor: '#CFD8E6',
    forma: 'rolado',
    dureza: 6,
    chakra: 'Sacral',
    incenso: 'lavanda',
  },
  {
    n: 9,
    simbolo: 'Tn',
    nome: 'Turmalina Negra',
    energia: 'escudo · limpeza',
    cor: '#1C1D22',
    forma: 'bastao',
    dureza: 7.5,
    chakra: 'Raiz',
    incenso: 'arruda',
  },
  {
    n: 10,
    simbolo: 'Fl',
    nome: 'Fluorita',
    energia: 'foco · ordem mental',
    cor: '#7FC4B4',
    forma: 'octaedro',
    dureza: 4,
    chakra: 'Terceiro olho',
    incenso: 'salvia-branca',
  },
  {
    n: 11,
    simbolo: 'Lb',
    nome: 'Labradorita',
    energia: 'magia · transformação',
    cor: '#5E7F9A',
    forma: 'bruto',
    dureza: 6,
    chakra: 'Terceiro olho',
    incenso: 'mirra',
  },
  {
    n: 12,
    simbolo: 'Cn',
    nome: 'Cornalina',
    energia: 'coragem · criatividade',
    cor: '#D2673A',
    forma: 'rolado',
    dureza: 7,
    chakra: 'Sacral',
    incenso: 'palo-santo',
  },
];

export const combinacoes: readonly Combinacao[] = [
  {
    titulo: 'Para dormir melhor',
    incenso: 'lavanda',
    texto:
      'Ametista na mesa de cabeceira + incenso de Lavanda aceso 20 minutos antes de deitar. Apague antes de dormir.',
  },
  {
    titulo: 'Para limpar a casa',
    incenso: 'arruda',
    texto:
      'Turmalina Negra na entrada + Arruda defumando os cantos, de dentro para fora, com as janelas abertas.',
  },
  {
    titulo: 'Para plantar uma intenção na Lua Nova',
    incenso: 'salvia-branca',
    texto:
      'Quartzo Transparente sobre o papel com seus desejos + Sálvia Branca. Deixe o cristal ali até a Lua Cheia.',
  },
  {
    titulo: 'Para agradecer na Lua Cheia',
    incenso: 'olibano',
    texto:
      'Selenita e Pedra da Lua na janela + Olíbano. Escreva três coisas que floresceram neste ciclo.',
  },
];
