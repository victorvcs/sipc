// A IA às vezes erra o formato. O app só aceita o que bate com o esperado e
// devolve sempre o mesmo formato normalizado para as telas.
import { listaDeCargos } from './trechocargo.js?v=1.19.2';

const exigir = (cond, msg) => { if (!cond) throw new Error(msg); };
const texto = v => typeof v === 'string' && v.trim().length > 0;

// Sem o cargo a IA leria o edital inteiro, com as matérias de todos os cargos.
export const cargoValido = c => String(c || '').trim().length >= 3;

export function validarEdital(o) {
  if (o?.cargoEncontrado === false) {
    const cargos = listaDeCargos(o.cargosNoTexto);
    throw Object.assign(new Error(cargos.length ? 'Não encontrei esse cargo no edital. Escolha abaixo o cargo como ele aparece no edital.' : 'Não encontrei esse cargo no edital. Confira como ele está escrito.'),
      { definitivo: true, cargoNaoEncontrado: true, cargos });
  }
  exigir(o && Array.isArray(o.materias) && o.materias.length, 'a IA não devolveu nenhuma matéria');
  const materias = o.materias.filter(m => texto(m.nome)).map(m => ({
    nome: m.nome.trim(), peso: Number(m.peso) > 0 ? Number(m.peso) : 1, faixa: '',
    topicos: (Array.isArray(m.topicos) ? m.topicos : []).map(String).map(t => t.trim()).filter(Boolean),
  }));
  exigir(materias.length, 'a IA não devolveu nenhuma matéria com nome');
  materias.forEach(m => { if (!m.topicos.length) m.topicos = ['Conteúdo geral de ' + m.nome]; });
  return {
    nome: texto(o.nome) ? o.nome.trim() : 'Minha trilha',
    banca: texto(o.banca) ? o.banca.trim() : null,
    dataProva: /^\d{4}-\d{2}-\d{2}$/.test(o.dataProva || '') ? o.dataProva : '',
    materias,
  };
}

// O modelo às vezes devolve {pergunta, resposta} onde se pediu [pergunta, resposta].
// Normaliza os dois jeitos (e descarta itens quebrados) para a tela nunca
// receber um formato que derrube o render. Vale também para o cache, que
// pode ter sido gravado por uma versão antiga ou adulterado.
const par = (x, a, b) => Array.isArray(x) ? x : (x && typeof x === 'object') ? [x[a] ?? Object.values(x)[0], x[b] ?? Object.values(x)[1]] : null;
const listaDeTextos = v => (Array.isArray(v) ? v : v == null ? [] : [v]).filter(i => i != null && typeof i !== 'object').map(String).filter(t => t.trim());

export function validarConteudo(o) {
  for (const k of ['historia', 'resumo5', 'pergunta']) exigir(texto(o?.[k]), 'conteúdo sem ' + k);
  const lista = v => (Array.isArray(v) ? v : []);
  const resumo1 = lista(o.resumo1).map(x => par(x, 'rotulo', 'itens')).filter(p => p && texto(String(p[0] ?? '')))
    .map(([r, i]) => [String(r), listaDeTextos(i)]);
  const flashcards = lista(o.flashcards).map(x => par(x, 'pergunta', 'resposta')).filter(p => p && texto(String(p[0] ?? '')) && texto(String(p[1] ?? '')))
    .map(([q, a]) => [String(q), String(a)]);
  const analogias = listaDeTextos(o.analogias), checklist = listaDeTextos(o.checklist);
  // O Flash-Lite às vezes embrulha o mapa num colchete a mais: [[centro, ramos]].
  const mapa = Array.isArray(o.mapa) && o.mapa.length === 1 && Array.isArray(o.mapa[0]) ? o.mapa[0] : o.mapa;
  const m = Array.isArray(mapa) ? mapa : (mapa && typeof mapa === 'object') ? [mapa.centro, mapa.ramos] : null;
  exigir(m && texto(m[0]) && Array.isArray(m[1]), 'conteúdo sem mapa');
  const ramos = m[1].map(r => par(r, 'ramo', 'folhas')).filter(r => r && texto(String(r[0] ?? ''))).map(([r, f]) => [String(r), listaDeTextos(f)]).slice(0, 6);
  for (const [k, v] of Object.entries({ resumo1, analogias, checklist, flashcards, mapa: ramos })) exigir(v.length, 'conteúdo sem ' + k);
  return { pergunta: o.pergunta, historia: o.historia, resumo5: o.resumo5, resumo1, analogias, checklist, flashcards,
           mapa: [String(m[0]), ramos], tempo: Math.min(60, Math.max(5, Number(o.tempo) || 15)) };
}

// v1.19.2: o Gemini às vezes muda a forma da resposta: devolve a lista solta
// ([{...}] em vez de {"questoes":[...]}), as alternativas em campos
// alternativa_a…alternativa_e e o gabarito como letra. Isso derrubava a leva
// inteira ("resposta incompleta") e o aluno ficava sem questões. Agora o app
// aceita essas variações e descarta só a questão que vier quebrada.
const LETRAS = 'ABCDE';
function alternativasDe(q) {
  if (Array.isArray(q?.alternativas)) return q.alternativas.map(a => typeof a === 'object' && a ? (a.texto ?? a.text ?? Object.values(a)[0]) : a);
  if (q?.alternativas && typeof q.alternativas === 'object') return Object.values(q.alternativas);
  const soltas = LETRAS.split('').map(l => q?.['alternativa_' + l.toLowerCase()] ?? q?.['alternativa' + l] ?? q?.[l]);
  const n = soltas.findIndex(v => v === undefined);
  return n === -1 ? soltas : soltas.slice(0, n);
}
function gabaritoDe(c) {
  if (Number.isInteger(c)) return c;
  const s = String(c ?? '').trim();
  if (/^\d$/.test(s)) return Number(s);
  const m = s.match(/^\(?([A-Ea-e])\)?$/);
  return m ? LETRAS.indexOf(m[1].toUpperCase()) : -1;
}
// Aproveita as questões boas; só falha se nenhuma servir (com o motivo da primeira).
function aproveitar(lista, montar, vazio) {
  const ok = [], erros = [];
  for (const x of lista) { try { ok.push(montar(x)); } catch (e) { erros.push(e); } }
  if (!ok.length) throw erros[0] || new Error(vazio);
  return ok;
}

export function validarQuestoes(o, { formato, qtd }) {
  if (formato === 'certoErrado') {
    // Lista solta: de blocos ({itens}) ou direto dos itens ({afirmacao}).
    const blocos = Array.isArray(o) ? (o.some(b => Array.isArray(b?.itens)) ? o : [{ itens: o }]) : o?.blocos;
    exigir(Array.isArray(blocos) && blocos.length, 'sem blocos de itens');
    const itens = aproveitar(blocos.flatMap(b => (b?.itens || []).map(i => [b, i])), ([b, i]) => {
      const certo = typeof i.certo === 'boolean' ? i.certo : /^(certo|c|true|verdadeiro)$/i.test(String(i.certo ?? i.gabarito ?? '').trim()) ? true
        : /^(errado|e|false|falso)$/i.test(String(i.certo ?? i.gabarito ?? '').trim()) ? false : null;
      exigir(texto(i.afirmacao) && certo !== null && texto(i.justificativa), 'item incompleto');
      return { ce: true, base: b.base || '', comando: b.comando || '', enun: i.afirmacao, alts: ['Certo', 'Errado'], c: certo ? 0 : 1, just: i.justificativa };
    }, 'sem itens');
    return itens.slice(0, qtd);
  }
  const n = formato === 'multipla4' ? 4 : 5;
  const questoes = Array.isArray(o) ? o : o?.questoes;
  exigir(Array.isArray(questoes) && questoes.length, 'sem questões');
  return aproveitar(questoes, q => {
    exigir(texto(q?.enunciado), 'questão sem enunciado');
    const alts = alternativasDe(q);
    exigir(alts.length === n && alts.every(a => texto(String(a ?? ''))), 'questão com número errado de alternativas');
    const c = gabaritoDe(q.correta);
    exigir(c >= 0 && c < n && texto(q.justificativa), 'questão sem gabarito válido');
    return { enun: q.enunciado, alts: alts.map(String), c, just: q.justificativa };
  }, 'sem questões').slice(0, qtd);
}
