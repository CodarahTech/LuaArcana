# Geração de mídia

Execute `npm run assets:generate` para percorrer todos os grupos ou `npm run assets:generate -- tarot` para executar um grupo.

Cada grupo (`hero`, `produtos`, `tarot`, `cristais` e `audio`) fornece `<grupo>/generate.mjs` com um export assíncrono `generate()`. A fatia responsável fornece o manifesto em `tools/manifests/<grupo>.json`. Sem um módulo, o comando identifica o grupo como reservado.

Use KTX-Software `ktx` 4.4.2, da [distribuição oficial](https://github.com/KhronosGroup/KTX-Software/releases/tag/v4.4.2). Ao introduzir o primeiro encoder, registre no manifesto a URL e o SHA-256 do binário efetivamente usado na plataforma.
