// Trocar o edital ou o cargo de uma trilha sem perder o progresso (v1.14).
// Regras puras, testadas em tests/troca.test.js.
//
// O progresso é guardado pela chave "matéria::tópico". Um edital novo pode
// mudar o nome da matéria, a escrita do tópico ou a ordem: o SIPC procura o
// par de cada tópico antigo no edital novo e leva o progresso para a chave
// nova. Tópico que saiu do edital fica guardado (não some o histórico), mas
// sai do plano e das revisões.

const sep = '::';
const PARADAS = new Set('a o e de da do das dos em no na nos nas um uma para por com sem ao aos as os que se sua seu suas seus ou nao conceito conceitos nocao nocoes nocoes geral gerais basico basicos'.split(' '));
export const normalizar = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const palavras = s => new Set(normalizar(s).split(' ').filter(p => p.length >= 3 && !PARADAS.has(p)).map(p => p.replace(/(oes|aes|ais|es|s)$/, '')));

export function parecido(a, b) {
  const A = palavras(a), B = palavras(b);
  if (!A.size || !B.size) return normalizar(a) === normalizar(b) ? 1 : 0;
  let comum = 0; A.forEach(p => { if (B.has(p)) comum++; });
  return comum / (A.size + B.size - comum); // Jaccard
}
export const SEMELHANCA_MINIMA = 0.6;

const topicosDe = materias => (materias || []).flatMap(m => (m.topicos || []).map(t => ({ materia: m.nome, topico: t, chave: m.nome + sep + t })));

// Para cada tópico antigo, o tópico novo equivalente (ou nenhum).
// Ordem: mesma matéria e mesmo tópico; mesmo tópico em outra matéria (matéria
// renomeada); o tópico mais parecido, de preferência na matéria parecida.
export function mapearTopicos(antigas, novas) {
  const velhos = topicosDe(antigas), livres = topicosDe(novas);
  const usados = new Set(), mapa = {};
  const pegar = (v, n) => { mapa[v.chave] = n.chave; usados.add(n.chave); };
  const tentar = (filtro) => velhos.forEach(v => {
    if (mapa[v.chave]) return;
    const n = livres.find(x => !usados.has(x.chave) && filtro(v, x));
    if (n) pegar(v, n);
  });
  tentar((v, n) => normalizar(v.materia) === normalizar(n.materia) && normalizar(v.topico) === normalizar(n.topico));
  tentar((v, n) => normalizar(v.topico) === normalizar(n.topico));
  // Parecidos: o melhor par acima do mínimo, com bônus se a matéria também é parecida.
  velhos.forEach(v => {
    if (mapa[v.chave]) return;
    let melhor = null, nota = 0;
    for (const n of livres) {
      if (usados.has(n.chave)) continue;
      const s = parecido(v.topico, n.topico) + (parecido(v.materia, n.materia) >= 0.5 ? 0.1 : 0);
      if (s > nota) { nota = s; melhor = n; }
    }
    if (melhor && nota >= SEMELHANCA_MINIMA) pegar(v, melhor);
  });
  return mapa;
}

// O que muda, para mostrar antes de confirmar. estudados: chaves com progresso.
export function compararEditais(antigas, novas, estudados = new Set()) {
  const mapa = mapearTopicos(antigas, novas);
  const velhos = topicosDe(antigas), novosT = topicosDe(novas);
  const destinos = new Set(Object.values(mapa));
  const ficam = velhos.filter(v => mapa[v.chave]).map(v => ({ ...v, para: mapa[v.chave], estudado: estudados.has(v.chave) }));
  const saem = velhos.filter(v => !mapa[v.chave]).map(v => ({ ...v, estudado: estudados.has(v.chave) }));
  const entram = novosT.filter(n => !destinos.has(n.chave));
  return { mapa, ficam, saem, entram, renomeados: ficam.filter(f => f.chave !== f.para).length };
}

// Chaves com algum progresso no estado.
export function chavesEstudadas(E) {
  const s = new Set(Object.keys((E && E.feito) || {}));
  ((E && E.revisoes) || []).forEach(r => s.add(r.chave));
  ((E && E.questoes) || []).forEach(q => s.add(q.chave));
  return s;
}

// Leva o progresso para as chaves novas. Revisões de tópicos que saíram vão
// para "revisoesArquivadas" (saem do plano, o histórico fica). Devolve um
// estado novo; o original não muda.
export function migrarEstado(E, mapa, chavesNovas) {
  const novo = JSON.parse(JSON.stringify(E || {}));
  const vai = c => mapa[c] || c;
  const existe = new Set(chavesNovas || Object.values(mapa));
  // feito: data mais recente vence se dois antigos caírem no mesmo novo
  const feito = {};
  Object.entries(novo.feito || {}).forEach(([c, d]) => { const n = vai(c); if (!feito[n] || d > feito[n]) feito[n] = d; });
  novo.feito = feito;
  const ativas = [], arquivadas = novo.revisoesArquivadas || [];
  (novo.revisoes || []).forEach(r => {
    const n = mapa[r.chave];
    if (n) { const [m, ...t] = n.split(sep); ativas.push({ ...r, chave: n, materia: m, topico: t.join(sep) }); }
    else if (existe.has(r.chave)) ativas.push(r);
    else arquivadas.push({ ...r, arquivadaEm: new Date().toISOString().slice(0, 10) });
  });
  // Duas revisões no mesmo tópico novo: fica a mais avançada.
  const porChave = {};
  ativas.forEach(r => { const x = porChave[r.chave]; if (!x || (r.etapa || 0) > (x.etapa || 0)) porChave[r.chave] = r; });
  novo.revisoes = Object.values(porChave);
  novo.revisoesArquivadas = arquivadas;
  novo.questoes = (novo.questoes || []).map(q => ({ ...q, chave: vai(q.chave) }));
  // "Continuar de onde parou": só os que continuam, com a chave nova.
  const parcial = {};
  Object.entries(novo.parcial || {}).forEach(([c, p]) => {
    const n = mapa[c]; if (!n) return;
    const [m, ...t] = n.split(sep);
    parcial[n] = p && p.estudo ? { ...p, estudo: { ...p.estudo, chave: n, mat: m, topico: t.join(sep) } } : p;
  });
  novo.parcial = parcial;
  const rasc = {};
  Object.entries(novo.rascunhos || {}).forEach(([k, v]) => { const i = k.indexOf('#'); const c = i < 0 ? k : k.slice(0, i); rasc[vai(c) + (i < 0 ? '' : k.slice(i))] = v; });
  novo.rascunhos = rasc;
  return novo;
}

export const chavesDe = materias => topicosDe(materias).map(t => t.chave);
