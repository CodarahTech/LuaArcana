# Protótipo: landing page da Lua Arcana

Você vai construir o **protótipo navegável da landing page da Lua Arcana**, uma marca de **incensos e incensários** (que também trabalha com o universo de cristais e tarot). O site precisa ser **muito místico e cheio de motion**: lua, fases da lua, tarot, fumaça de incenso, cristais. Ele tem que parecer um site premiado (nível Awwwards), não um template.

Antes de começar, leia este arquivo inteiro e abra os arquivos em `assets/logo/`.

---

## 1. Marca

- **Nome:** Lua Arcana
- **Assinatura:** INCENSOS E INCENSÁRIOS
- **Logo:** um anel com as fases da lua girando em volta de um círculo interno, cortado por uma linha horizontal fina com pontos (como um astrolábio ou mostrador). O traço é orgânico e feito à mão, não geométrico perfeito.
- **Arquivos** (todos vetoriais e sem fundo, em `assets/logo/`):
  - `logo-vertical-preta.svg`, `logo-vertical-clara.svg`, `logo-vertical-gradiente-azul.svg`
  - `logo-horizontal-preta.svg`, `logo-horizontal-clara.svg`, `logo-horizontal-gradiente-azul.svg`
  - Há PNGs equivalentes e o PDF original.
- **Como usar a logo no site:**
  - Use a versão **clara** sobre o fundo escuro.
  - O **anel de fases da lua** é o elemento gráfico principal da marca. Reaproveite-o no loader, como ornamento que gira devagar, no cursor e no indicador de scroll.
  - Se precisar animar o traço (`stroke-dasharray`), redesenhe o anel em SVG próprio inspirado na logo, já que o arquivo original vem como formas preenchidas.

### Cores (tiradas da logo + atmosfera noturna)
| Uso | Cor |
|---|---|
| Fundo principal (noite) | `#0A0C14` |
| Fundo secundário (índigo profundo) | `#121831` |
| Azul da marca (início do gradiente da logo) | `#287097` |
| Azul névoa | `#7E99B7` |
| Prata lunar | `#BAC6D6` |
| Branco lua / texto | `#ECEEF2` |
| Brasa do incenso (acento quente, usar pouco) | `#E8A25C` |
| Preto da logo (para seções claras, se houver) | `#231F20` |

O gradiente oficial da logo vai de `#287097` até o branco. Use esse degradê em títulos, em linhas finas e no brilho da lua.

### Tipografia
- **Títulos:** uma serifada clássica, elegante e com caixa alta espaçada, como na logo. Sugestões: *Cormorant Garamond*, *Cinzel* ou *Marcellus*. Use letter-spacing largo (0.2em ou mais) nos títulos em caixa alta e itálico serifado em frases de destaque.
- **Textos e rótulos:** uma sans geométrica fina, como *Montserrat* ou *Manrope*. Rótulos pequenos ficam em caixa alta com tracking bem aberto, igual ao "INCENSOS E INCENSÁRIOS".

### Tom de voz
Poético, acolhedor e ritualístico, sem exagero esotérico. Frases curtas. Exemplos: "Acenda uma intenção." "Cada fase pede um ritual." "A fumaça leva o que você não diz."

---

## 2. Referências (abra cada uma e estude o motion)

1. **https://emotion-agency.com/** → **referência principal do hero.** Tem uma tela de entrada ("entrar com som / sem som"), depois uma cena 3D em WebGL: paisagem roxa, lago refletindo, estrelas, e um objeto central de partículas brilhantes flutuando. **Na Lua Arcana, o objeto central passa a ser um INCENSO aceso com fumaça animada** (veja a seção 4).
2. **https://grail-app.com/** → cartas flutuando em 3D, em profundidade, atrás de um título serifado enorme. **Vamos usar isso com cartas de tarot.**
3. **https://www.agrumeafarm.it/en** → produtos inclinados que flutuam e trocam com o scroll, selo de texto circular girando, "scroll to discover", menu em pílula. **Vamos usar isso na vitrine de incensos e incensários.**
4. **https://jjettas.com/** → hero cinematográfico com raios de luz e névoa, loader com porcentagem, marquee infinito, citação gigante, números que contam. **Vamos usar no loader, no manifesto e nas transições.**
5. **https://www.cominvi.com.mx/** → atmosfera escura de caverna com luz azul, vídeo de fundo, minerais apresentados como uma tabela periódica (símbolo, número), accordion. **Vamos usar na seção de cristais.**

---

## 3. Stack sugerida

- **Vite** com HTML/JS ou React. Escolha o que for mais rápido para chegar num protótipo bonito.
- **Three.js** (ou React Three Fiber) para a cena 3D, a fumaça e as cartas.
- **GSAP + ScrollTrigger** para as animações de scroll. Use **SplitText** ou equivalente para revelar textos.
- **Lenis** para scroll suave.
- Shaders GLSL para a fumaça, a névoa e o grão.
- Tudo tem que rodar com `npm install && npm run dev`.

---

## 4. Estrutura da página e motion de cada seção

### 0. Loader / entrada
- Tela escura. O anel de fases da lua da logo **se desenha traço a traço** enquanto um contador vai de **000% a 100%**, em fonte fina e tracking aberto (como emotion e jjettas).
- No fim, duas opções: **"Entrar com som"** (ativa um ambiente sonoro suave, com drone e sino tibetano; deixe um placeholder de áudio) e **"Entrar em silêncio"**.
- Transição: o anel se expande e vira a lua do hero.

### 1. Hero: o incenso (inspirado no emotion-agency)
- Cena WebGL noturna: céu índigo com estrelas cintilando, uma **lua cheia grande** com halo azul (`#287097` → branco), névoa baixa e um espelho d'água refletindo a lua (opcional, se o desempenho permitir).
- **No centro, um incenso aceso**: a vareta fina, a brasa pulsando em `#E8A25C` e **fumaça subindo em tempo real**.
  - A fumaça deve ser feita com shader de *curl noise* ou com partículas e ruído, semitransparente e em volutas lentas que se dissipam para cima.
  - **A fumaça reage ao cursor**: quando o mouse passa perto, ela se desvia e faz redemoinhos, como se você soprasse.
  - Com o scroll, a fumaça pode **desenhar por um instante o anel de fases da lua** antes de se desfazer. Esse é o momento "uau".
  - Câmera com leve parallax seguindo o mouse.
- Título serifado grande: **"LUA ARCANA"**, com o subtítulo "Incensos e incensários" e uma frase como *"Acenda uma intenção."*
- Indicador "role para descobrir", com o anel da logo girando devagar.
- Menu flutuante em pílula com logo horizontal, Rituais, Produtos, Tarot, Cristais e Catálogo, mais um botão de som.

### 2. Manifesto
- Fundo escuro com grão. Um texto grande em serifada **revela palavra por palavra** conforme o scroll; as palavras saem de opacidade 0.15 e vão para 1, como a citação do jjettas.
- Texto de exemplo: *"Cada fumaça carrega uma intenção. Na Lua Arcana, cada incenso nasce para acompanhar um ciclo: o da lua, o seu, o da casa."*
- Partículas de cinza e brasa flutuando bem devagar ao fundo.

### 3. Rituais das fases da lua (seção fixa no scroll)
- A seção fica presa na tela e o scroll avança pelas fases: **Lua Nova → Crescente → Cheia → Minguante**.
- No centro, uma lua 3D (ou SVG) **muda de fase de verdade** com o scroll, e o anel da logo gira junto marcando a fase atual.
- Para cada fase aparecem: o nome, a intenção ("começos", "expansão", "gratidão", "limpeza") e o **incenso sugerido** com uma miniatura do produto.
- Um selo de texto circular girando, como o da Agrumea: "LUA ARCANA • INCENSOS E INCENSÁRIOS •".

### 4. Vitrine de produtos (inspirada na Agrumea Farm)
- Produtos grandes, **inclinados e flutuando**, em loop suave de rotação. Com o scroll, um sai girando e o próximo entra.
- Categorias: **Incensos** (vareta, cone, massala), **Incensários** e **Kits ritual**.
- Hover em um produto: uma lufada de fumaça sobe dele e aparecem o nome, as notas (ex.: "lavanda · alecrim · sálvia") e o botão **"Pedir no WhatsApp"**.
- Os produtos reais estão no catálogo do WhatsApp (link abaixo), que não pôde ser lido automaticamente. **Use placeholders bem nomeados** (ex.: Sálvia Branca, Palo Santo, Mirra, Olíbano, Lavanda, Arruda e Incensário Lua de Cerâmica) e deixe tudo num arquivo de dados (`src/data/produtos.(js|json)`), para trocar fácil depois por fotos e nomes reais.

### 5. Tarot: tire sua carta (inspirado no Grail)
- Título serifado enorme ("O QUE A LUA TEM PRA VOCÊ?") com **cartas de tarot flutuando em 3D** na frente e atrás dele, em profundidade e girando devagar, com parallax de mouse.
- Interação: o usuário clica, as cartas se embaralham num redemoinho, uma vem para frente e **vira em 3D**. Ela revela uma mensagem curta e o **incenso recomendado** para aquela carta, com o botão "Quero esse ritual".
- **Importante:** desenhe **cartas originais**, em traço fino de linha dourado-prateado no mesmo estilo da logo: lua, sol, estrela, olho, mão, chama, cristal. **Não reproduza as artes do tarot Rider-Waite nem de outro baralho existente.** O verso de todas as cartas leva o anel de fases da lua.
- Use de 8 a 12 cartas com mensagens próprias.

### 6. Cristais (inspirado na Cominvi)
- Atmosfera de caverna: fundo escuro, luz azul volumétrica e partículas de poeira.
- Os cristais aparecem como **uma "tabela periódica mística"**: cada bloco tem um símbolo de 2 letras (Am = Ametista, Qr = Quartzo Rosa, Qt = Quartzo Transparente, Ci = Citrino, Ob = Obsidiana, Se = Selenita, Lp = Lápis-lazúli…), um número, o nome e a energia.
- Hover: o bloco acende e um cristal 3D facetado (low-poly com material de vidro/refração) gira ao lado.
- Opcional: um accordion "como combinar cristal + incenso".

### 7. Marquee
- Duas faixas infinitas em direções opostas, com a velocidade reagindo ao scroll: *Lavanda ✦ Sálvia ✦ Palo Santo ✦ Mirra ✦ Olíbano ✦ Arruda ✦ Canela ✦ Alecrim ✦*

### 8. CTA final + rodapé
- Uma lua cheia enorme nasce de baixo da tela com o scroll.
- Título: *"Sua próxima intenção começa aqui."* Botão grande **"Ver catálogo completo"** → https://wa.me/c/556892627164
- Botão secundário "Falar no WhatsApp" → https://wa.me/556892627164
- Rodapé com a logo horizontal clara, o Instagram (placeholder), "Feito sob a luz da lua" e o ano.

---

## 5. Motion e detalhes globais (obrigatório)
- **Cursor customizado**: um pontinho de brasa que deixa um **rastro de fumaça** curto. Ele aumenta e vira um anel lunar em cima de links e botões.
- **Grão de filme** sutil por cima de tudo.
- **Transições de seção** com máscaras circulares que lembram o eclipse ou a fase da lua.
- Revelação de textos por linha e por palavra (split text) com easing suave (`expo.out` / `power3.out`).
- **Botões magnéticos.**
- **Indicador de scroll** lateral em formato do anel de fases da lua: a lua vai "enchendo" conforme o usuário avança na página.
- Microinterações de hover em todos os elementos clicáveis.
- Som ambiente opcional, que só toca se o usuário escolheu "Entrar com som".

## 6. Qualidade e performance
- Responsivo, com o mobile realmente bonito: no celular, simplifique a fumaça (menos partículas) e troque o parallax de mouse pelo giroscópio ou por animação automática.
- Respeite `prefers-reduced-motion`.
- Mire em 60fps no desktop. Limite o devicePixelRatio do WebGL a 2.
- Todo o conteúdo em **português do Brasil**.
- Código organizado por seção (`components/` ou `sections/`), com dados de produtos, cartas e cristais em arquivos separados.

## 7. Entrega
1. Rode o projeto e confira cada seção no navegador.
2. Me mostre o resultado e liste o que está em placeholder (fotos, produtos, áudio, Instagram).
3. Sugira 2 ou 3 ideias extras de motion para uma próxima rodada.
