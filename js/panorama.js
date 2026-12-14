// Panorama do concurso (v1.13). Duas etapas:
// 1. Do edital: o que o próprio edital diz (salário inicial, vagas, carga,
//    requisito…), cada dado com o trecho e a página para conferir.
// 2. Do site oficial do órgão: o que faltou e a carreira (tabela de
//    vencimentos, plano de cargos, teletrabalho), lido pelo intermediário
//    grátis (worker/) e guardado por órgão e cargo para todos os alunos.
// As regras puras estão em js/nucleo/panorama.js.
import * as ia from './ia.js?v=1.19.3';
import { lerArquivo } from './leitura.js?v=1.19.3';
import { lerPanoramaOrgao, gravarPanoramaOrgao } from './store.js?v=1.19.3';
import { trechosUteis, linksRelevantes, dataDaFonte, sitesNoEdital, faltando, idPanorama, siteOficial, paginaDoTrecho, lerSitemap, linkInscricao, CAMINHOS_COMUNS } from './nucleo/panorama.js?v=1.19.3';

export const PROXY = 'https://sipc-panorama.victorvcs-bf1.workers.dev/buscar?url=';
const MAX_PAGINAS = 10, MAX_PDFS = 3, MAX_TEXTO_FONTE = 9000, MAX_TEXTO_TOTAL = 36000;
// Guardado do site do órgão vale 90 dias: depois, varre de novo (salário muda).
const DIAS_VALIDADE = 90;

/* ---------- etapa 1: edital ---------- */

// texto: edital inteiro; paginas: texto de cada página (PDF), para "Conferir no edital".
export async function doEdital({ texto, paginas, cargo }) {
  const corpo = String(texto || '');
  // Cabeçalho (órgão e site costumam estar no começo) + os blocos que falam do cargo e da remuneração.
  const fonte = { id: 'edital', rotulo: 'edital', texto: corpo.slice(0, 4000) + '\n[…]\n' + trechosUteis(corpo, cargo, 22000) };
  const p = await ia.extrairPanorama({ fontes: [fonte], cargo });
  // A IA lê uma parte; a página e a conferência usam o edital inteiro.
  p.itens.forEach(i => { i.pagina = paginas && paginas.length ? paginaDoTrecho(i.trecho, paginas) : null; });
  p.site = p.site || sitesNoEdital(corpo)[0] || '';
  p.inscricao = linkInscricao(corpo);
  return p;
}

/* ---------- etapa 2: site oficial do órgão ---------- */

async function buscar(url) {
  const r = await fetch(PROXY + encodeURIComponent(url));
  if (!r.ok) { let m = ''; try { m = (await r.json()).erro; } catch (e) {} throw new Error(m || 'o site do órgão não respondeu (' + r.status + ')'); }
  return { tipo: r.headers.get('X-Tipo') || (/xml/.test(r.headers.get('Content-Type') || '') ? 'xml' : ''), url: r.headers.get('X-Url-Final') || url, modificado: r.headers.get('X-Modificado') || '', r };
}

// Página HTML → texto legível + links.
function lerHtml(html, base) {
  const d = new DOMParser().parseFromString(html, 'text/html');
  d.querySelectorAll('script,style,noscript,svg,iframe,nav,footer,header form').forEach(e => e.remove());
  const links = [...d.querySelectorAll('a[href]')].map(a => ({ href: a.getAttribute('href'), texto: a.textContent.trim().slice(0, 120) }));
  const titulo = (d.title || '').trim().slice(0, 140);
  const texto = (d.body ? d.body.innerText || d.body.textContent : '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n\n').trim();
  return { titulo, texto, links: links.map(l => ({ ...l, href: new URL(l.href, base).href })).filter(l => l.href) };
}

async function lerFonte(url) {
  const b = await buscar(url);
  if (b.tipo === 'pdf') {
    const blob = await b.r.blob();
    const lido = await lerArquivo(new File([blob], 'fonte.pdf', { type: 'application/pdf' }));
    const texto = lido.completo || lido.texto || '';
    return { url: b.url, titulo: decodeURIComponent(b.url.split('/').pop() || 'documento.pdf'), texto, links: [], data: dataDaFonte(b.modificado, texto.slice(0, 3000)) };
  }
  const html = await b.r.text();
  const h = lerHtml(html, b.url);
  return { url: b.url, titulo: h.titulo, texto: h.texto, links: h.links, data: dataDaFonte(b.modificado, h.texto.slice(0, 4000)) };
}

// Endereços promissores do mapa do site (até 2 mapas de um índice).
async function doSitemap(raiz) {
  try {
    const b = await buscar(raiz + '/sitemap.xml');
    if (b.tipo !== 'xml') return [];
    let { mapas, paginas } = lerSitemap(await b.r.text());
    for (const m of mapas.filter(u => linksRelevantes([{ href: u }], raiz).length || /pages?|paginas?|conteudo|content/i.test(u)).slice(0, 2)) {
      try { const s = await buscar(m); if (s.tipo === 'xml') paginas = paginas.concat(lerSitemap(await s.r.text()).paginas); } catch (e) {}
    }
    return linksRelevantes(paginas.map(href => ({ href, texto: '' })), raiz, 10);
  } catch (e) { return []; }
}

// Varre o site com uma fila por prioridade: o mapa do site, a página inicial e,
// a cada página lida, os links dela (3 níveis). Para no limite de páginas e PDFs.
export async function varrer(site, cargo, aoAvancar) {
  const lidas = [], vistas = new Set(), fila = [];
  const enfileirar = (links, nivel) => links.forEach(l => { if (!vistas.has(l.url) && !fila.some(x => x.url === l.url)) fila.push({ ...l, nivel }); });
  // Site montado por JavaScript devolve a mesma "casca" em qualquer endereço:
  // página com o texto igual a uma já lida não conta nem vai para a IA.
  const textos = new Set();
  const ler = async url => { vistas.add(url); try { const f = await lerFonte(url); const k = f.texto.replace(/\s+/g, ' ').trim(); if (textos.has(k)) return null; textos.add(k); lidas.push(f); return f; } catch (e) { return null; } };
  aoAvancar && aoAvancar('Abrindo o site do órgão');
  const inicio = await ler(site);
  if (!inicio) throw new Error('não consegui abrir o site do órgão');
  const raizSite = new URL(inicio.url).origin;
  const doInicio = linksRelevantes(inicio.links, inicio.url, 15);
  enfileirar(doInicio, 1);
  const doMapa = await doSitemap(raizSite);
  enfileirar(doMapa, 1);
  // Menu montado por JavaScript (comum em prefeituras): sem links úteis na
  // página inicial nem mapa do site, tenta os endereços de costume.
  if (doInicio.length + doMapa.length < 3)
    enfileirar(CAMINHOS_COMUNS.filter(c => !/sitemap/.test(c)).map(c => ({ url: raizSite + c, nota: 1.5, pdf: false })), 1);
  let paginas = 0, pdfs = 0;
  while (fila.length && (paginas < MAX_PAGINAS || pdfs < MAX_PDFS)) {
    fila.sort((a, b) => b.nota - a.nota);
    const l = fila.shift();
    if (vistas.has(l.url) || (l.pdf ? pdfs >= MAX_PDFS : paginas >= MAX_PAGINAS)) continue;
    aoAvancar && aoAvancar(l.pdf ? 'Lendo um PDF do órgão' : 'Procurando a tabela de salários e o plano de carreira');
    const f = await ler(l.url);
    if (!f) continue;
    l.pdf ? pdfs++ : paginas++;
    if (l.nivel < 3) enfileirar(linksRelevantes(f.links, f.url, 10), l.nivel + 1);
  }
  return lidas;
}

export async function doOrgao({ orgao, cargo, site, itensDoEdital, uid, aoAvancar }) {
  const raiz = siteOficial(site);
  if (!raiz) return null;
  const id = idPanorama(orgao || raiz, cargo);
  const salvo = await lerPanoramaOrgao(id).catch(() => null);
  if (salvo && salvo.json && Date.now() - Date.parse(salvo.criadoEm) < DIAS_VALIDADE * 86400000) {
    try { return JSON.parse(salvo.json); } catch (e) { /* guardado com defeito: varre de novo */ }
  }
  const lidas = await varrer(raiz, cargo, aoAvancar);
  let total = 0;
  const fontes = lidas.map((f, i) => ({ id: 's' + (i + 1), rotulo: (f.titulo || f.url) + ' · ' + f.url, texto: trechosUteis(f.texto, cargo, MAX_TEXTO_FONTE), url: f.url, titulo: f.titulo, data: f.data }))
    .filter(f => f.texto.length > 80)
    .filter(f => (total += f.texto.length) <= MAX_TEXTO_TOTAL);
  // Nada legível: quase sempre um site montado por JavaScript, que o intermediário não lê.
  if (!fontes.length) return { site: raiz, itens: [], carreira: [], fontes: [], varridas: lidas.length, semTexto: true };
  aoAvancar && aoAvancar('Conferindo cada dado na fonte');
  const p = await ia.extrairPanorama({ fontes, cargo, campos: [...faltando(itensDoEdital), 'beneficio', 'gratificacao', 'historico'] });
  const usadas = new Set([...p.itens, ...p.carreira].map(x => x.fonte));
  const resultado = {
    site: raiz, itens: p.itens, carreira: p.carreira, varridas: lidas.length,
    fontes: fontes.filter(f => usadas.has(f.id)).map(({ id, url, titulo, data }) => ({ id, url, titulo, data })),
  };
  if (uid) gravarPanoramaOrgao(id, { json: JSON.stringify(resultado).slice(0, 60000), orgao: String(orgao || '').slice(0, 200), cargo: String(cargo || '').slice(0, 200), site: raiz, uid, criadoEm: new Date().toISOString() }).catch(() => {});
  return resultado;
}
