// Intermediário do panorama do concurso (Cloudflare Workers, plano grátis).
//
// O navegador do aluno não pode ler o site de outro domínio (CORS). Este
// Worker busca UMA página ou UM PDF público por vez, só de sites públicos
// (.gov.br, .jus.br, bancas…), respeitando o robots.txt, com limite de
// tamanho e de tempo, e devolve o conteúdo bruto. Quem lê, procura os links
// e manda para a IA é o app (js/panorama.js). Não guarda nada do aluno: a
// requisição só leva o endereço público a buscar.
//
// GET /buscar?url=https://www.orgao.gov.br/pagina
import { urlPermitida, robotsPermite, origemPermitida, LIMITES, tipoAceito } from './regras.js';

const AGENTE = 'sipc-panorama/1.0 (+https://victorvcs.github.io/sipc/privacidade.html)';

function cors(origem) {
  return origemPermitida(origem)
    ? { 'Access-Control-Allow-Origin': origem, 'Access-Control-Expose-Headers': 'X-Url-Final, X-Modificado, X-Tipo', Vary: 'Origin' }
    : {};
}
const erro = (status, msg, origem) => new Response(JSON.stringify({ erro: msg }), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origem) } });

async function comTempo(url, opcoes) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), LIMITES.tempoMs);
  try { return await fetch(url, { ...opcoes, signal: ctrl.signal }); } finally { clearTimeout(t); }
}

async function robotsDe(u, ctx) {
  const url = `${u.protocol}//${u.host}/robots.txt`;
  const cache = caches.default, chave = new Request(url);
  const guardado = await cache.match(chave);
  if (guardado) return guardado.text();
  let texto = '';
  try {
    const r = await comTempo(url, { headers: { 'User-Agent': AGENTE }, redirect: 'follow' });
    if (r.ok) texto = (await r.text()).slice(0, 100000);
  } catch { /* sem robots.txt: liberado */ }
  ctx.waitUntil(cache.put(chave, new Response(texto, { headers: { 'Cache-Control': 'max-age=86400' } })));
  return texto;
}

// Lê o corpo até o limite, sem baixar arquivo gigante.
async function corpoLimitado(resposta, limite) {
  const leitor = resposta.body.getReader(); const partes = []; let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    total += value.byteLength;
    if (total > limite) { leitor.cancel(); return null; }
    partes.push(value);
  }
  const tudo = new Uint8Array(total); let pos = 0;
  for (const p of partes) { tudo.set(p, pos); pos += p.byteLength; }
  return tudo;
}

export default {
  async fetch(req, env, ctx) {
    const origem = req.headers.get('Origin');
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors(origem), 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '86400' } });
    if (req.method !== 'GET') return erro(405, 'só GET', origem);
    if (!origemPermitida(origem)) return erro(403, 'origem não permitida', origem);
    const pedido = new URL(req.url);
    if (pedido.pathname !== '/buscar') return erro(404, 'caminho desconhecido', origem);

    const alvo = urlPermitida(pedido.searchParams.get('url') || '');
    if (!alvo) return erro(400, 'só sites públicos (gov.br, jus.br, bancas)', origem);
    alvo.hash = '';
    if (!robotsPermite(await robotsDe(alvo, ctx), alvo.pathname + alvo.search)) return erro(403, 'o site pede para robôs não lerem esta página', origem);

    const cache = caches.default, chave = new Request('https://cache.sipc/' + encodeURIComponent(alvo.href));
    const guardado = await cache.match(chave);
    if (guardado) { const r = new Response(guardado.body, guardado); Object.entries(cors(origem)).forEach(([k, v]) => r.headers.set(k, v)); return r; }

    let r;
    try { r = await comTempo(alvo.href, { headers: { 'User-Agent': AGENTE, Accept: 'text/html,application/pdf;q=0.9,*/*;q=0.1' }, redirect: 'follow' }); }
    catch { return erro(504, 'o site demorou demais para responder', origem); }
    if (!r.ok) return erro(502, 'o site respondeu ' + r.status, origem);
    // Redirecionou para fora dos sites públicos: recusa.
    if (!urlPermitida(r.url)) return erro(400, 'o endereço levou a um site fora da lista', origem);

    const tipo = tipoAceito(r.headers.get('Content-Type'));
    if (!tipo) return erro(415, 'só páginas e PDFs', origem);
    const corpo = await corpoLimitado(r, LIMITES[tipo]);
    if (!corpo) return erro(413, 'arquivo grande demais', origem);

    const resposta = new Response(corpo, { headers: {
      'Content-Type': tipo === 'pdf' ? 'application/pdf' : tipo === 'xml' ? 'application/xml' : 'text/html; charset=' + ((/charset=([\w-]+)/i.exec(r.headers.get('Content-Type') || '') || [])[1] || 'utf-8'),
      'X-Url-Final': r.url, 'X-Modificado': r.headers.get('Last-Modified') || '', 'X-Tipo': tipo,
      'Cache-Control': 'max-age=604800', // 7 dias
    } });
    ctx.waitUntil(cache.put(chave, resposta.clone()));
    Object.entries(cors(origem)).forEach(([k, v]) => resposta.headers.set(k, v));
    return resposta;
  },
};
