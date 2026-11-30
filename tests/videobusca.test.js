import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topicoCurto, tentativasBusca, selecionarVideos, selecionarAberto } from '../js/nucleo/videobusca.js';

test('topicoCurto corta no primeiro separador', () => {
  assert.equal(topicoCurto('Conceitos de produtividade, eficiência, eficácia e competitividade'), 'Conceitos de produtividade');
  assert.equal(topicoCurto('1.2 Atos administrativos: espécies'), 'Atos administrativos');
  assert.equal(topicoCurto('Controle (interno e externo)'), 'Controle');
});

test('topicoCurto limita a 6 palavras', () => {
  assert.equal(topicoCurto('um dois três quatro cinco seis sete oito'), 'um dois três quatro cinco seis');
});

test('tentativasBusca vai do específico ao amplo, com no máximo 3 buscas', () => {
  const t = tentativasBusca('Administração', 'Conceitos de produtividade, eficiência');
  assert.deepEqual(t, ['Conceitos de produtividade, eficiência Administração aula concurso',
    'Conceitos de produtividade, eficiência aula concurso', 'Conceitos de produtividade aula concurso']);
});

test('tentativasBusca não repete busca igual', () => {
  assert.equal(new Set(tentativasBusca('Direito', 'Crase')).size, tentativasBusca('Direito', 'Crase').length);
});

const v = (seg, views) => ({ id: 'x', seg, views });

test('selecionarVideos fica entre 3 e 30 minutos, do mais visto para o menos visto', () => {
  const r = selecionarVideos([v(100, 900), v(600, 10), v(900, 50), v(4000, 800)]);
  assert.deepEqual(r.map(x => x.views), [50, 10]);
});

test('selecionarAberto aceita aula longa e descarta vídeo curtíssimo', () => {
  const r = selecionarAberto([v(30, 900), v(4000, 800), v(9000, 700)]);
  assert.deepEqual(r.map(x => x.views), [800]);
});

test('seleção traz no máximo 5 vídeos', () => {
  assert.equal(selecionarVideos(Array.from({ length: 8 }, (_, i) => v(600, i))).length, 5);
});

test('cache de vídeos vale por no máximo 30 dias', async () => {
  const { periodoVideos, videosVencidos } = await import('../js/nucleo/videobusca.js');
  const agora = Date.parse('2026-11-08T12:00:00Z'), dia = 86400000;
  assert.equal(videosVencidos(new Date(agora - 29 * dia).toISOString(), agora), false);
  assert.equal(videosVencidos(new Date(agora - 31 * dia).toISOString(), agora), true);
  assert.equal(videosVencidos(undefined, agora), true);
  assert.notEqual(periodoVideos(agora), periodoVideos(agora + 30 * dia));
  assert.equal(periodoVideos(agora), periodoVideos(agora + 1000));
});

/* coerência com o tópico (v1.13): reporte de vídeos de enquete fora do assunto */
import { palavrasChave, coerencia, naoEAula, paraCache } from '../js/nucleo/videobusca.js';

const vid = (t, extra = {}) => ({ id: 'abcdefghijk', t, c: 'Canal', seg: 900, views: 1000, d: '', tags: [], ...extra });

test('palavras-chave sem palavras vazias, com raiz e siglas', () => {
  assert.deepEqual(palavrasChave('Atos administrativos: espécies'), ['atos', 'admin', 'espec'].map(p => p === 'atos' ? 'ato' : p));
  assert.ok(palavrasChave('Noções de LGPD').includes('lgpd'));
  assert.ok(!palavrasChave('Conceitos básicos de aula').length);
});

test('vídeo de enquete e shorts ficam de fora, mesmo muito vistos', () => {
  assert.ok(naoEAula(vid('ENQUETE: qual concurso você vai fazer?')));
  assert.ok(naoEAula(vid('Atos administrativos #shorts')));
  assert.ok(naoEAula(vid('Minha rotina de estudos para concurso')));
  assert.ok(naoEAula(vid('Aula boa', { cat: '24' })));
  assert.ok(!naoEAula(vid('Atos administrativos: aula completa', { cat: '27' })));
});

test('título sem nada do tópico não entra', () => {
  assert.equal(coerencia(vid('Direito Administrativo: licitações para concurso'), 'Atos administrativos').ok, false);
  assert.equal(coerencia(vid('Atos administrativos: conceito e atributos'), 'Atos administrativos').ok, true);
  // Singular e plural contam igual.
  assert.equal(coerencia(vid('Ato administrativo para concursos'), 'Atos administrativos: espécies').ok, true);
});

test('descrição e tags completam o que o título não diz', () => {
  const t = 'Controle da Administração Pública: interno e externo';
  assert.equal(coerencia(vid('Controle interno e externo | aula'), 'Controle da Administração Pública').ok, false);
  assert.equal(coerencia(vid('Controle interno e externo | aula', { tags: ['administração pública'] }), t).ok, true);
});

test('seleção: o coerente ganha do mais visto fora do assunto', () => {
  const lista = [
    vid('Enquete: você passaria nesta prova?', { id: 'enquete0001', views: 900000 }),
    vid('Licitações: tudo que cai', { id: 'licitacao01', views: 500000 }),
    vid('Atos administrativos - aula 1', { id: 'atosaula001', views: 2000 }),
    vid('Atributos dos atos administrativos', { id: 'atosaula002', views: 9000 }),
  ];
  const r = selecionarVideos(lista, 'Atos administrativos');
  assert.deepEqual(r.map(x => x.id).sort(), ['atosaula001', 'atosaula002']);
});

test('sem vídeo coerente, nenhum vídeo (melhor do que um errado)', () => {
  assert.deepEqual(selecionarVideos([vid('Enquete da semana'), vid('Vlog do concurseiro')], 'Atos administrativos'), []);
});

test('vídeo em outro idioma fica de fora; sem idioma declarado passa', () => {
  assert.equal(selecionarVideos([vid('Atos administrativos', { lang: 'en' })], 'Atos administrativos').length, 0);
  assert.equal(selecionarVideos([vid('Atos administrativos', { lang: 'pt-BR' })], 'Atos administrativos').length, 1);
});

test('o cache guarda só o que a tela mostra', () => {
  assert.deepEqual(Object.keys(paraCache(vid('x', { d: 'desc', tags: ['a'], cat: '27', lang: 'pt' }))).sort(), ['c', 'id', 'seg', 't', 'views']);
});
