// Envia os indicadores de desenvolvimento do SIPC (horas, tokens, custo) para
// Admin › Desenvolvimento. Roda só no PC do Victor:
//   node ferramentas/enviar-indicadores.mjs            (envia se o arquivo mudou)
//   node ferramentas/enviar-indicadores.mjs --forcar   (envia sempre)
//
// Segurança (v1.12):
// - A chave fica só em %USERPROFILE%\.sipc\indicadores.json, fora do Drive e do
//   repositório. As Regras do Firestore guardam só o SHA-256 dela.
// - A chave só grava o documento admin/metricas-dev, com campos fixos. Não lê
//   nada: ler continua exigindo o login do Victor (admin).
// - Vai só o arquivo de totais (sem texto de conversa nem títulos de sessão),
//   conferido pelo mesmo normalizar() do app.
import { readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { normalizar } from '../js/nucleo/metricasdev.js';

const PROJETO = 'sipc-estudos';
const API_KEY = 'AIzaSyBQzTX6AcgO16X5rlc8WJ0DACleECXSfrA'; // chave pública do app web (js/firebase.js), não é segredo
const PAINEL = process.env.INDICADORES_PASTA || 'G:/Meu Drive/Claude - AI/painel-desenvolvimento';
const PASTA_CHAVE = join(homedir(), '.sipc');
const forcar = process.argv.includes('--forcar');

const lerJson = async f => JSON.parse(await readFile(f, 'utf8'));

// Objeto JS → formato de valores da API REST do Firestore.
export function paraFirestore(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(paraFirestore) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, paraFirestore(x)])) } };
}

async function main() {
  let chave;
  try { chave = (await lerJson(join(PASTA_CHAVE, 'indicadores.json'))).chave; } catch {}
  if (!chave || !/^[0-9a-f]{64}$/.test(chave)) { console.error('Sem a chave de envio em ' + join(PASTA_CHAVE, 'indicadores.json') + '.'); process.exit(1); }

  const m = normalizar(await readFile(join(PAINEL, 'dados', 'metricas-sipc.json'), 'utf8'));
  let cfg = {};
  try { cfg = await lerJson(join(PAINEL, 'config.json')); } catch {}
  if (typeof cfg.cotacaoDolar === 'number') m.cotacaoDolar = cfg.cotacaoDolar;
  if (typeof cfg.valorHora === 'number') m.valorHora = cfg.valorHora;

  const marca = join(PASTA_CHAVE, 'ultimo-envio.txt');
  let ultimo = '';
  try { ultimo = (await readFile(marca, 'utf8')).trim(); } catch {}
  if (!forcar && ultimo === m.geradoEm) { console.log('Nada novo para enviar (' + m.geradoEm + ').'); return; }

  const nome = `projects/${PROJETO}/databases/(default)/documents/admin/metricas-dev`;
  const corpo = { writes: [{
    update: { name: nome, fields: paraFirestore({ ...m, chave }).mapValue.fields },
    updateTransforms: [{ fieldPath: 'salvoEm', setToServerValue: 'REQUEST_TIME' }],
  }] };
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJETO}/databases/(default)/documents:commit?key=${API_KEY}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo),
  });
  if (!r.ok) {
    const t = await r.text();
    console.error(`Não enviou (${r.status}). ${r.status === 403 ? 'As Regras do Firestore recusaram: confira se as regras da v1.12 foram publicadas no Console. ' : ''}${t.slice(0, 200)}`);
    process.exit(1);
  }
  await writeFile(marca, m.geradoEm);
  console.log(`Indicadores enviados: ${m.horasClaude} h com o Claude, ${m.tokensTotal.toLocaleString('pt-BR')} tokens, gerados em ${m.geradoEm}.`);
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('enviar-indicadores.mjs')) {
  main().catch(e => { console.error('Falhou: ' + (e && e.message || e)); process.exit(1); });
}
