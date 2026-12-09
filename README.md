# Lua Arcana · protótipo da landing page

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera /dist
```

Atalhos de desenvolvimento:
- `http://localhost:5173/?direto` pula a escolha do loader e entra em silêncio.
- `http://localhost:5173/mobile-preview.html` abre a página num quadro de celular (390 px).

## Stack
Vite (HTML + JS), Three.js (hero, fumaça, cristais), GSAP + ScrollTrigger + SplitText, Lenis.

## Estrutura
```
src/
  main.js                 orquestra loader, Lenis, som e seções
  styles/base.css         cores, tipografia, cursor, grão, menu, botões
  lib/
    moonRing.js           anel de fases redesenhado em SVG (traços com stroke) a partir da logo
    noise.js              simplex noise (CPU + GLSL)
    cursor.js             cursor de brasa com rastro de fumaça
    motion.js             botões magnéticos, split text, contadores, eclipses, indicador de scroll
    audio.js              ambiente sonoro (drone + sino tibetano)
    productArt.js         ilustrações provisórias dos produtos
  sections/
    loader/  hero/ (heroScene.js, smoke.js)  manifesto/  rituais/  vitrine/
    tarot/ (cardArt.js)  cristais/ (crystalViewer.js)  marquee/  cta/
  data/
    produtos.js  fases.js  cartas.js  cristais.js
```

## O que ainda é placeholder
| Item | Onde trocar |
|---|---|
| **Produtos** (nomes, notas, descrições) | `src/data/produtos.js`. O catálogo do WhatsApp não pôde ser lido automaticamente. |
| **Fotos dos produtos** | Preencher `imagem: '/produtos/arquivo.png'` em `produtos.js` (PNG sem fundo em `public/produtos/`). Enquanto for `null`, aparece a ilustração vetorial. |
| **Áudio** | `src/lib/audio.js`: o som hoje é sintetizado. Para usar uma trilha, coloque o arquivo em `public/audio/` e preencha `AUDIO_SRC`. |
| **Instagram** | `src/sections/cta/cta.js` (`INSTAGRAM` e `INSTAGRAM_HANDLE`). |
| Mensagens das cartas, rituais e cristais | `src/data/cartas.js`, `fases.js`, `cristais.js` (textos próprios, revisar com a marca). |

## Acessibilidade e desempenho
- `prefers-reduced-motion`: sem scroll suave, fumaça reduzida, sem parallax, transições simplificadas.
- Mobile: menos partículas, reflexo d'água em resolução menor, parallax por giroscópio (com permissão pedida no clique de entrada) ou movimento automático.
- WebGL com devicePixelRatio limitado a 2 (1.5 no celular); as cenas só renderizam quando estão visíveis.
