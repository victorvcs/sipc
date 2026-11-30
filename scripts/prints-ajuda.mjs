// Refaz os prints da Central de ajuda (img/ajuda/*.jpg) com a trilha de
// exemplo do modo demonstração (js/demo.js): dados fictícios, sem conta e sem
// gastar a IA. Rodar antes de cada publicação que mude alguma tela:
//
//   1. servidor local na porta 5502 (preview "sipc-novo-visual" ou outro)
//   2. node scripts/prints-ajuda.mjs
//
// O Playwright fica fora do Drive (para não sincronizar milhares de arquivos):
//   %USERPROFILE%\.sipc\ferramentas  (npm install playwright)
// Outro lugar: variável SIPC_FERRAMENTAS. Outra porta: SIPC_URL.
import { createRequire } from 'node:module';
import { existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ferramentas = process.env.SIPC_FERRAMENTAS || join(process.env.USERPROFILE || process.env.HOME || '', '.sipc', 'ferramentas');
const { chromium } = createRequire(join(ferramentas, 'package.json'))('playwright');
const BASE = process.env.SIPC_URL || 'http://localhost:5502/';
const SAIDA = join(dirname(fileURLToPath(import.meta.url)), '..', 'img', 'ajuda');

// Usa o Chromium que o Playwright baixou, mesmo que seja de outra versão.
function navegador() {
  const pasta = join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  if (!existsSync(pasta)) return undefined;
  const c = readdirSync(pasta).filter(d => /^chromium-\d+$/.test(d)).sort().reverse()
    .map(d => join(pasta, d, 'chrome-win64', 'chrome.exe')).find(existsSync);
  return c;
}

// nome do arquivo, parâmetros do modo demonstração, o que mostrar
const PRINTS = [
  ['hoje',       'aba=hoje'],
  ['painel',     'aba=painel'],
  ['trilhas',    'aba=trilhas'],
  ['datas',      'aba=datas'],
  ['panorama',   'aba=concurso'],
  ['discursiva', 'aba=discursiva'],
  ['topico',     'topico=teoria'],
  ['mapa',       'topico=mapa', '.mapa-anim'],
  ['simulado',   'aba=simulado'],
];

const browser = await chromium.launch({ executablePath: navegador() });
const pagina = await browser.newPage({ viewport: { width: 1280, height: 820 }, deviceScaleFactor: 1.5 });
pagina.on('pageerror', e => console.error('  erro na página:', e.message));
for (const [nome, params, alvo] of PRINTS) {
  await pagina.goto(BASE + '?demo=app&' + params);
  await pagina.waitForFunction(() => document.documentElement.dataset.demo === 'pronto', null, { timeout: 30000 });
  await pagina.waitForTimeout(alvo ? 3500 : 1200); // animações de entrada
  const arquivo = join(SAIDA, nome + '.jpg');
  if (alvo) await pagina.locator(alvo).first().screenshot({ path: arquivo, type: 'jpeg', quality: 80 });
  else await pagina.screenshot({ path: arquivo, type: 'jpeg', quality: 78 });
  console.log('ok', nome);
}
await browser.close();
