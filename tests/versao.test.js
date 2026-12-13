import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { referencias, versaoDoRodape } from '../ferramentas/versao.mjs';

// v1.19.1: arquivo sem a versão no endereço pode vir do cache, antigo, e
// misturar com os novos. Rodar `node ferramentas/versao.mjs <versão>`.
test('todo arquivo do app é pedido com a versão do rodapé', () => {
  const rodape = versaoDoRodape(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
  assert.match(rodape, /^\d+(\.\d+)+$/);
  const refs = referencias();
  assert.ok(refs.length > 40, 'achou as referências');
  const erradas = refs.filter(r => r.v !== rodape).map(r => `${r.arquivo} → ${r.alvo} (${r.v || 'sem versão'})`);
  assert.deepEqual(erradas, [], `Rode: node ferramentas/versao.mjs ${rodape}`);
});

test('a versão do rodapé é a primeira das Novidades', () => {
  const rodape = versaoDoRodape(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
  const ajuda = readFileSync(new URL('../js/ajuda.js', import.meta.url), 'utf8');
  assert.equal((ajuda.match(/versao:'([^']+)'/) || [])[1], rodape);
});
