// Coleta do alerta de concursos (versão inicial). Gera data/concursos.json.
//
//   node ferramentas/coletar-concursos.mjs            (coleta e grava)
//   node ferramentas/coletar-concursos.mjs --seco     (só mostra o resumo)
//   ... --editais 30      (lê até 30 editais novos com a IA nesta rodada; padrão 15)
//   ... --sem-editais     (não abre os editais; usa só o que já está em data/editais/)
//
// Leitura dos editais (v1.20): precisa da chave do Gemini em
// %USERPROFILE%\.sipc\gemini.json e do pdf.js em %USERPROFILE%\.sipc\ferramentas
// (veja ferramentas/gemini-node.mjs e pdf-node.mjs). Sem a chave, a coleta
// segue e só reaproveita os editais já lidos.
//
// Fontes (só páginas públicas, uma requisição por arquivo, robô identificado):
//   1. Ministério da Gestão (Observatório de Pessoal): planilhas de autorizações
//      de concurso federal. Entram só "Provimento Originário" (concurso novo) e
//      "Contratação Temporária"; "Provimento Adicional/Excepcional" é chamar
//      aprovados de concurso antigo e fica fora. Situação: autorizado.
//   2. FGV Conhecimento: lista "Em andamento" (concursos com edital publicado).
//      Situação: andamento (a lista não diz se a inscrição está aberta).
// Fora por decisão (BACKLOG 19): FCC e IBFC (robots/bloqueio), Vunesp (403 para
// robô em 10/12), Cesgranrio (lista montada por JavaScript), agregadores.
// Regra: nenhum campo é inventado; o que a fonte não traz fica vazio.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { lerEditais } from './editais-coleta.mjs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lerXlsx } from './xlsx-min.mjs';
import { inferirAreas, itemValido, norm } from '../js/nucleo/radar.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const SAIDA = join(RAIZ, 'data', 'concursos.json');
const PASTA_EDITAIS = join(RAIZ, 'data', 'editais');
const UA = 'Mozilla/5.0 (compatible; LousaClubRadar/0.1; coleta semanal de concursos publicos)';
// Data de Brasília (toISOString é UTC e vira o dia seguinte depois das 21h).
const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const MESES = ['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const MGI_PAGINA = 'https://www.gov.br/servidor/pt-br/observatorio-de-pessoal-govbr/autorizacoes-e-provimentos-concursos';
const FGV_LISTA = 'https://conhecimento.fgv.br/concursos';
const JANELA_AUTORIZADO_DIAS = 540; // autorização com mais de ~18 meses: o concurso provavelmente já andou

async function baixar(url, binario) {
  const r = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`${url} respondeu ${r.status}`);
  return binario ? Buffer.from(await r.arrayBuffer()) : r.text();
}

export function dataDoAto(ato) {
  const m = norm(ato).match(/de (\d{1,2})o? de ([a-z]+) de (\d{4})/);
  if (!m || !MESES.includes(m[2])) return '';
  return `${m[3]}-${String(MESES.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}
// NS superior, NI intermediário (médio), NA auxiliar (fundamental): vale o menor exigido.
export function escolaridadeMgi(txt) {
  const t = String(txt).toUpperCase();
  if (/\bN[AI]\b|MEDIO|MÉDIO|FUNDAMENTAL/.test(t)) return 'medio';
  if (/\bNS\b|SUPERIOR/.test(t)) return 'superior';
  return '';
}
const limpar = s => String(s || '').replace(/\s+/g, ' ').trim();
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export function itensMgi(linhas, urlPlanilha) {
  const cab = linhas.findIndex(l => l.some(c => /ÓRGÃO|ORGAO/i.test(c)) && l.some(c => /CARGO/i.test(c)));
  if (cab < 0) return [];
  const col = nome => linhas[cab].findIndex(c => norm(c).includes(nome));
  const C = { orgao: col('orgao'), vinc: col('vinculo'), cargos: col('cargo'), esc: col('escolaridade'), vagas: col('vagas'),
    ato: col('ato'), link: col('link'), tipo: col('tipo') };
  const saida = [];
  for (const l of linhas.slice(cab + 1)) {
    const orgao = limpar(l[C.orgao]), tipo = limpar(l[C.tipo]), link = limpar(l[C.link]);
    if (!orgao || !/origin|temporar/i.test(norm(tipo))) continue;
    const data = dataDoAto(l[C.ato]);
    if (!data || !/^https:\/\//.test(link)) continue; // sem data ou link oficial: não entra
    const cargos = String(l[C.cargos] || '').split(/\r?\n/).map(limpar).filter(Boolean);
    const temporario = /temporar/i.test(norm(tipo));
    const areas = [...new Set([...inferirAreas('', cargos.join(' ')), ...inferirAreas(orgao, '')])]
      .filter(a => a !== 'militar'); // autorização do MGI é sempre cargo civil
    saida.push({
      id: `mgi-${data}-${slug(orgao)}-${slug(cargos[0] || '')}`.slice(0, 120),
      orgao, cargo: cargos.length > 2 ? `${cargos.slice(0, 2).join(', ')} e mais ${cargos.length - 2}` : cargos.join(' e '),
      cargos, situacao: 'autorizado', areas, escolaridade: escolaridadeMgi(l[C.esc]),
      vagas: Number(String(l[C.vagas]).replace(/\D/g, '')) || undefined, uf: [], esfera: 'federal',
      tipo: temporario ? 'Contratação temporária (processo seletivo simplificado)' : 'Concurso público',
      fonte: { nome: 'Ministério da Gestão · autorização no Diário Oficial da União', url: link, data, ato: limpar(l[C.ato]), planilha: urlPlanilha },
      historico: [{ situacao: 'autorizado', data, fonte: link }],
    });
  }
  return saida;
}

const ESTADOS = { acre:'AC', alagoas:'AL', amapa:'AP', amazonas:'AM', bahia:'BA', ceara:'CE', 'distrito federal':'DF', 'espirito santo':'ES', goias:'GO',
  maranhao:'MA', 'mato grosso do sul':'MS', 'mato grosso':'MT', 'minas gerais':'MG', para:'PA', paraiba:'PB', parana:'PR', pernambuco:'PE', piaui:'PI',
  'rio de janeiro':'RJ', 'rio grande do norte':'RN', 'rio grande do sul':'RS', rondonia:'RO', roraima:'RR', 'santa catarina':'SC', 'sao paulo':'SP', sergipe:'SE', tocantins:'TO' };
export function ufDoTitulo(t) {
  const n = norm(t), sigla = t.match(/\/([A-Z]{2})\b/);
  if (sigla && Object.values(ESTADOS).includes(sigla[1])) return [sigla[1]];
  // Estado escrito no título vence; "nacional" só sem estado ("Unificado ... do RS" é estadual).
  for (const [nome, uf] of Object.entries(ESTADOS)) if (new RegExp(`\\b(do|da|de|no|na) ${nome}\\b`).test(n)) return [uf];
  if (/\bnacional\b/.test(n)) return ['BR'];
  return [];
}
export function itensFgv(html, url) {
  const ini = html.indexOf('view-concursos-em-andamento');
  const fim = html.indexOf('tab-pane', ini + 50);
  const bloco = html.slice(ini, fim > ini ? fim : undefined);
  const saida = [], vistos = new Set();
  // Só os links dentro das linhas da lista (views-row); a paginação fica de fora.
  for (const m of bloco.matchAll(/class="views-row"[\s\S]*?<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const titulo = limpar(m[2].replace(/<[^>]+>/g, ''));
    if (!titulo || vistos.has(m[1])) continue; vistos.add(m[1]);
    if (/\bexame\b|resid[eê]ncia|vestibular|\benam\b|\benac\b/i.test(titulo)) continue; // não é concurso para cargo
    // A FGV mantém "em andamento" por anos (nomeações): ano antigo no título sai.
    const anos = (titulo.match(/\b20\d{2}\b/g) || []).map(Number);
    if (anos.length && Math.max(...anos) < Number(hoje.slice(0, 4))) continue;
    const sem = titulo.replace(/^.*?(concurso\s+p[uú]blico|processo\s+seletivo(\s+simplificado)?|sele[cç][aã]o)\s+(para\s+((a|o|as|os)\s+)?)?/i, '');
    const orgao = sem.length >= 4 && !/^(provimento|nacional)/i.test(sem) ? sem : titulo;
    const link = new URL(m[1], url).href;
    saida.push({
      id: `fgv-${slug(m[1])}`, orgao, cargo: 'Vários cargos (veja o edital)', cargos: [], situacao: 'andamento',
      areas: inferirAreas(orgao, ''), banca: 'FGV', uf: ufDoTitulo(titulo),
      fonte: { nome: 'FGV Conhecimento · concursos em andamento', url: link, data: hoje },
      historico: [{ situacao: 'andamento', data: hoje, fonte: link }],
    });
  }
  return saida;
}

async function coletar() {
  const itens = [], fontes = [], falhas = [];
  try {
    const pag = await baixar(MGI_PAGINA);
    const xlsx = [...pag.matchAll(/href="([^"]+\.xlsx[^"]*)"/g)].map(m => m[1]).slice(0, 2); // as duas mais novas
    for (const u of xlsx) {
      const { linhas } = lerXlsx(await baixar(u, true));
      const lim = new Date(Date.parse(hoje) - JANELA_AUTORIZADO_DIAS * 864e5).toISOString().slice(0, 10);
      const novos = itensMgi(linhas, u).filter(c => c.fonte.data >= lim);
      itens.push(...novos); fontes.push({ nome: 'Ministério da Gestão', url: u, itens: novos.length });
    }
  } catch (e) { falhas.push('Ministério da Gestão: ' + e.message); }
  try {
    // A lista tem páginas (?page=0, 1, ...): segue até uma página não trazer nada novo.
    const vistos = new Set();
    for (let pg = 0; pg < 12; pg++) {
      const url = pg ? `${FGV_LISTA}?page=${pg}` : FGV_LISTA;
      const novos = itensFgv(await baixar(url), FGV_LISTA).filter(c => !vistos.has(c.id));
      if (!novos.length) break;
      novos.forEach(c => { c.ordem = vistos.size; vistos.add(c.id); }); itens.push(...novos); // ordem da banca: mais novos primeiro
      await new Promise(r => setTimeout(r, 1500)); // educado com o site
    }
    fontes.push({ nome: 'FGV', url: FGV_LISTA, itens: vistos.size });
  } catch (e) { falhas.push('FGV: ' + e.message); }
  const unicos = [...new Map(itens.filter(itemValido).map(c => [c.id, c])).values()];
  return { geradoEm: hoje, fontes, falhas, concursos: unicos };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = await coletar();
  if (!process.argv.includes('--sem-editais') || existsSync(PASTA_EDITAIS)) {
    const arg = process.argv.indexOf('--editais');
    let limite = process.argv.includes('--sem-editais') ? 0 : (arg > 0 ? Number(process.argv[arg + 1]) || 0 : 15);
    let gerarJSON = null, paginasDoPdf = null;
    if (limite > 0) {
      try {
        ({ paginasDoPdf } = await import('./pdf-node.mjs'));
        const { criarGemini } = await import('./gemini-node.mjs');
        gerarJSON = criarGemini();
      } catch (e) { console.log('Editais: ' + e.message + '\n  (segue só com os editais já lidos)'); limite = 0; }
    }
    const cache = {
      ler: id => { try { return JSON.parse(readFileSync(join(PASTA_EDITAIS, id + '.json'), 'utf8')); } catch { return null; } },
      gravar: (id, o) => { if (process.argv.includes('--seco')) return; mkdirSync(PASTA_EDITAIS, { recursive: true }); writeFileSync(join(PASTA_EDITAIS, id + '.json'), JSON.stringify(o, null, 1)); },
    };
    const rel = await lerEditais(r.concursos, { baixar, paginasDoPdf, gerarJSON, cache, hoje, limite, log: console.log });
    r.editais = rel;
    console.log(`Editais da FGV: ${rel.concursos} concursos · ${rel.lidos} lidos agora · ${rel.doCache} do cache · ${rel.semEdital} sem edital na página · ${rel.adiados} ficaram para a próxima`);
    console.log(`  Cargos: ${rel.cargos} · com salário ${rel.comSalario} · com escolaridade ${rel.comEscolaridade} · com vagas ${rel.comVagas} · dados descartados por falta de trecho: ${rel.descartes}`);
    if (rel.falhas.length) console.log('  Falhas:\n    ' + rel.falhas.join('\n    '));
  }
  console.log(`Concursos: ${r.concursos.length}`); r.fontes.forEach(f => console.log(`  ${f.nome}: ${f.itens}`));
  if (r.falhas.length) console.log('Falhas:\n  ' + r.falhas.join('\n  '));
  if (!process.argv.includes('--seco')) {
    // Se uma fonte falhar, mantém os itens dela da coleta anterior em vez de sumir com eles.
    try {
      const ant = JSON.parse(readFileSync(SAIDA, 'utf8'));
      for (const f of r.falhas) { const pref = f.startsWith('FGV') ? 'fgv-' : 'mgi-'; r.concursos.push(...ant.concursos.filter(c => c.id.startsWith(pref))); }
    } catch {}
    mkdirSync(dirname(SAIDA), { recursive: true });
    writeFileSync(SAIDA, JSON.stringify(r, null, 1));
    console.log('Gravado em data/concursos.json');
  }
}
