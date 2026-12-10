const MAJOR_CARDS = [
  {
    id: '00-o-louco',
    numero: '0',
    nome: 'O Louco',
    commonsTitle: 'File:RWS1909 - 00 Fool.jpeg',
    incenso: 'salvia-branca',
    mensagem:
      'Dê o primeiro passo antes de ter todas as garantias. A estrada se abre no movimento.',
  },
  {
    id: '01-o-mago',
    numero: 'I',
    nome: 'O Mago',
    commonsTitle: 'File:RWS1909 - 01 Magician.jpeg',
    incenso: 'palo-santo',
    mensagem: 'Você já tem os elementos na mesa. Reúna a intenção e comece pelo gesto simples.',
  },
  {
    id: '02-a-sacerdotisa',
    numero: 'II',
    nome: 'A Sacerdotisa',
    commonsTitle: 'File:RWS1909 - 02 High Priestess.jpeg',
    incenso: 'lavanda',
    mensagem: 'Nem tudo pede resposta imediata. Guarde silêncio e ouça o que insiste por dentro.',
  },
  {
    id: '03-a-imperatriz',
    numero: 'III',
    nome: 'A Imperatriz',
    commonsTitle: 'File:RWS1909 - 03 Empress.jpeg',
    incenso: 'olibano',
    mensagem:
      'Nutra o que quer ver crescer com presença e calma. A abundância responde ao cuidado.',
  },
  {
    id: '04-o-imperador',
    numero: 'IV',
    nome: 'O Imperador',
    commonsTitle: 'File:RWS1909 - 04 Emperor.jpeg',
    incenso: 'mirra',
    mensagem: 'Organize seus limites antes de avançar. Estrutura firme protege sua liberdade.',
  },
  {
    id: '05-o-hierofante',
    numero: 'V',
    nome: 'O Hierofante',
    commonsTitle: 'File:RWS1909 - 05 Hierophant.jpeg',
    incenso: 'olibano',
    mensagem: 'Honre o que aprendeu no caminho, mas faça da tradição uma ponte e não uma prisão.',
  },
  {
    id: '06-os-enamorados',
    numero: 'VI',
    nome: 'Os Enamorados',
    commonsTitle: 'File:RWS1909 - 06 Lovers.jpeg',
    incenso: 'lavanda',
    mensagem: 'Escolha com o coração inteiro. Coerência entre o que sente e o que faz traz paz.',
  },
  {
    id: '07-o-carro',
    numero: 'VII',
    nome: 'O Carro',
    commonsTitle: 'File:RWS1909 - 07 Chariot.jpeg',
    incenso: 'palo-santo',
    mensagem: 'Segure as rédeas das duas direções opostas e avance sem perder o centro.',
  },
  {
    id: '08-a-forca',
    numero: 'VIII',
    nome: 'A Força',
    commonsTitle: 'File:RWS1909 - 08 Strength.jpeg',
    incenso: 'mirra',
    mensagem: 'Firmeza não precisa de dureza. A ternura constante doma o que parecia indomável.',
  },
  {
    id: '09-o-eremita',
    numero: 'IX',
    nome: 'O Eremita',
    commonsTitle: 'File:RWS1909 - 09 Hermit.jpeg',
    incenso: 'salvia-branca',
    mensagem: 'Recolha a atenção do ruído lá fora. A lanterna ilumina um passo de cada vez.',
  },
  {
    id: '10-a-roda-da-fortuna',
    numero: 'X',
    nome: 'A Roda da Fortuna',
    commonsTitle: 'File:RWS1909 - 10 Wheel of Fortune.jpeg',
    incenso: 'olibano',
    mensagem: 'O ciclo virou. Aceite o movimento da maré e ajuste o leme ao tempo presente.',
  },
  {
    id: '11-a-justica',
    numero: 'XI',
    nome: 'A Justiça',
    commonsTitle: 'File:RWS1909 - 11 Justice.jpeg',
    incenso: 'salvia-branca',
    mensagem:
      'Olhe os fatos com clareza e sem desculpas. O equilíbrio começa na honestidade consigo.',
  },
  {
    id: '12-o-enforcado',
    numero: 'XII',
    nome: 'O Enforcado',
    commonsTitle: 'File:RWS1909 - 12 Hanged Man.jpeg',
    incenso: 'arruda',
    mensagem: 'A pausa não é atraso. Mude o ponto de vista antes de tentar forçar a saída.',
  },
  {
    id: '13-a-morte',
    numero: 'XIII',
    nome: 'A Morte',
    commonsTitle: 'File:RWS1909 - 13 Death.jpeg',
    incenso: 'arruda',
    mensagem: 'Deixe ir o que já cumpriu seu tempo. O espaço vazio prepara o próximo amanhecer.',
  },
  {
    id: '14-a-temperanca',
    numero: 'XIV',
    nome: 'A Temperança',
    commonsTitle: 'File:RWS1909 - 14 Temperance.jpeg',
    incenso: 'lavanda',
    mensagem: 'Misture ação e descanso na medida certa. O tempo de maturação trabalha a seu favor.',
  },
  {
    id: '15-o-diabo',
    numero: 'XV',
    nome: 'O Diabo',
    commonsTitle: 'File:RWS1909 - 15 Devil.jpeg',
    incenso: 'arruda',
    mensagem: 'Observe onde você entregou seu poder ao hábito ou ao medo. A corrente está frouxa.',
  },
  {
    id: '16-a-torre',
    numero: 'XVI',
    nome: 'A Torre',
    commonsTitle: 'File:RWS1909 - 16 Tower.jpeg',
    incenso: 'salvia-branca',
    mensagem: 'Quando uma ilusão cai, sobra o chão verdadeiro para reconstruir com leveza.',
  },
  {
    id: '17-a-estrela',
    numero: 'XVII',
    nome: 'A Estrela',
    commonsTitle: 'File:RWS1909 - 17 Star.jpeg',
    incenso: 'palo-santo',
    mensagem: 'A esperança voltou de mansinho. Faça um pedido e cuide dele sem pressa.',
  },
  {
    id: '18-a-lua',
    numero: 'XVIII',
    nome: 'A Lua',
    commonsTitle: 'File:RWS1909 - 18 Moon.jpeg',
    incenso: 'lavanda',
    mensagem: 'Confie no que você sente antes de entender. Atravesse a névoa com passo atento.',
  },
  {
    id: '19-o-sol',
    numero: 'XIX',
    nome: 'O Sol',
    commonsTitle: 'File:RWS1909 - 19 Sun.jpeg',
    incenso: 'olibano',
    mensagem: 'Deixe-se ser visto com alegria simples. A clareza dissipa a dúvida antiga.',
  },
  {
    id: '20-o-julgamento',
    numero: 'XX',
    nome: 'O Julgamento',
    commonsTitle: 'File:RWS1909 - 20 Judgement.jpeg',
    incenso: 'mirra',
    mensagem: 'Atenda ao chamado que amadureceu em você e perdoe quem você foi até ontem.',
  },
  {
    id: '21-o-mundo',
    numero: 'XXI',
    nome: 'O Mundo',
    commonsTitle: 'File:RWS1909 - 21 World.jpeg',
    incenso: 'olibano',
    mensagem: 'Um ciclo se fecha inteiro. Celebre o percurso antes de abrir o próximo portal.',
  },
];

const SUITS = [
  { key: 'copas', label: 'Copas', commonsPrefix: 'Cups', incenso: 'lavanda' },
  { key: 'ouros', label: 'Ouros', commonsPrefix: 'Pentacles', incenso: 'palo-santo' },
  { key: 'espadas', label: 'Espadas', commonsPrefix: 'Swords', incenso: 'salvia-branca' },
  { key: 'paus', label: 'Paus', commonsPrefix: 'Wands', incenso: 'olibano' },
];

const RANKS = [
  { num: 1, slug: 'as', numero: 'Ás', nome: 'Ás' },
  { num: 2, slug: 'dois', numero: 'II', nome: 'Dois' },
  { num: 3, slug: 'tres', numero: 'III', nome: 'Três' },
  { num: 4, slug: 'quatro', numero: 'IV', nome: 'Quatro' },
  { num: 5, slug: 'cinco', numero: 'V', nome: 'Cinco' },
  { num: 6, slug: 'seis', numero: 'VI', nome: 'Seis' },
  { num: 7, slug: 'sete', numero: 'VII', nome: 'Sete' },
  { num: 8, slug: 'oito', numero: 'VIII', nome: 'Oito' },
  { num: 9, slug: 'nove', numero: 'IX', nome: 'Nove' },
  { num: 10, slug: 'dez', numero: 'X', nome: 'Dez' },
  { num: 11, slug: 'valete', numero: 'Valete', nome: 'Valete' },
  { num: 12, slug: 'cavaleiro', numero: 'Cavaleiro', nome: 'Cavaleiro' },
  { num: 13, slug: 'rainha', numero: 'Rainha', nome: 'Rainha' },
  { num: 14, slug: 'rei', numero: 'Rei', nome: 'Rei' },
];

const MINOR_MESSAGES = {
  copas: [
    'Um sentimento novo pede acolhimento. Abra espaço para o que toca você.',
    'A troca sincera nasce da escuta. Partilhe presença com quem caminha junto.',
    'Celebre os encontros que aquecem a casa e renovam o ânimo.',
    'Tire um instante do excesso de estímulos e repare no que já está à mão.',
    'Reconheça o que doeu sem esquecer o que ainda permanece de pé atrás de você.',
    'Uma lembrança boa traz ternura para nutrir o dia de hoje.',
    'Entre tantas possibilidades, escolha a que tem raiz verdadeira.',
    'Quando um lugar não alimenta mais, partir em paz também é cuidado.',
    'Agradeça o que você conquistou e saboreie a quietude desse momento.',
    'O afeto cotidiano sustenta o lar quando todos respiram no mesmo compasso.',
    'Receba as surpresas com curiosidade leve e coração aberto.',
    'Siga o movimento do coração com delicadeza e propósito.',
    'Sua sensibilidade é bússola. Cuide de si com a mesma doçura que oferece.',
    'Sinta fundo sem perder o eixo. Maturidade emocional acalma o ambiente.',
  ],
  ouros: [
    'Uma semente concreta está pronta para o solo. Comece pequeno e constante.',
    'Equilibre as tarefas no ritmo possível, sem exigir pressa do corpo.',
    'O trabalho paciente e bem-feito ganha forma quando você confia no processo.',
    'Segurar demais cansa as mãos. Deixe o necessário circular.',
    'Mesmo nos dias frios, há abrigo perto se você aceitar apoio.',
    'Dar e receber em medida justa mantém a energia viva.',
    'Respeite o tempo da colheita. O que você cuidou está amadurecendo.',
    'Capricho no detalhe diário transforma rotina em ofício sereno.',
    'Desfrute dos frutos que você construiu com autonomia e calma.',
    'O legado se faz nos pequenos rituais repetidos com carinho.',
    'Aprenda algo novo com atenção de iniciante e mãos atentas.',
    'Passo firme e constante leva mais longe do que um salto apressado.',
    'Acolha a casa, o corpo e o tempo como partes do mesmo jardim.',
    'Construa abundância com calma, responsabilidade e generosidade.',
  ],
  espadas: [
    'Um pensamento limpo corta a confusão. Diga o essencial em voz calma.',
    'Quando a dúvida divide, respire fundo antes de decidir no escuro.',
    'Olhar para a ferida com honestidade já inicia o alívio.',
    'Descanse a mente. Nem toda batalha precisa ser travada hoje.',
    'Ganhar uma discussão vazia custa caro. Escolha a paz sempre que puder.',
    'A travessia para águas mais calmas já começou, mesmo em silêncio.',
    'Observe seus passos com lucidez para agir de forma inteira e transparente.',
    'Os nós mais apertados costumam estar na forma como olhamos para o limite.',
    'A noite exagera os medos. Espere a luz da manhã antes de julgar.',
    'O ponto final encerra o peso. A partir daqui o horizonte clareia.',
    'Pergunte com clareza e mantenha a mente aberta para ouvir.',
    'Aja com foco direto, mas lembre de respirar entre um gesto e outro.',
    'Experiência traz discernimento gentil: corte o excesso, preserve o humano.',
    'Decida com justiça, lucidez e calma na palavra.',
  ],
  paus: [
    'Uma faísca de vontade quer acender. Aproveite o impulso ainda quente.',
    'Olhe o mapa inteiro antes de escolher a direção da viagem.',
    'O que você lançou já navega. Confie no alcance do seu gesto.',
    'Marque as pequenas vitórias ao redor da mesa com gratidão.',
    'Nem todo atrito é inimigo; às vezes é só energia pedindo direção.',
    'Reconheça o caminho percorrido e siga sem vaidade.',
    'Sustente o que você acredita com firmeza tranquila.',
    'As coisas ganham velocidade. Mantenha o foco no essencial.',
    'Você resistiu até aqui; proteja seu fôlego para a reta final.',
    'Solte o peso que não precisa carregar sozinho. Divida a carga.',
    'Experimente com entusiasmo de quem acende a primeira brasa.',
    'Avance com coragem, levando calor sem queimar as pontes.',
    'Sua presença acende o ambiente quando você confia na própria luz.',
    'Lidere pelo exemplo sereno e pela visão clara do todo.',
  ],
};

const MINOR_INCENSE_OVERRIDES = {
  'copas-05-cinco': 'mirra',
  'copas-08-oito': 'arruda',
  'ouros-05-cinco': 'mirra',
  'espadas-03-tres': 'mirra',
  'espadas-09-nove': 'lavanda',
  'espadas-10-dez': 'arruda',
  'paus-05-cinco': 'arruda',
  'paus-10-dez': 'arruda',
};

export function buildDeckSpec() {
  const cards = [];

  for (let i = 0; i < MAJOR_CARDS.length; i += 1) {
    const item = MAJOR_CARDS[i];
    cards.push({
      id: item.id,
      ordem: i,
      arcano: 'maior',
      naipe: null,
      numero: item.numero,
      valor: i,
      nome: item.nome,
      commonsTitle: item.commonsTitle,
      mensagem: item.mensagem,
      incenso: item.incenso,
    });
  }

  let order = MAJOR_CARDS.length;
  for (const suit of SUITS) {
    const suitMessages = MINOR_MESSAGES[suit.key];
    for (let i = 0; i < RANKS.length; i += 1) {
      const rank = RANKS[i];
      const padded = String(rank.num).padStart(2, '0');
      const id = `${suit.key}-${padded}-${rank.slug}`;
      let incenso = suit.incenso;
      if (MINOR_INCENSE_OVERRIDES[id]) {
        incenso = MINOR_INCENSE_OVERRIDES[id];
      }
      cards.push({
        id,
        ordem: order,
        arcano: 'menor',
        naipe: suit.key,
        numero: rank.numero,
        valor: rank.num,
        nome: `${rank.nome} de ${suit.label}`,
        commonsTitle: `File:RWS1909 - ${suit.commonsPrefix} ${padded}.jpeg`,
        mensagem: suitMessages[i],
        incenso,
      });
      order += 1;
    }
  }

  return cards;
}
