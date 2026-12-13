// Vídeos por tópico, tocando dentro do app (antes o link abria o YouTube em
// outra aba). A busca usa a API do YouTube com uma chave restrita ao domínio
// do SIPC; o resultado de cada tópico vai para um cache compartilhado no
// Firestore (videos/{id}), porque a cota gratuita é de ~100 buscas por dia
// para o projeto inteiro e o mesmo tópico serve para todos os alunos.
import { YOUTUBE_KEY } from './firebase.js?v=1.19.2';
import { lerVideos, gravarVideos, apagarVideosVencidos } from './store.js?v=1.19.2';
import { slug } from './nucleo/iautil.js?v=1.19.2';
import { tentativasBusca, selecionarVideos, selecionarAberto, periodoVideos, videosVencidos, paraCache } from './nucleo/videobusca.js?v=1.19.2';

export const temChave = () => !!YOUTUBE_KEY;
// O período entra na chave: depois de 30 dias a busca é refeita (regra do YouTube).
// "v2" (v1.13): as listas guardadas antes da regra de coerência não valem mais.
const idVideos = (materia, topico) => `${slug(materia)}__${slug(topico)}__v2__p${periodoVideos()}`;
const ID_OK = /^[A-Za-z0-9_-]{11}$/;

// "PT1H2M3S" → segundos
export function duracaoISO(iso) {
  const m = String(iso || '').match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
}

async function api(caminho, params) {
  const url = 'https://www.googleapis.com/youtube/v3/' + caminho + '?' + new URLSearchParams({ ...params, key: YOUTUBE_KEY });
  const r = await fetch(url);
  if (!r.ok) throw new Error(r.status === 403 ? 'a cota diária de vídeos acabou; amanhã volta' : 'não consegui buscar os vídeos (' + r.status + ')');
  return r.json();
}

async function buscarUmaVez(q) {
  const busca = await api('search', { part: 'snippet', type: 'video', maxResults: '12', q,
    relevanceLanguage: 'pt', regionCode: 'BR', safeSearch: 'strict', videoEmbeddable: 'true' });
  const ids = (busca.items || []).map(i => i.id && i.id.videoId).filter(id => ID_OK.test(id || ''));
  if (!ids.length) return [];
  const det = await api('videos', { part: 'snippet,contentDetails,statistics', id: ids.join(',') });
  return (det.items || []).map(v => ({
    id: v.id, t: String(v.snippet.title || '').slice(0, 160), c: String(v.snippet.channelTitle || '').slice(0, 80),
    seg: duracaoISO(v.contentDetails && v.contentDetails.duration), views: +(v.statistics && v.statistics.viewCount) || 0,
    // Só para conferir se o vídeo é do assunto; não vão para o cache.
    d: String(v.snippet.description || '').slice(0, 1500), tags: (v.snippet.tags || []).slice(0, 30),
    cat: v.snippet.categoryId || '', lang: v.snippet.defaultAudioLanguage || v.snippet.defaultLanguage || '',
  })).filter(v => ID_OK.test(v.id));
}

// Até 5 aulas de 3 a 30 minutos que falam do tópico (título e descrição),
// das mais coerentes para as menos; entre parecidas, a mais vista.
// Se nenhuma tentativa achar, abre a duração sobre o que já veio.
async function buscarNoYouTube(materia, topico) {
  const achados = new Map();
  for (const q of tentativasBusca(materia, topico)) {
    (await buscarUmaVez(q)).forEach(v => achados.set(v.id, v));
    const certos = selecionarVideos([...achados.values()], topico);
    if (certos.length) return certos.map(paraCache);
  }
  return selecionarAberto([...achados.values()], topico).map(paraCache);
}

// Admin: apaga do cache os vídeos guardados há mais de 30 dias.
export const limparVencidos = () => apagarVideosVencidos(c => videosVencidos(c));

export async function obterVideos({ materia, topico, uid }) {
  const id = idVideos(materia, topico);
  const salvo = await lerVideos(id).catch(() => null);
  if (salvo && Array.isArray(salvo.itens) && !videosVencidos(salvo.criadoEm)) return salvo.itens.filter(v => v && ID_OK.test(v.id));
  if (!YOUTUBE_KEY) return null; // sem chave configurada: o app mostra o aviso
  const itens = await buscarNoYouTube(materia, topico);
  if (uid && itens.length) gravarVideos(id, { itens, materia: String(materia).slice(0, 300), topico: String(topico).slice(0, 300), uid, criadoEm: new Date().toISOString() }).catch(() => {});
  return itens;
}
