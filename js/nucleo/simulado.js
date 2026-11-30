// Simulado (v1.18), decidido com o Victor em 30/11/2026:
// - tamanho à escolha do aluno (10, 20, 30 ou a prova completa do edital);
// - o edital todo, cada matéria na proporção do peso (tópico não estudado também cai);
// - cronômetro proporcional ao tempo da prova, entrega sozinho, uma pausa;
// - resultado: nota, acerto por matéria, tempo por questão, erros viram revisão,
//   evolução entre simulados e, só com fonte, a comparação com a nota de corte.
// Regras puras, testadas em tests/simulado.test.js.

export const TAMANHOS = [10, 20, 30];
export const MIN_POR_QUESTAO = 3;   // sem o tempo do edital: 3 min por questão
export const MAX_SIMULADOS = 30;    // histórico guardado na trilha
export const POR_CHAMADA = 5;       // questões por chamada à IA

// Divide o total entre as matérias pelo peso (maiores restos primeiro) e, em
// cada matéria, entre tópicos: primeiro os já estudados que mais pedem
// atenção, depois os outros, sem repetir tópico enquanto houver tópico livre.
// Devolve [{materia, topico, qtd}], com qtd de 1 a POR_CHAMADA.
export function distribuir(materias, total, { feito = {}, acerto = {}, chave = (m, t) => m + '::' + t, sortear = Math.random } = {}) {
  const mats = (materias || []).filter(m => m && (m.topicos || []).length);
  if (!mats.length || !(total > 0)) return [];
  const pesos = mats.map(m => Math.max(0, Number(m.peso) || 1));
  const soma = pesos.reduce((a, b) => a + b, 0) || mats.length;
  const brutas = pesos.map(p => total * (p || (soma === mats.length ? 1 : 0)) / soma);
  const qtd = brutas.map(Math.floor);
  let falta = total - qtd.reduce((a, b) => a + b, 0);
  brutas.map((b, i) => [b - Math.floor(b), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (falta > 0) { qtd[i]++; falta--; } });

  const saida = [];
  mats.forEach((m, i) => {
    let n = qtd[i]; if (!n) return;
    const embaralhados = [...m.topicos].map(t => [t, sortear()]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
    const prioridade = t => { const c = chave(m.nome, t), a = acerto[c]; return feito[c] ? (a != null ? a : 100) : 101; };
    const ordem = embaralhados.sort((a, b) => prioridade(a) - prioridade(b));
    const porTopico = new Map();
    for (let k = 0; n > 0; k++) {
      const t = ordem[k % ordem.length];
      const ja = porTopico.get(t) || 0;
      // Volta ao início só quando todos os tópicos já têm questão; no máximo POR_CHAMADA por tópico.
      if (ja >= POR_CHAMADA && k >= ordem.length * POR_CHAMADA) break;
      if (ja >= POR_CHAMADA) continue;
      porTopico.set(t, ja + 1); n--;
    }
    porTopico.forEach((q, t) => saida.push({ materia: m.nome, topico: t, qtd: q }));
  });
  return saida;
}

// Número de questões e minutos da prova, lidos do texto do panorama/edital
// ("60 questões", "4 horas", "3h30", "210 minutos"). null quando não há.
export function provaDoEdital(texto) {
  const t = String(texto || '').toLowerCase();
  const q = t.match(/(\d{2,3})\s*(?:quest(?:õ|o)es|itens)/);
  let min = null;
  const hm = t.match(/(\d)\s*h(?:oras?)?\s*(?:e\s*)?(\d{1,2})\s*(?:min|m\b)/);
  const h = t.match(/(\d(?:[.,]\d)?)\s*(?:horas?|h\b)/);
  const m = t.match(/(\d{2,3})\s*minutos/);
  if (hm) min = Number(hm[1]) * 60 + Number(hm[2]);
  else if (h) min = Math.round(parseFloat(h[1].replace(',', '.')) * 60);
  else if (m) min = Number(m[1]);
  const questoes = q ? Number(q[1]) : null;
  return { questoes: questoes && questoes <= 200 ? questoes : null, minutos: min && min >= 30 && min <= 600 ? min : null };
}

// Minutos do simulado: proporcional ao tempo da prova; sem ele, 3 min por questão.
export function tempoDoSimulado(total, prova = {}) {
  const porQ = prova.questoes && prova.minutos ? prova.minutos / prova.questoes : MIN_POR_QUESTAO;
  return Math.max(5, Math.round(total * porQ));
}

// Correção: respostas[k] é o índice marcado (ou null). Devolve o resultado
// guardado na trilha e, por tópico, o que vai para o registro de acertos.
export function corrigir(questoes, respostas, segundos = 0) {
  const porMateria = {}, porTopico = {};
  let acertos = 0, respondidas = 0;
  (questoes || []).forEach((q, k) => {
    const r = respostas ? respostas[k] : null, certo = r === q.c;
    if (r !== null && r !== undefined) respondidas++;
    if (certo) acertos++;
    const pm = porMateria[q.materia] = porMateria[q.materia] || [0, 0]; pm[1]++; if (certo) pm[0]++;
    const c = q.chave || (q.materia + '::' + q.topico);
    const pt = porTopico[c] = porTopico[c] || { acertos: 0, total: 0 }; pt.total++; if (certo) pt.acertos++;
  });
  const total = (questoes || []).length;
  return {
    total, acertos, respondidas,
    nota: total ? Math.round(acertos / total * 1000) / 10 : 0,
    porMateria, porTopico,
    segPorQuestao: total ? Math.round(segundos / total) : 0,
    segundos: Math.round(segundos),
  };
}

// O que fica guardado no histórico (curto: só números).
export function paraHistorico(res, dataISO) {
  return { data: dataISO, total: res.total, acertos: res.acertos, nota: res.nota, seg: res.segundos, porMateria: res.porMateria };
}
export function guardarNoHistorico(lista, item) {
  return [...(lista || []), item].slice(-MAX_SIMULADOS);
}

// Evolução: nota de cada simulado, média dos últimos 5 e diferença para o anterior.
export function evolucao(lista) {
  const L = (lista || []).filter(s => s && s.total);
  if (!L.length) return null;
  const ult = L[L.length - 1], ant = L[L.length - 2];
  const ultimos = L.slice(-5);
  return {
    notas: L.map(s => s.nota),
    media: Math.round(ultimos.reduce((a, s) => a + s.nota, 0) / ultimos.length * 10) / 10,
    diferenca: ant ? Math.round((ult.nota - ant.nota) * 10) / 10 : null,
    quantos: L.length,
  };
}

// Nota de corte: só com fonte. A nota do simulado é em % de acerto; a nota de
// corte também precisa estar em % (ou nota e total de pontos, para converter).
export function validarCorte(c) {
  if (!c) return null;
  const fonte = String(c.fonte || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  const ano = String(c.ano || '').trim().slice(0, 4);
  const nota = Number(String(c.nota ?? '').replace(',', '.'));
  const maximo = c.maximo === '' || c.maximo == null ? 100 : Number(String(c.maximo).replace(',', '.'));
  if (!fonte || fonte.length < 3) return null;
  if (!(nota > 0) || !(maximo > 0) || nota > maximo) return null;
  return { nota, maximo, pct: Math.round(nota / maximo * 1000) / 10, fonte, ano: /^\d{4}$/.test(ano) ? ano : '' };
}
export function comparaCorte(notaPct, corte) {
  const c = validarCorte(corte);
  if (!c) return null;
  const dif = Math.round((notaPct - c.pct) * 10) / 10;
  return { ...c, dif, acima: dif >= 0 };
}

// v1.18.2: o aluno configura o simulado. Tamanho livre (5 a 120 questões) e a
// prova real (questões e duração) informada por ele quando o edital não diz.
export const TAMANHO_MIN = 5, TAMANHO_MAX = 120;
export function tamanhoValido(n) {
  const x = Math.round(Number(n));
  return Number.isFinite(x) && x >= TAMANHO_MIN && x <= TAMANHO_MAX ? x : null;
}
// Prova informada pelo aluno: questões (5 a 200) e duração em horas e minutos (10 min a 10 h).
export function validarProva(p) {
  if (!p) return null;
  const questoes = Math.round(Number(p.questoes));
  const minutos = Math.round(Number(p.horas || 0) * 60 + Number(p.minutos || 0));
  if (!(questoes >= 5 && questoes <= 200)) return null;
  if (!(minutos >= 10 && minutos <= 600)) return null;
  return { questoes, minutos };
}
// A prova que vale: a do aluno (ele pode corrigir o edital) ou a do edital.
export function provaQueVale(doEdital, doAluno) {
  const a = validarProva(doAluno && { questoes: doAluno.questoes, minutos: doAluno.minutos });
  if (a) return { ...a, origem: 'aluno' };
  if (doEdital && doEdital.questoes) return { questoes: doEdital.questoes, minutos: doEdital.minutos || null, origem: 'edital' };
  return { questoes: null, minutos: null, origem: null };
}
