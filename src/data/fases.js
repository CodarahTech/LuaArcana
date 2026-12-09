// Rituais por fase da lua. `incenso` aponta para o id em produtos.js
export const fases = [
  {
    id: 'nova',
    nome: 'Lua Nova',
    fase: 0.0,
    intencao: 'Começos',
    texto: 'O céu escuro é terra fértil. Escreva o que deseja plantar e acenda em silêncio.',
    ritual: 'Escreva 3 intenções · acenda · guarde o papel',
    incenso: 'salvia-branca',
  },
  {
    id: 'crescente',
    nome: 'Crescente',
    fase: 0.25,
    intencao: 'Expansão',
    texto: 'O que foi plantado ganha força. Mova o corpo, abra a janela, deixe a fumaça subir.',
    ritual: 'Uma ação pequena por dia · incenso pela manhã',
    incenso: 'palo-santo',
  },
  {
    id: 'cheia',
    nome: 'Lua Cheia',
    fase: 0.5,
    intencao: 'Gratidão',
    texto: 'Tudo fica visível. Agradeça o que floresceu e deixe a luz entrar pela casa toda.',
    ritual: 'Lista de gratidão · cristais na janela · olíbano',
    incenso: 'olibano',
  },
  {
    id: 'minguante',
    nome: 'Minguante',
    fase: 0.75,
    intencao: 'Limpeza',
    texto: 'Hora de soltar. A fumaça leva o que pesa: hábitos, palavras, cantos esquecidos.',
    ritual: 'Defume os cantos · abra as portas · deixe ir',
    incenso: 'arruda',
  },
];
