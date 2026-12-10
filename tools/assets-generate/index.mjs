import { URL } from 'node:url';
import { existsSync } from 'node:fs';
const groups = ['hero', 'produtos', 'tarot', 'cristais', 'audio', 'referencia-2c', 'catalogo'];
const group = process.argv[2];
if (group && !groups.includes(group)) {
  throw new Error('Grupo desconhecido. Use: ' + groups.join(', '));
}
const selected = groups.filter((name) => !group || name === group);
for (const name of selected) {
  const entry = new URL('./' + name + '/generate.mjs', import.meta.url);
  if (!existsSync(entry)) {
    console.log(name + ': gerador reservado para a fatia responsável.');
    continue;
  }
  const { generate } = await import(entry.href);
  await generate();
}
