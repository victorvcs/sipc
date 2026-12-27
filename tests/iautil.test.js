import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slug, idConteudo, orcamento, erroTemporario, erroDeCota, erroAppCheck, esperaAntesDeRepetir, resumoErro, criarFila, comTentativas, extrairJSON, embaralhar } from '../js/nucleo/iautil.js';
import { validarConteudo } from '../js/nucleo/validar.js';

const semEspera = async () => {};
test('cota no primeiro modelo passa para o reserva sem esperar', async () => {
  const usados = [], esperas = [];
  const r = await comTentativas({ modelos: ['a', 'b'], dormir: async ms => esperas.push(ms),
    chamar: async m => { usados.push(m); if (m === 'a') throw new Error('[429 ] quota'); return 'ok'; } });
  assert.equal(r, 'ok');
  assert.deepEqual(usados, ['a', 'b']);
  assert.deepEqual(esperas, []);
});
test('cota nos dois modelos espera a janela e tenta de novo', async () => {
  let n = 0;
  const esperas = [];
  const r = await comTentativas({ modelos: ['a', 'b'], dormir: async ms => esperas.push(ms),
    chamar: async () => { if (++n < 3) throw new Error('[429 ] quota'); return 'ok'; } });
  assert.equal(r, 'ok');
  assert.deepEqual(esperas, [61000]);
});
test('resposta inválida é repetida', async () => {
  let n = 0;
  const r = await comTentativas({ modelos: ['a'], dormir: semEspera,
    chamar: async () => { if (++n === 1) throw Object.assign(new Error('conteúdo sem mapa'), { respostaInvalida: true }); return 'ok'; } });
  assert.equal(r, 'ok');
});
test('erro definitivo sobe na hora', async () => {
  let n = 0;
  await assert.rejects(comTentativas({ modelos: ['a', 'b'], dormir: semEspera,
    chamar: async () => { n++; throw new Error('[403 ] App Check'); } }), /403/);
  assert.equal(n, 1);
});
test('tentativas esgotadas guardam a causa', async () => {
  await assert.rejects(comTentativas({ modelos: ['a'], tentativas: 2, dormir: semEspera,
    chamar: async () => { throw new Error('[503 ] overloaded'); } }), e => /ocupado/.test(e.message) && /503/.test(e.causa.message));
});
test('mapa com um nível a mais de colchetes é aceito', () => {
  const base = { historia: 'h', resumo5: 'r', pergunta: 'p', resumo1: [['a', ['b']]], analogias: ['x'], checklist: ['y'], flashcards: [['q', 'r']] };
  const c = validarConteudo({ ...base, mapa: [['Centro', [['Ramo', ['Folha']]]]] });
  assert.deepEqual(c.mapa, ['Centro', [['Ramo', ['Folha']]]]);
});

const URL_IA = 'https://firebasevertexai.googleapis.com/v1beta/projects/sipc-estudos/models/gemini-3.6-flash:generateContent';
const erro429 = Object.assign(new Error(`AI: Error fetching from ${URL_IA}: [429 ] You exceeded your current quota. Please retry in 31.2s.`),
  { code: 'fetch-error', customErrorData: { status: 429 } });

test('resumo do erro mostra o status, sem a URL que escondia a causa', () => {
  assert.equal(resumoErro(erro429).startsWith('[429] fetch-error: You exceeded your current quota'), true);
  assert.ok(!resumoErro(erro429).includes('googleapis'));
  assert.ok(resumoErro(erro429).length <= 150);
});
test('resumo usa a causa guardada quando as tentativas acabam', () => {
  const fim = Object.assign(new Error('o serviço de IA está ocupado'), { causa: erro429 });
  assert.match(resumoErro(fim), /^\[429\]/);
});
test('resumo aguenta erro sem status', () =>
  assert.equal(resumoErro(new Error('a IA devolveu uma resposta vazia')), 'a IA devolveu uma resposta vazia'));
test('falhas passageiras do servidor e da rede também são temporárias', () => {
  for (const m of ['[500 ] Internal', '[502 ] Bad Gateway', '[504 ] Deadline exceeded', `AI: Error fetching from ${URL_IA}: Failed to fetch`, 'Load failed'])
    assert.ok(erroTemporario(new Error(m)), m);
  assert.ok(!erroTemporario(new Error('[400 ] Bad request')));
  assert.ok(!erroTemporario(new Error('[403 ] App Check')));
});
test('cota: espera o tempo que a API pediu', () => {
  assert.ok(erroDeCota(erro429));
  assert.equal(esperaAntesDeRepetir(erro429, 1), 32200);
});
test('cota: lê o retryDelay dos detalhes', () => {
  const e = Object.assign(new Error('[429 ] quota'), { customErrorData: { status: 429, errorDetails: [{ retryDelay: '20s' }] } });
  assert.equal(esperaAntesDeRepetir(e, 1), 21000);
});
test('cota sem prazo informado cobre a janela de 1 minuto', () =>
  assert.equal(esperaAntesDeRepetir(new Error('[429 ] quota'), 1), 61000));
test('cota com prazo longo não fica esperando (é limite do dia)', () =>
  assert.equal(esperaAntesDeRepetir(new Error('[429 ] quota. Please retry in 3600s.'), 1), null));
test('outros erros temporários crescem a cada tentativa', () => {
  assert.equal(esperaAntesDeRepetir(new Error('[503 ] overloaded'), 2), 3000);
});
test('a fila roda uma tarefa por vez, na ordem', async () => {
  const fila = criarFila(), ordem = [];
  let rodando = 0, pico = 0;
  const tarefa = n => async () => { pico = Math.max(pico, ++rodando); await new Promise(r => setTimeout(r, 5)); ordem.push(n); rodando--; return n; };
  assert.deepEqual(await Promise.all([fila(tarefa(1)), fila(tarefa(2)), fila(tarefa(3))]), [1, 2, 3]);
  assert.deepEqual(ordem, [1, 2, 3]);
  assert.equal(pico, 1);
});
test('uma tarefa que falha não trava a fila', async () => {
  const fila = criarFila();
  await assert.rejects(fila(async () => { throw new Error('x'); }));
  assert.equal(await fila(async () => 'ok'), 'ok');
});

test('id do conteúdo sem acento e com banca padrão', () => {
  assert.equal(idConteudo('FGV', 'Língua Portuguesa', 'Crase'), 'fgv__lingua-portuguesa__crase');
  assert.equal(idConteudo('', 'Direito', 'Atos administrativos'), 'geral__direito__atos-administrativos');
  assert.equal(slug('  Ação — Teste! '), 'acao-teste');
});
test('orçamento de tokens nunca abaixo de 8000', () => {
  assert.equal(orcamento(1000), 8000);
  assert.equal(orcamento(6000), 24000);
});
test('503 e 429 são temporários; outros não', () => {
  assert.ok(erroTemporario(new Error('[503] The model is overloaded')));
  assert.ok(erroTemporario(new Error('429 Resource exhausted')));
  assert.ok(!erroTemporario(new Error('App Check token is invalid')));
});
test('extrai JSON cercado por markdown', () =>
  assert.deepEqual(extrairJSON('```json\n{"a":1}\n```'), { a: 1 }));
test('embaralhar mantém a alternativa certa', () => {
  const q = { enun: 'x', alts: ['a', 'b', 'c', 'd', 'e'], c: 2, just: 'j' };
  for (let k = 0; k < 20; k++) {
    const r = embaralhar(q);
    assert.equal(r.alts[r.c], 'c');
    assert.deepEqual([...r.alts].sort(), q.alts);
  }
  const j = { enun: 'x', alts: ['a', 'b', 'c', 'd', 'e'], c: 1, just: 'A alternativa B está correta; a letra E erra e (C) também.' };
  for (let k = 0; k < 20; k++) {
    const r = embaralhar(j), letra = i => 'ABCDE'[r.alts.indexOf(['a', 'b', 'c', 'd', 'e'][i])];
    assert.equal(r.just, `A alternativa ${letra(1)} está correta; a letra ${letra(4)} erra e (${letra(2)}) também.`);
    assert.equal('ABCDE'[r.c], letra(1));
  }
  const ce = { ce: true, alts: ['Certo', 'Errado'], c: 1 };
  assert.equal(embaralhar(ce), ce);
});

test('reconhece o bloqueio do App Check (403 e throttled)', async () => {
  const { erroAppCheck } = await import('../js/nucleo/iautil.js');
  assert.equal(erroAppCheck(new Error('AI: Error fetching from https://x:generateContent: AppCheck: Requests throttled due to previous 403 error. (appCheck/throttled)')), true);
  assert.equal(erroAppCheck(new Error('AppCheck: 403 error. Attempts allowed again after 01d (appCheck/initial-throttle)')), true);
  assert.equal(erroAppCheck(new Error('App attestation failed.')), true);
  assert.equal(erroAppCheck(new Error('[429] RESOURCE_EXHAUSTED quota')), false);
  assert.equal(erroAppCheck(new Error('Failed to fetch')), false);
  assert.equal(erroAppCheck(new Error('[401] fetch-error: Firebase App Check token is invalid. (AI/fetch-error)')), true);
  assert.equal(erroAppCheck(undefined), false);
});

// v1.19.2: o Gemini passou a devolver a lista solta; a regra antiga juntava os objetos e quebrava.
test('extrai lista solta de objetos', () =>
  assert.deepEqual(extrairJSON('[\n {"a":1},\n {"a":2}\n]'), [{ a: 1 }, { a: 2 }]));
test('extrai o primeiro JSON com texto em volta e chaves dentro de textos', () =>
  assert.deepEqual(extrairJSON('Aqui está: {"t":"usa { e } e \\" no texto","n":[1]} Espero ter ajudado {x}'), { t: 'usa { e } e " no texto', n: [1] }));
test('resposta cortada no meio continua sendo erro', () =>
  assert.throws(() => extrairJSON('{"questoes":[{"enunciado":"a"'), SyntaxError));
test('sem JSON nenhum', () => assert.throws(() => extrairJSON('não sei'), /sem JSON/));
test('esquema das questões para a saída estruturada', async () => {
  const { esquemaQuestoes } = await import('../js/nucleo/iautil.js');
  const m = esquemaQuestoes('multipla5');
  assert.deepEqual(m.required, ['questoes']);
  assert.deepEqual(m.properties.questoes.items.required, ['enunciado', 'alternativas', 'correta', 'justificativa']);
  const ce = esquemaQuestoes('certoErrado');
  assert.equal(ce.properties.blocos.items.properties.itens.items.properties.certo.type, 'boolean');
});

// v1.20.1: depois do 403 do App Check, cada clique virava outro "throttled" no registro.
test('trava do App Check: chama a IA uma vez só e marca as repetições como já registradas', async () => {
  const { criarTravaAppCheck, erroAppCheck } = await import('../js/nucleo/iautil.js');
  let chamadas = 0, avisos = 0;
  const trava = criarTravaAppCheck({ aoBloquear: () => avisos++ });
  const bloqueio = () => { chamadas++; throw new Error('AppCheck: Requests throttled due to previous 403 error. Attempts allowed again after 23h:32m:09s (appCheck/throttled)'); };
  await assert.rejects(trava.rodar(bloqueio), e => !e.jaRegistrado && erroAppCheck(e));
  for (let i = 0; i < 4; i++) await assert.rejects(trava.rodar(bloqueio), e => e.jaRegistrado && e.travaAppCheck && erroAppCheck(e));
  assert.equal(chamadas, 1);
  assert.equal(avisos, 1);
  assert.equal(trava.travada, true);
});

test('trava do App Check: outros erros não travam a página', async () => {
  const { criarTravaAppCheck } = await import('../js/nucleo/iautil.js');
  const trava = criarTravaAppCheck();
  await assert.rejects(trava.rodar(async () => { throw new Error('[429] quota'); }));
  assert.equal(trava.travada, false);
  assert.equal(await trava.rodar(async () => 'ok'), 'ok');
});

test('conta os bloqueios da sessão e resume o detalhe para o Admin', async () => {
  const { contarBloqueio, bloqueiosNaSessao, resumoBloqueio } = await import('../js/nucleo/iautil.js');
  const mem = new Map(), armazem = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(bloqueiosNaSessao(armazem), 0);
  assert.equal(contarBloqueio(armazem), 1);
  assert.equal(contarBloqueio(armazem), 2);
  assert.equal(bloqueiosNaSessao(armazem), 2);
  assert.equal(contarBloqueio({ getItem() { throw new Error('bloqueado'); } }), 1);
  assert.equal(resumoBloqueio('error: AppCheck: Requests throttled due to previous 403 error. Attempts allowed again after 23h:32m:09s (appCheck/throttled). (AI/error)'),
    'nova tentativa barrada pelo bloqueio anterior · libera em 23h32');
  assert.equal(resumoBloqueio('AppCheck: 403 error. Attempts allowed again after 1d:00h:00m:00s (appCheck/initial-throttle)'), 'o reCAPTCHA reprovou o navegador (403) · libera em 1d 00h00');
  assert.equal(resumoBloqueio('[401] fetch-error: Firebase App Check token is invalid. (AI/fetch-error)'), 'a IA recusou o token do App Check (o reCAPTCHA reprovou o navegador ao abrir a página)');
  assert.equal(resumoBloqueio(''), '');
});
