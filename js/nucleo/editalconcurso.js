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
export function trechosDoEdital(paginas, maxChars = 30000) {
  const pont = paginas.map((p, i) => {
    const t = normalizar(p); let s = 0;
    for (const [re, peso] of PALAVRAS) s += peso * Math.min(5, (t.match(new RegExp(re.source, 'g')) || []).length);
    if (/conteudo programatico|conhecimentos (basicos|especificos)/.test(t) && !/r\$ ?\d/.test(t)) s -= 15;
    return { i, s };
  }).sort((a, b) => b.s - a.s);
  const escolhidas = []; let total = 0;
  for (const { i, s } of pont) {
    if (s <= 0) break;
    if (total + paginas[i].length > maxChars) continue;
    escolhidas.push(i); total += paginas[i].length;
  }
  return escolhidas.sort((a, b) => a - b).map(i => `[página ${i + 1}]\n${paginas[i]}`).join('\n\n');
}

export function pedidoEdital(texto) {
  return {
    maxTokens: 4000,
    system: 'Você lê editais de concurso público brasileiros e devolve só o que está escrito, sem deduzir nem estimar.',
    user: 'Do trecho de edital abaixo, liste os cargos (ou cargo + especialidade) oferecidos. Para cada um: ' +
      '"nome"; "escolaridade" exigida (fundamental, medio, tecnico ou superior; vazio se o texto não disser); ' +
      '"trechoEscolaridade" copiado literalmente do texto que mostra a exigência; "requisito" curto (ex.: "Bacharel em Direito"); ' +
      '"salario" inicial em reais como número (vencimento, subsídio ou remuneração inicial; null se não houver); "trechoSalario" copiado literalmente com o valor; ' +
      '"vagas" como número (total imediato; null se não houver; cadastro de reserva = 0). ' +
      'Copie os trechos exatamente como estão, com até 200 caracteres. Se não houver o dado, deixe vazio ou null: nunca invente. ' +
      'Responda SOMENTE com JSON: {"cargos":[{"nome":"","escolaridade":"","trechoEscolaridade":"","requisito":"","salario":null,"trechoSalario":"","vagas":null}]}\n\n' + texto,
  };
}

// "R$ 7.526,14" -> 7526.14 (todos os valores do trecho).
export const valoresEmReais = t => [...String(t || '').matchAll(/R\$\s*([\d.]+(?:,\d{2})?)/g)].map(m => Number(m[1].replace(/\./g, '').replace(',', '.')));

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
    const curto = /^R\$\s*[\d.]+,\d{2}$/.test(String(c.trechoSalario || '').trim()) && normalizar(texto).includes(normalizar(c.trechoSalario.trim()));
    if (sal > 0 && c.trechoSalario && (curto || trechoNoTexto(c.trechoSalario, texto)) &&valoresEmReais(c.trechoSalario).some(v => Math.abs(v - sal) < 1)) {
      item.salario = Math.round(sal); item.provas.salario = c.trechoSalario;
    } else if (sal > 0) descartes.push(`${nome}: salário ${sal} sem trecho que o mostre`);
    if (Number.isInteger(c.vagas) && c.vagas >= 0 && c.vagas < 100000) item.vagas = c.vagas;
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
