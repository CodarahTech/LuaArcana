/**
 * PLACEHOLDERS — produtos de exemplo.
 * Os produtos reais estão no catálogo do WhatsApp (https://wa.me/c/556892627164),
 * que não pôde ser lido automaticamente. Para trocar:
 *  - nome, notas e descricao: texto livre
 *  - imagem: caminho de uma foto PNG sem fundo em /public/produtos/ (ex.: '/produtos/salvia.png').
 *    Enquanto for null, a vitrine desenha uma ilustração vetorial do tipo (`forma`).
 *  - forma: 'vareta' | 'cone' | 'massala' | 'incensario' | 'kit'  (só para a ilustração)
 *  - cor: cor de destaque da ilustração / revestimento
 */
export const WHATSAPP = '556892627164';
export const CATALOGO_URL = `https://wa.me/c/${WHATSAPP}`;
export const whatsLink = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;

export const categorias = [
  { id: 'incensos', nome: 'Incensos', sub: 'vareta · cone · massala' },
  { id: 'incensarios', nome: 'Incensários', sub: 'cerâmica feita à mão' },
  { id: 'kits', nome: 'Kits ritual', sub: 'para cada fase' },
];

export const produtos = [
  {
    id: 'salvia-branca',
    categoria: 'incensos',
    nome: 'Sálvia Branca',
    tipo: 'Vareta',
    forma: 'vareta',
    notas: ['sálvia', 'alecrim', 'cedro'],
    descricao: 'Limpeza e recomeço. Para abrir a casa depois de um ciclo pesado.',
    cor: '#C9D3C2',
    imagem: null,
  },
  {
    id: 'palo-santo',
    categoria: 'incensos',
    nome: 'Palo Santo',
    tipo: 'Vareta',
    forma: 'vareta',
    notas: ['palo santo', 'baunilha', 'resina'],
    descricao: 'Madeira doce e quente. Proteção e presença para meditar.',
    cor: '#B98A5E',
    imagem: null,
  },
  {
    id: 'mirra',
    categoria: 'incensos',
    nome: 'Mirra',
    tipo: 'Cone',
    forma: 'cone',
    notas: ['mirra', 'âmbar', 'cravo'],
    descricao: 'Resina ancestral. Aprofunda o silêncio e o recolhimento.',
    cor: '#8E4F3A',
    imagem: null,
  },
  {
    id: 'olibano',
    categoria: 'incensos',
    nome: 'Olíbano',
    tipo: 'Massala',
    forma: 'massala',
    notas: ['olíbano', 'limão', 'incenso'],
    descricao: 'Fumaça clara e luminosa. Eleva a intenção da Lua Cheia.',
    cor: '#D8C08E',
    imagem: null,
  },
  {
    id: 'lavanda',
    categoria: 'incensos',
    nome: 'Lavanda',
    tipo: 'Massala',
    forma: 'massala',
    notas: ['lavanda', 'alecrim', 'sálvia'],
    descricao: 'Calma para a noite. Acenda antes de dormir e respire devagar.',
    cor: '#9C8FC4',
    imagem: null,
  },
  {
    id: 'arruda',
    categoria: 'incensos',
    nome: 'Arruda',
    tipo: 'Vareta',
    forma: 'vareta',
    notas: ['arruda', 'guiné', 'eucalipto'],
    descricao: 'Proteção da casa. Para a Lua Minguante e o que precisa ir embora.',
    cor: '#6E8B6A',
    imagem: null,
  },
  {
    id: 'incensario-lua-ceramica',
    categoria: 'incensarios',
    nome: 'Incensário Lua de Cerâmica',
    tipo: 'Incensário',
    forma: 'incensario',
    notas: ['cerâmica', 'esmalte azul', 'feito à mão'],
    descricao: 'Prato em forma de lua crescente, para varetas e cones.',
    cor: '#287097',
    imagem: null,
  },
  {
    id: 'incensario-cascata',
    categoria: 'incensarios',
    nome: 'Incensário Névoa',
    tipo: 'Backflow',
    forma: 'incensario',
    notas: ['cerâmica fosca', 'fumaça em cascata'],
    descricao: 'A fumaça desce como névoa sobre a lua. Hipnótico.',
    cor: '#7E99B7',
    imagem: null,
  },
  {
    id: 'kit-lua-nova',
    categoria: 'kits',
    nome: 'Kit Ritual Lua Nova',
    tipo: 'Kit',
    forma: 'kit',
    notas: ['sálvia branca', 'quartzo transparente', 'vela'],
    descricao: 'Tudo para plantar uma intenção: incenso, cristal, vela e um cartão de ritual.',
    cor: '#BAC6D6',
    imagem: null,
  },
  {
    id: 'kit-lua-cheia',
    categoria: 'kits',
    nome: 'Kit Ritual Lua Cheia',
    tipo: 'Kit',
    forma: 'kit',
    notas: ['olíbano', 'selenita', 'incensário'],
    descricao: 'Para agradecer e celebrar o que floresceu. Presente lindo.',
    cor: '#ECEEF2',
    imagem: null,
  },
];
