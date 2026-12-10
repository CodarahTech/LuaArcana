export interface FaseRitual {
  readonly id: 'nova' | 'crescente' | 'cheia' | 'minguante';
  readonly nome: string;
  readonly fase: number;
  readonly intencao: string;
  readonly texto: string;
  readonly ritual: string;
  readonly incenso: string;
  readonly incensoNome: string;
  readonly incensoNotas: readonly string[];
  readonly cor: string;
  readonly whatsappUrl: string;
}

const WHATSAPP = '556892627164';

function buildWhatsAppUrl(incensoNome: string, faseNome: string): string {
  const mensagem = `Olá! Quero o incenso ${incensoNome} para o ritual da ${faseNome}.`;
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`;
}

// Rituais por fase da lua. `incenso` aponta para o slug estável do catálogo.
export const fases: readonly FaseRitual[] = [
  {
    id: 'nova',
    nome: 'Lua Nova',
    fase: 0.0,
    intencao: 'Começos',
    texto: 'O céu escuro é terra fértil. Escreva o que deseja plantar e acenda em silêncio.',
    ritual: 'Escreva 3 intenções · acenda · guarde o papel',
    incenso: 'salvia-branca',
    incensoNome: 'Sálvia Branca',
    incensoNotas: ['sálvia', 'alecrim', 'cedro'],
    cor: '#C9D3C2',
    whatsappUrl: buildWhatsAppUrl('Sálvia Branca', 'Lua Nova'),
  },
  {
    id: 'crescente',
    nome: 'Crescente',
    fase: 0.25,
    intencao: 'Expansão',
    texto: 'O que foi plantado ganha força. Mova o corpo, abra a janela, deixe a fumaça subir.',
    ritual: 'Uma ação pequena por dia · incenso pela manhã',
    incenso: 'palo-santo',
    incensoNome: 'Palo Santo',
    incensoNotas: ['palo santo', 'baunilha', 'resina'],
    cor: '#B98A5E',
    whatsappUrl: buildWhatsAppUrl('Palo Santo', 'Crescente'),
  },
  {
    id: 'cheia',
    nome: 'Lua Cheia',
    fase: 0.5,
    intencao: 'Gratidão',
    texto: 'Tudo fica visível. Agradeça o que floresceu e deixe a luz entrar pela casa toda.',
    ritual: 'Lista de gratidão · cristais na janela · olíbano',
    incenso: 'olibano',
    incensoNome: 'Olíbano',
    incensoNotas: ['olíbano', 'limão', 'incenso'],
    cor: '#D8C08E',
    whatsappUrl: buildWhatsAppUrl('Olíbano', 'Lua Cheia'),
  },
  {
    id: 'minguante',
    nome: 'Minguante',
    fase: 0.75,
    intencao: 'Limpeza',
    texto: 'Hora de soltar. A fumaça leva o que pesa: hábitos, palavras, cantos esquecidos.',
    ritual: 'Defume os cantos · abra as portas · deixe ir',
    incenso: 'arruda',
    incensoNome: 'Arruda',
    incensoNotas: ['arruda', 'guiné', 'eucalipto'],
    cor: '#6E8B6A',
    whatsappUrl: buildWhatsAppUrl('Arruda', 'Minguante'),
  },
];
