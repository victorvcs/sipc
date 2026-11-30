// Regras puras da busca de vídeos. Cada busca gasta 1% da cota diária, então
// são no máximo 3 tentativas, e a duração aberta usa o que já veio delas.
const SEG_MIN = 180, SEG_MAX = 1800;       // 3 a 30 minutos
const ABERTO_MIN = 60, ABERTO_MAX = 7200;  // 1 minuto a 2 horas

// "Conceitos de produtividade, eficiência e eficácia" → "Conceitos de produtividade"
export function topicoCurto(topico) {
  const limpo = String(topico || '').replace(/^[\d.\s)–-]+/, '').trim();
  return limpo.split(/[,;:(]|\s[–-]\s/)[0].trim().split(/\s+/).slice(0, 6).join(' ');
}

// Do mais específico para o mais amplo, sem repetir busca igual. Nome longo de
// matéria zera a busca, então ela sai primeiro; "concurso" mantém o assunto.
export function tentativasBusca(materia, topico) {
  return [...new Set([`${topico} ${materia} aula concurso`, `${topico} aula concurso`, `${topicoCurto(topico)} aula concurso`])];
}

// As regras da API do YouTube não deixam guardar dados dos vídeos por mais de
// 30 dias. Cada período de 30 dias usa uma chave nova no cache, então nada é
// reaproveitado depois do prazo; o admin apaga os documentos vencidos.
export const DIAS_CACHE_VIDEOS = 30;
const MS_CACHE = DIAS_CACHE_VIDEOS * 86400000;
export const periodoVideos = (agora = Date.now()) => Math.floor(agora / MS_CACHE);
export function videosVencidos(criadoEm, agora = Date.now()) {
  const t = Date.parse(criadoEm || '');
  return isNaN(t) || agora - t > MS_CACHE;
}

/* ---------- coerência com o tópico (v1.13) ----------
   Até a v1.12 a escolha olhava só duração e visualizações, e vinham vídeos
   de enquete e outros fora do assunto (reporte do Victor, 29/11/2026). Agora
   o vídeo só entra se o título e a descrição falarem do tópico, e o que não
   é aula (shorts, enquete, vlog, react, motivação) fica de fora. Melhor não
   mostrar vídeo do que mostrar um errado. */

const PARADAS = new Set(('a o e de da do das dos em no na nos nas um uma uns umas para por pelo pela pelos pelas com sem ' +
  'sobre entre ao aos as os que se sua seu suas seus ou nao mais menos como sua ' +
  'conceito conceitos nocao nocoes nocoes aspecto aspectos geral gerais basico basicos basica basicas introducao ' +
  'principal principais tipo tipos parte partes estudo estudos tema temas assunto assuntos item itens ' +
  'aula aulas concurso concursos questao questoes resumo resumos completo completa').split(' '));

const semAcento = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const raiz = p => { const s = p.replace(/(oes|aes|ais|eis|is|es|s)$/, m => p.length - m.length >= 3 ? '' : m); return s.length > 5 ? s.slice(0, 5) : s; };

// "Atos administrativos: espécies" → ["ato", "admin", "espec"]
export function palavrasChave(texto) {
  const siglas = (String(texto || '').match(/\b[A-ZÁÉÍÓÚÇ]{2,6}\b/g) || []).map(semAcento);
  const palavras = semAcento(texto).split(/[^a-z0-9]+/).filter(p => p.length >= 3 && !PARADAS.has(p) && !/^\d+$/.test(p));
  return [...new Set([...siglas, ...palavras].map(raiz))];
}

const NAO_E_AULA = /#?\bshorts?\b|\benquete|\bvlog\b|\breact\b|\bmotiva|rotina de estudo|como (eu )?passei|fui aprovad|sorteio|unboxing|\bmeme|\bpegadinha|\bprank\b|trailer|\bpodcast\b|\bcorte\b/;

export function naoEAula(v) {
  return NAO_E_AULA.test(semAcento(v.t)) || (v.cat && ['10', '17', '20', '23', '24'].includes(String(v.cat))); // música, esporte, jogos, comédia, entretenimento
}

// Quanto do tópico o vídeo cobre. O núcleo do tópico (até o primeiro
// separador) precisa aparecer: no título ao menos uma palavra, e no título,
// na descrição ou nas tags todas (até 2 palavras) ou 60% (3 ou mais).
export function coerencia(v, topico) {
  const nucleo = palavrasChave(topicoCurto(topico));
  const chave = nucleo.length ? nucleo : palavrasChave(topico);
  if (!chave.length) return { ok: true, nota: 0 };
  const palavrasDe = txt => new Set(palavrasChave(txt));
  const titulo = palavrasDe(v.t), resto = palavrasDe([v.d, ...(v.tags || [])].join(' '));
  const noTitulo = chave.filter(p => titulo.has(p)).length;
  const emAlgumLugar = chave.filter(p => titulo.has(p) || resto.has(p)).length;
  const precisa = chave.length <= 2 ? chave.length : Math.ceil(chave.length * 0.6);
  const ok = noTitulo >= 1 && emAlgumLugar >= precisa;
  return { ok, nota: noTitulo * 2 + emAlgumLugar };
}

// Idioma declarado pelo canal: outro idioma fica de fora (vídeo sem idioma passa).
const outroIdioma = v => { const l = semAcento(v.lang || ''); return !!l && !l.startsWith('pt'); };

function melhores(lista, min, max, topico) {
  return lista
    .filter(v => v.seg >= min && v.seg <= max && !naoEAula(v) && !outroIdioma(v))
    .map(v => ({ v, c: topico ? coerencia(v, topico) : { ok: true, nota: 0 } }))
    .filter(x => x.c.ok)
    // Primeiro o que mais fala do tópico; entre parecidos, o mais visto.
    .sort((a, b) => b.c.nota - a.c.nota || b.v.views - a.v.views)
    .slice(0, 5)
    .map(x => x.v);
}
export const selecionarVideos = (lista, topico) => melhores(lista, SEG_MIN, SEG_MAX, topico);
export const selecionarAberto = (lista, topico) => melhores(lista, ABERTO_MIN, ABERTO_MAX, topico);

// O que vai para o cache: só o que a tela mostra (descrição e tags servem só para escolher).
export const paraCache = v => ({ id: v.id, t: v.t, c: v.c, seg: v.seg, views: v.views });
