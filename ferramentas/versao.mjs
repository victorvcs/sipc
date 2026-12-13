// Marca a versão no endereço de cada arquivo do app (?v=1.19.1), para o
// navegador buscar os arquivos novos a cada publicação. Sem isso, o GitHub
// Pages (cache de 10 min) servia uma mistura: index.html novo com app.js
// antigo, e a funcionalidade nova não aparecia (v1.19, 12/12/2026).
//
//   node ferramentas/versao.mjs 1.19.1     marca a versão em tudo
//   node ferramentas/versao.mjs --checar   só confere (usado pelo teste)
//
// Marca: <script src="js/...">, <link href="css/..."> no index.html e todo
// import relativo ('./x.js', '../y.js') dentro de js/. Rodar a cada versão,
// junto com o rodapé e as Novidades.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const RE_INDEX = /((?:src|href)=")((?:js|css)\/[^"?#]+\.(?:js|css))(?:\?v=[^"]*)?"/g;
const RE_IMPORT = /((?:from|import)\s*\(?\s*')(\.{1,2}\/[^'?#]+\.js)(?:\?v=[^']*)?'/g;

function arquivosJs(dir) {
  return readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? arquivosJs(p) : p.endsWith('.js') ? [p] : []; });
}
export const versaoDoRodape = html => (html.match(/Versão (\d+(?:\.\d+)+) ·/) || [])[1] || '';

// Lista cada referência local com a versão que ela carrega (ou '' sem versão).
export function referencias(raiz = RAIZ) {
  const out = [];
  const idx = readFileSync(join(raiz, 'index.html'), 'utf8');
  for (const m of idx.matchAll(RE_INDEX)) out.push({ arquivo: 'index.html', alvo: m[2], v: (m[0].match(/\?v=([^"]*)/) || [])[1] || '' });
  for (const f of arquivosJs(join(raiz, 'js'))) {
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(RE_IMPORT)) out.push({ arquivo: relative(raiz, f).replace(/\\/g, '/'), alvo: m[2], v: (m[0].match(/\?v=([^']*)/) || [])[1] || '' });
  }
  return out;
}

export function marcar(versao, raiz = RAIZ) {
  if (!/^\d+(\.\d+)+$/.test(versao)) throw new Error('Versão inválida: ' + versao);
  const q = '?v=' + versao;
  const fi = join(raiz, 'index.html');
  writeFileSync(fi, readFileSync(fi, 'utf8').replace(RE_INDEX, (_, a, b) => `${a}${b}${q}"`));
  for (const f of arquivosJs(join(raiz, 'js'))) {
    const s = readFileSync(f, 'utf8'), n = s.replace(RE_IMPORT, (_, a, b) => `${a}${b}${q}'`);
    if (n !== s) writeFileSync(f, n);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const arg = process.argv[2];
  if (!arg || arg === '--checar') {
    const refs = referencias(), versoes = [...new Set(refs.map(r => r.v))];
    console.log(`${refs.length} referências; versões: ${versoes.join(', ') || '(nenhuma)'}; rodapé: ${versaoDoRodape(readFileSync(join(RAIZ, 'index.html'), 'utf8'))}`);
  } else { marcar(arg); console.log('Versão ' + arg + ' marcada.'); }
}
