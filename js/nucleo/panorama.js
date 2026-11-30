// Panorama do concurso (v1.13): regras puras, testadas em tests/panorama.test.js.
//
// Regra de ouro: cada dado mostrado tem o trecho exato da fonte (edital ou
// página pública do órgão). Se o trecho não estiver no texto que o SIPC leu,
// o dado é descartado: a IA não pode inventar.

// Campos do panorama, na ordem da tela.
export const CAMPOS = {
  salario: 'Salário inicial', gratificacao: 'Gratificação por formação', beneficio: 'Benefício', vagas: 'Vagas', carga: 'Carga horária', taxa: 'Inscrição',
  requisito: 'Requisito', regime: 'Regime de trabalho', previdencia: 'Previdência', teletrabalho: 'Teletrabalho',
  lotacao: 'Onde pode trabalhar', atribuicoes: 'O que faz no dia a dia', prova: 'Como é a prova', probatorio: 'Estágio probatório',
  historico: 'Histórico do concurso',
};
// Campos com vários itens: o site do órgão sempre pode completar.
const VARIOS = ['beneficio', 'gratificacao', 'historico'];

export const normalizar = s => String(s || '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[“”«»"]/g, '"').replace(/[‘’`´]/g, "'").replace(/[–—]/g, '-')
  .replace(/\s+/g, ' ').trim().toLowerCase();

// O trecho citado está no texto? Aceita "…" no meio (a IA pode encurtar):
// cada pedaço com 12 caracteres ou mais precisa existir, na ordem.
export function trechoNoTexto(trecho, texto) {
  const t = normalizar(texto), partes = normalizar(trecho).split(/\s*(?:\.\.\.|…|\[\.\.\.\])\s*/).map(p => p.replace(/^["'(]+|["')]+$/g, '').trim()).filter(p => p.length >= 12);
  if (!partes.length) return false;
  let pos = 0;
  for (const p of partes) { const i = t.indexOf(p, pos); if (i < 0) return false; pos = i + p.length; }
  return true;
}

// Página (1, 2, …) onde o trecho aparece, para abrir o PDF no lugar certo.
export function paginaDoTrecho(trecho, paginas) {
  const i = (paginas || []).findIndex(p => trechoNoTexto(trecho, p));
  if (i >= 0) return i + 1;
  // Trecho quebrado entre duas páginas.
  for (let j = 0; j < (paginas || []).length - 1; j++) if (trechoNoTexto(trecho, paginas[j] + ' ' + paginas[j + 1])) return j + 1;
  return null;
}

// Uma linha do PDF faz parte do trecho? A linha pode ter um pedaço a mais
// ("2.3 A remuneração…"): vale se 60% das palavras dela estão no trecho.
export function linhaDoTrecho(linha, trecho) {
  const palavras = s => normalizar(s).split(/[^a-z0-9$]+/).filter(p => p.length >= 2);
  const daLinha = palavras(linha);
  if (daLinha.length < 2) return false;
  const doTrecho = new Set(palavras(trecho));
  return daLinha.filter(p => doTrecho.has(p)).length / daLinha.length >= 0.6;
}

// Selo de origem: edital, site oficial recente ou publicação antiga (estimativa).
export const MESES_ANTIGO = 18;
export function selo(fonte, agora = new Date()) {
  if (!fonte || fonte.tipo === 'edital') return { tipo: 'edital', rotulo: 'Edital' };
  const d = fonte.data ? new Date(fonte.data) : null;
  const ano = d && !isNaN(d) ? d.getFullYear() : null;
  const meses = d && !isNaN(d) ? (agora - d) / (30.44 * 86400000) : null;
  if (meses == null) return { tipo: 'antigo', rotulo: 'Site do órgão · data não informada · estimativa' };
  if (meses > MESES_ANTIGO) return { tipo: 'antigo', rotulo: `Publicação de ${ano} · estimativa` };
  return { tipo: 'orgao', rotulo: `Site oficial do órgão · ${ano}` };
}

const texto = (v, max) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

// Resposta da IA → itens confiáveis. `fontes` = [{ id, texto, tipo, url, data, titulo }]
// (id "edital" é o edital). Item sem trecho achado na fonte cai fora.
export function validarPanorama(o, fontes) {
  const porId = Object.fromEntries((fontes || []).map(f => [f.id, f]));
  const itens = [];
  for (const it of Array.isArray(o?.itens) ? o.itens : []) {
    const campo = CAMPOS[it?.campo] ? it.campo : null;
    const f = porId[it?.fonte] || porId.edital;
    const trecho = texto(it?.trecho, 600), valor = texto(it?.valor, 160);
    if (!campo || !valor || !f || !trechoNoTexto(trecho, f.texto)) continue;
    itens.push({ campo, valor, detalhe: texto(it?.detalhe, 200), trecho, ref: texto(it?.ref, 60), fonte: f.id });
  }
  const carreira = [];
  for (const n of Array.isArray(o?.carreira) ? o.carreira : []) {
    const f = porId[n?.fonte];
    const trecho = texto(n?.trecho, 600), valor = texto(n?.valor, 40), nivel = texto(n?.nivel, 60);
    if (!f || !nivel || !/\d/.test(valor) || !trechoNoTexto(trecho, f.texto)) continue;
    carreira.push({ nivel, quando: texto(n?.quando, 120), valor, trecho, fonte: f.id });
  }
  return {
    cargo: texto(o?.cargo, 120), orgao: texto(o?.orgao, 160),
    site: siteOficial(o?.site),
    itens, carreira,
  };
}

// Só aceita o site do órgão se for de um domínio público (o mesmo filtro do intermediário).
export function siteOficial(url) {
  try {
    const u = new URL(/^https?:\/\//i.test(url || '') ? url : 'https://' + String(url || '').trim());
    return /\.(gov|jus|leg|mp|def|mil|edu|org)\.br$/i.test(u.hostname) ? u.origin : '';
  } catch { return ''; }
}

// Varredura: dos links de uma página do órgão, os que provavelmente falam de
// carreira, salário e regras do servidor. Só do mesmo site, sem repetir.
const BOAS = [
  [/tabela.{0,20}(venciment|remunera|salari|subsidio)/, 6], [/plano.{0,15}(cargo|carreira)/, 6], [/estrutura.{0,5}remunerat/, 6],
  [/(venciment|remunera|subsidio)/, 4], [/cargos? efetivos?/, 4], [/carreira|progressao|promocao funcional/, 3], [/estatuto|regime juridico/, 3],
  [/teletrabalho|home ?office|trabalho remoto/, 4], [/previdenc|rpps|aposentad/, 3], [/beneficio|auxilio/, 3],
  [/adicional de qualificacao|gratificac|titulacao|especializac|pos.?graduac/, 4],
  [/nomeac|convocac|homologac|concursos? anterior|concursos? realizados|cadastro de reserva|excedente|resultado final/, 4],
  [/servidor|recursos humanos|gestao de pessoas|\brh\b|quadro de pessoal|\bpessoal\b/, 2], [/concurso/, 2],
  [/transparenc/, 2], [/legislac|\blei\b|\bleis\b|resoluc|portaria/, 1],
];
const RUINS = /noticia|evento|galeria|foto|video|login|entrar|facebook|instagram|twitter|youtube|whatsapp|mailto:|tel:|javascript:|\b(jpg|png|gif|zip|docx?|xlsx?)$/;

// O mesmo órgão: o próprio site ou um subdomínio dele
// (transparencia.italva.rj.gov.br é de italva.rj.gov.br).
export function mesmoOrgao(host, base) {
  const h = String(host || '').toLowerCase().replace(/^www\./, ''), b = String(base || '').toLowerCase().replace(/^www\./, '');
  return !!b && (h === b || h.endsWith('.' + b));
}

// Sites que montam o menu com JavaScript chegam sem links úteis: então o
// SIPC tenta os endereços que sites de órgão público costumam ter.
export const CAMINHOS_COMUNS = ['/concursos', '/concurso-publico', '/concursos-publicos', '/transparencia', '/portal-da-transparencia',
  '/servidor', '/servidores', '/recursos-humanos', '/legislacao', '/sitemap.xml'];

export function linksRelevantes(links, base, max = 12) {
  let host;
  try { host = new URL(base).hostname.replace(/^www\./, ''); } catch { return []; }
  const vistos = new Set(), saida = [];
  for (const l of links || []) {
    let u;
    try { u = new URL(l.href, base); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || !mesmoOrgao(u.hostname, host)) continue;
    u.hash = '';
    // No endereço, "-", "_" e "/" separam palavras ("/gestao-de-pessoas").
    let caminho = u.pathname; try { caminho = decodeURIComponent(caminho); } catch (e) {}
    const alvo = normalizar((l.texto || '') + ' ' + caminho.replace(/[-_/.+]+/g, ' ') + (/\.pdf$/i.test(u.pathname) ? ' .pdf' : ''));
    if (RUINS.test(alvo) || vistos.has(u.href)) continue;
    const nota = BOAS.reduce((n, [re, p]) => n + (re.test(alvo) ? p : 0), 0) + (/\.pdf$/i.test(u.pathname) ? 1 : 0);
    if (nota < 2) continue;
    vistos.add(u.href); saida.push({ url: u.href, nota, pdf: /\.pdf$/i.test(u.pathname) });
  }
  return saida.sort((a, b) => b.nota - a.nota).slice(0, max);
}

// Endereços do mapa do site (sitemap.xml): páginas e, num índice, outros mapas.
export function lerSitemap(xml) {
  const locs = [...String(xml || '').matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map(m => m[1].replace(/&amp;/g, '&'));
  const indice = /<sitemapindex/i.test(xml || '');
  return { mapas: indice ? locs : [], paginas: indice ? [] : locs };
}

// Trechos de uma página longa que interessam ao panorama, para caber na IA.
const PALAVRAS = /venciment|remunera|subsidio|salari|r\$|nivel|classe|padrao|referencia|progress|promoc|carreira|auxilio|beneficio|teletrabalho|remoto|previdenc|rpps|jornada|horas semanais|atribuic|lotac|requisito|estagio probatorio|gratificac|adicional de qualificacao|titulacao|especializac|mestrado|doutorado|nomead|nomeac|convocad|convocac|homolog|cadastro de reserva|excedente/;
export function trechosUteis(texto, cargo, maxChars = 12000) {
  const cargoN = normalizar(cargo).split(' ').filter(p => p.length > 3);
  const blocos = String(texto || '').split(/\n{2,}|(?<=\.)\s+(?=[A-ZÁÉÍÓÚ])/).map(b => b.trim()).filter(b => b.length > 20);
  const nota = b => { const n = normalizar(b); return (PALAVRAS.test(n) ? 2 : 0) + cargoN.filter(p => n.includes(p)).length; };
  const bons = blocos.map((b, i) => ({ b, i, n: nota(b) })).filter(x => x.n >= 2);
  let total = 0; const saida = [];
  for (const x of bons.sort((a, b) => b.n - a.n)) { if (total + x.b.length > maxChars) continue; saida.push(x); total += x.b.length; }
  return saida.sort((a, b) => a.i - b.i).map(x => x.b).join('\n');
}

// "Last-Modified" do site ou data escrita no texto ("publicada em 12/03/2025", "2024").
export function dataDaFonte(ultimaModificacao, texto) {
  const lm = ultimaModificacao ? new Date(ultimaModificacao) : null;
  if (lm && !isNaN(lm)) return lm.toISOString().slice(0, 10);
  const m = /(\d{2})\/(\d{2})\/(20\d{2})/.exec(String(texto || ''));
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  const anos = (String(texto || '').match(/\b20[0-3]\d\b/g) || []).map(Number).filter(a => a <= new Date().getFullYear());
  return anos.length ? `${Math.max(...anos)}-01-01` : '';
}

// Site do órgão citado no edital: o domínio público que mais aparece, fora
// os das bancas (o edital fala muito do site da banca).
const DOMINIO_BANCA = /(fgv|vunesp|fcc|ibfc|cesgranrio|cebraspe|cespe|idecan|aocp|consulplan|fundatec|quadrix|ibade|objetiva|selecon|ibam|fepese|cetro|iades|institutoaocp)\./;
export function sitesNoEdital(texto) {
  const contagem = new Map();
  for (const m of String(texto || '').matchAll(/(?:https?:\/\/)?((?:[a-z0-9-]+\.)+(?:gov|jus|leg|mp|def|mil|edu|org)\.br)\b/gi)) {
    const host = m[1].toLowerCase().replace(/^www\./, '');
    if (DOMINIO_BANCA.test(host)) continue;
    contagem.set(host, (contagem.get(host) || 0) + 1);
  }
  return [...contagem.entries()].sort((a, b) => b[1] - a[1]).map(([h]) => 'https://' + h);
}

// Link para a inscrição: o endereço escrito no edital mais perto da palavra
// "inscrição" (normalmente a página do concurso no site da banca).
export function linkInscricao(texto) {
  const t = String(texto || ''), achados = [];
  for (const m of t.matchAll(/\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+\.(?:br|com|org|net)(?:\/[^\s)"'<>,;]*)?/gi)) {
    const url = m[0].replace(/[.)]+$/, '');
    const perto = normalizar(t.slice(Math.max(0, m.index - 250), m.index + url.length + 120));
    let nota = 0;
    if (/inscri/.test(perto)) nota += 3;
    if (DOMINIO_BANCA.test(url.toLowerCase())) nota += 2;
    if (/concurso|selecao|processo/.test(url.toLowerCase())) nota += 1;
    if (/@/.test(t.slice(Math.max(0, m.index - 1), m.index))) continue; // e-mail
    if (nota >= 3) achados.push({ url: /^https?:\/\//i.test(url) ? url : 'https://' + url, nota, i: m.index });
  }
  achados.sort((a, b) => b.nota - a.nota || a.i - b.i);
  return achados.length ? achados[0].url : '';
}

// Campos que o edital não trouxe: a varredura do site do órgão procura só eles e a carreira.
// Benefício e gratificação têm vários itens: o site do órgão sempre pode completar.
export const faltando = itens => Object.keys(CAMPOS).filter(c => !VARIOS.includes(c) && !(itens || []).some(i => i.campo === c));

export const idPanorama = (orgao, cargo) => ('p__' + normalizar(orgao + '__' + cargo).replace(/[^a-z0-9_]+/g, '-')).slice(0, 140);
