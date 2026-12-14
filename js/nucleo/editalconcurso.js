// Leitura do edital para o Alerta de concursos (teste de 13/12/2026).
// Tira do edital atual: cargos, escolaridade, salário e vagas de cada cargo.
// Regra de ouro (igual ao Panorama): cada dado traz o trecho copiado do
// edital; se o trecho não estiver no texto lido, o dado é descartado.
import { trechoNoTexto, normalizar } from './panorama.js?v=1.19.1';

export const NIVEIS = ['fundamental', 'medio', 'tecnico', 'superior'];

// Páginas que falam de cargos, requisitos e remuneração, até o limite de
// caracteres, na ordem do edital (a IA lê melhor na ordem).
const PALAVRAS = [
  [/\bdos cargos\b|quadro de vagas|distribuicao das vagas/, 4], [/\brequisitos?\b/, 2], [/escolaridade|nivel superior|nivel medio|ensino (medio|superior|fundamental)|graduacao|bacharel|diploma/, 2],
  [/vencimento|remuneracao|subsidio|salario/, 3], [/r\$ ?\d/, 2], [/\bvagas?\b/, 1], [/\bcargo\b|especialidade/, 1],
];
// Pontua cada página; as que falam de cargos e remuneração ganham mais.
function pontuar(paginas) {
  return paginas.map((p, i) => {
    const t = normalizar(p); let s = 0;
    for (const [re, peso] of PALAVRAS) s += peso * Math.min(5, (t.match(new RegExp(re.source, 'g')) || []).length);
    if (/conteudo programatico|conhecimentos (basicos|especificos)/.test(t) && !/r\$ ?\d/.test(t)) s -= 15;
    return { i, s };
  }).sort((a, b) => b.s - a.s);
}
const comPagina = (paginas, idx) => idx.map(i => `[página ${i + 1}]\n${paginas[i]}`).join('\n\n');

export function trechosDoEdital(paginas, maxChars = 30000) {
  return partesDoEdital(paginas, maxChars, 1)[0] || '';
}

// Edital grande (ex.: Dataprev, 13 perfis): as páginas relevantes não cabem
// numa leitura só. Escolhe até maxPartes × maxChars das mais relevantes e
// divide em partes na ordem do edital, cada uma lida numa chamada da IA.
export function partesDoEdital(paginas, maxChars = 30000, maxPartes = 3) {
  const escolhidas = []; let total = 0;
  for (const { i, s } of pontuar(paginas)) {
    if (s <= 0) break;
    const n = Math.min(paginas[i].length, maxChars);
    if (total + n > maxChars * maxPartes) continue;
    escolhidas.push(i); total += n;
  }
  escolhidas.sort((a, b) => a - b);
  const partes = []; let atual = [], tam = 0;
  for (const i of escolhidas) {
    const n = Math.min(paginas[i].length, maxChars);
    if (atual.length && tam + n > maxChars) { partes.push(atual); atual = []; tam = 0; }
    atual.push(i); tam += n;
  }
  if (atual.length) partes.push(atual);
  return partes.slice(0, maxPartes).map(idx => comPagina(paginas.map(p => p.slice(0, maxChars)), idx));
}

// Junta os cargos lidos em partes: mesmo nome = mesmo cargo; cada campo fica
// com o primeiro valor que veio com prova.
const chaveCargo = n => normalizar(n).replace(/[^a-z0-9]+/g, ' ').trim();
export function juntarCargos(listas) {
  const mapa = new Map();
  for (const lista of listas) for (const c of lista) {
    const k = chaveCargo(c.nome), a = mapa.get(k);
    if (!a) { mapa.set(k, { ...c, provas: { ...c.provas } }); continue; }
    if (!a.escolaridade && c.escolaridade) { a.escolaridade = c.escolaridade; a.requisito = c.requisito; a.provas.escolaridade = c.provas.escolaridade; }
    if (a.salario == null && c.salario != null) { a.salario = c.salario; a.provas.salario = c.provas.salario; }
    if (a.vagas == null && c.vagas != null) a.vagas = c.vagas;
  }
  return [...mapa.values()];
}

export function pedidoEdital(texto, nomesJaLidos = []) {
  return {
    maxTokens: 4000,
    system: 'Você lê editais de concurso público brasileiros e devolve só o que está escrito, sem deduzir nem estimar.',
    user: 'Do trecho de edital abaixo, liste os cargos (ou cargo + especialidade) oferecidos. Para cada um: ' +
      '"nome"; "escolaridade" exigida (fundamental, medio, tecnico ou superior; vazio se o texto não disser); ' +
      '"trechoEscolaridade" copiado literalmente do texto que mostra a exigência; "requisito" curto (ex.: "Bacharel em Direito"); ' +
      '"salario" inicial em reais como número (vencimento, subsídio ou remuneração inicial; null se não houver); "trechoSalario" copiado literalmente com o valor; ' +
      '"vagas" como número (total imediato; null se não houver; cadastro de reserva = 0) e "trechoVagas" copiado literalmente com esse número; se as vagas vêm divididas por cidade ou região sem um total escrito, deixe null (não some). ' +
      (nomesJaLidos.length ? 'Esta é uma parte do edital; cargos já encontrados em outra parte: ' + nomesJaLidos.join('; ') + '. Se for o mesmo cargo, use exatamente o mesmo nome. Se esta parte traz um dado que vale para vários deles (ex.: uma tabela de remuneração do cargo, comum a todos os perfis), repita cada um com esse dado e o mesmo trecho. ' : '') +
      'Copie os trechos exatamente como estão, com até 200 caracteres. Se não houver o dado, deixe vazio ou null: nunca invente. ' +
      'Responda SOMENTE com JSON: {"cargos":[{"nome":"","escolaridade":"","trechoEscolaridade":"","requisito":"","salario":null,"trechoSalario":"","vagas":null,"trechoVagas":""}]}\n\n' + texto,
  };
}

// "R$ 7.526,14" -> 7526.14 (todos os valores do trecho). Tabela de edital às
// vezes traz o valor sem "R$" ("7.312,44", MPES e NAV Brasil): vale também,
// desde que tenha centavos, para não confundir com número de vagas ou ano.
export const valoresEmReais = t => [...String(t || '').matchAll(/R\$\s*([\d.]+(?:,\d{2})?)|(?<![\d.,])(\d{1,3}(?:\.\d{3})*,\d{2})(?![\d,])/g)]
  .map(m => Number((m[1] || m[2]).replace(/\./g, '').replace(',', '.')));

// Mantém só o que tem prova no texto. Devolve também o que caiu, para o teste.
export function validarEdital(o, texto) {
  const cargos = [], descartes = [];
  for (const c of (o && Array.isArray(o.cargos) ? o.cargos : []).slice(0, 80)) {
    const nome = String(c.nome || '').trim().slice(0, 120);
    if (!nome) continue;
    const item = { nome, escolaridade: '', requisito: '', salario: null, vagas: null, provas: {} };
    if (NIVEIS.includes(c.escolaridade) && c.trechoEscolaridade && trechoNoTexto(c.trechoEscolaridade, texto)) {
      item.escolaridade = c.escolaridade; item.requisito = String(c.requisito || '').slice(0, 120); item.provas.escolaridade = c.trechoEscolaridade;
    } else if (c.escolaridade) descartes.push(`${nome}: escolaridade sem trecho no texto`);
    const sal = Number(c.salario);
    // Em tabela, o trecho costuma ser só o valor ("R$ 7.526,14"): curto demais
    // para trechoNoTexto, então basta o valor aparecer igual no texto.
    const curto = /^(R\$\s*)?\d{1,3}(\.\d{3})*,\d{2}$/.test(String(c.trechoSalario || '').trim()) && normalizar(texto).includes(normalizar(c.trechoSalario.trim()));
    if (sal > 0 && c.trechoSalario && (curto || trechoNoTexto(c.trechoSalario, texto)) &&valoresEmReais(c.trechoSalario).some(v => Math.abs(v - sal) < 1)) {
      item.salario = Math.round(sal); item.provas.salario = c.trechoSalario;
    } else if (sal > 0) descartes.push(`${nome}: salário ${sal} sem trecho que o mostre`);
    // Vagas também precisam de prova: o número tem que estar no trecho, e o
    // trecho no texto (evita soma feita pela IA, como na tabela por cidade).
    // Cadastro de reserva (0) vale com trecho que fale em reserva.
    const tv = String(c.trechoVagas || '');
    const numNoTrecho = c.vagas === 0 ? /reserva/i.test(tv) : new RegExp('(^|\\D)' + c.vagas + '(\\D|$)').test(tv);
    if (Number.isInteger(c.vagas) && c.vagas >= 0 && c.vagas < 100000 && numNoTrecho && trechoNoTexto(tv, texto)) { item.vagas = c.vagas; item.provas.vagas = tv; }
    else if (Number.isInteger(c.vagas)) descartes.push(`${nome}: vagas ${c.vagas} sem trecho que as mostre`);
    cargos.push(item);
  }
  return { cargos, descartes };
}

// Resumo para o cartão do alerta: níveis exigidos e faixa de salário.
export function resumoCargos(cargos) {
  const niveis = [...new Set(cargos.map(c => c.escolaridade).filter(Boolean))].sort((a, b) => NIVEIS.indexOf(a) - NIVEIS.indexOf(b));
  const sal = cargos.map(c => c.salario).filter(v => v > 0);
  return { niveis, salarioMin: sal.length ? Math.min(...sal) : null, salarioMax: sal.length ? Math.max(...sal) : null };
}

// Lê o edital inteiro: uma chamada da IA por parte (gerarJSON recebe o
// pedido e devolve o objeto). Cada parte é validada contra o próprio texto.
export async function lerEdital(paginas, gerarJSON, { maxChars = 30000, maxPartes = 3 } = {}) {
  const listas = [], descartes = [], partes = partesDoEdital(paginas, maxChars, maxPartes);
  for (const texto of partes) {
    const nomes = juntarCargos(listas).map(c => c.nome);
    const v = validarEdital(await gerarJSON(pedidoEdital(texto, nomes)), texto);
    listas.push(v.cargos); descartes.push(...v.descartes);
  }
  const cargos = juntarCargos(listas);
  return { cargos, descartes, partes: partes.length, resumo: resumoCargos(cargos) };
}
