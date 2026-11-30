import { test } from 'node:test';
import assert from 'node:assert/strict';
import { htmlParaTexto, frases, porExtenso, roteiroTeoria, roteiroQuestoes, roteiroRevisao, inicioDaSecao, vozesPtBr, escolherVoz, vozRobotizada, vozNatural, materiaDeIdioma, nomeDaVoz, proximaVelocidade, velocidadeTxt, MAX_TRECHO } from '../js/nucleo/fala.js';

test('HTML vira texto com pausa entre blocos', () => {
  const t = htmlParaTexto('<h3>1. Conceito</h3><p>O ato é <b>válido</b> &amp; eficaz.</p><ul><li>um</li><li>dois</li></ul>');
  assert.equal(t, '1. Conceito. O ato é válido & eficaz. um. dois.');
});

test('tabela é lida linha a linha com o cabeçalho', () => {
  const t = htmlParaTexto('<p>Compare:</p><table><tr><th>Tipo</th><th>Prazo</th></tr><tr><td>Recurso</td><td>10 dias</td></tr><tr><td>Revisão</td><td>5 anos</td></tr></table>');
  assert.match(t, /Tabela\. Tipo: Recurso; Prazo: 10 dias\. Tipo: Revisão; Prazo: 5 anos\./);
});

test('abreviações de concurso por extenso', () => {
  assert.equal(porExtenso('art. 37 da CF/88, § 1º, inc. II'), 'artigo 37 da Constituição Federal de 1988, parágrafo 1º, inciso II');
  assert.equal(porExtenso('arts. 5 e 6'), 'artigos 5 e 6');
  assert.equal(porExtenso('Lei nº 8.112'), 'Lei número 8.112');
});

test('"art." não quebra a frase no meio', () => {
  assert.deepEqual(frases('Veja o art. 5 da lei. Depois, o resto.'), ['Veja o artigo 5 da lei.', 'Depois, o resto.']);
});

test('frase longa é dividida sem passar do limite', () => {
  const longa = Array.from({ length: 60 }, (_, i) => 'palavra' + i).join(' ') + ', mais um pedaço, e outro pedaço final.';
  const f = frases(longa);
  assert.ok(f.length > 1);
  assert.ok(f.every(x => x.length <= MAX_TRECHO), f.map(x => x.length).join(','));
  assert.equal(f.join(' ').replace(/\s+/g, ' '), longa);
});

test('título numerado não vira uma fala só com o número', () => {
  assert.deepEqual(frases('1. Elementos. Competência e forma. Lei 8.112 vale.'), ['1, Elementos.', 'Competência e forma.', 'Lei 8.112 vale.']);
});

test('ignora pedaços sem letra nem número', () => {
  assert.deepEqual(frases('... . !'), []);
  assert.deepEqual(frases(''), []);
});

const C = {
  pergunta: 'O que é ato administrativo?',
  historia: '<p>Ana trabalha na prefeitura.</p>',
  resumo1: [['Conceito', ['manifestação', 'unilateral']], ['Atributos', 'presunção']],
  resumo5: '<h3>1. Elementos</h3><p>Competência, finalidade e forma.</p>',
  analogias: ['O ato é como uma receita.'],
  checklist: ['Sei os 5 elementos'],
  flashcards: [['Quais os atributos?', 'PATI']],
};

test('roteiro da teoria segue a ordem da tela, com o título de cada seção', () => {
  const r = roteiroTeoria(C);
  assert.deepEqual([...new Set(r.map(t => t.secao))], ['Pergunta do tópico', 'Storytelling', 'Resumo em 1 minuto', 'Resumo em 5 minutos', 'Analogias']);
  assert.equal(r[0].texto, 'Pergunta do tópico.');
  assert.ok(r.some(t => t.texto === 'Conceito: manifestação, unilateral.'));
  assert.ok(r.some(t => t.texto === 'Atributos: presunção.'));
});

test('seção vazia fica de fora', () => {
  const r = roteiroTeoria({ ...C, historia: '', analogias: [] });
  assert.ok(!r.some(t => t.secao === 'Storytelling' || t.secao === 'Analogias'));
  assert.deepEqual(roteiroTeoria(null), []);
});

const Q = [
  { enun: 'Sobre o ato, assinale:', alts: ['um', 'dois', 'três', 'quatro', 'cinco'], c: 2, just: 'Porque três.' },
  { ce: true, base: 'Maria pediu licença.', comando: 'Julgue.', enun: 'A licença é ato vinculado.', alts: ['Certo', 'Errado'], c: 0, just: 'É vinculada.' },
];

test('questões: nunca leem o gabarito antes da correção', () => {
  const r = roteiroQuestoes(Q).map(t => t.texto).join(' ');
  assert.match(r, /Alternativa C: três/);
  assert.match(r, /Texto-base: Maria pediu licença/);
  assert.match(r, /Certo ou errado\?/);
  assert.doesNotMatch(r, /Gabarito|Porque três|É vinculada/);
});

test('questões: depois da correção, leem o gabarito e o comentário', () => {
  const r = roteiroQuestoes(Q, true).map(t => t.texto).join(' ');
  assert.match(r, /Gabarito: letra C\. Porque três\./);
  assert.match(r, /Gabarito: Certo\. É vinculada\./);
});

test('revisão lê a pergunta do flashcard, não a resposta', () => {
  const r = roteiroRevisao(C).map(t => t.texto).join(' ');
  assert.match(r, /Quais os atributos\?/);
  assert.doesNotMatch(r, /PATI/);
});

test('pular seção para frente e para trás', () => {
  const r = roteiroTeoria(C);
  const ini = s => r.findIndex(t => t.secao === s);
  assert.equal(inicioDaSecao(r, ini('Storytelling'), 1), ini('Resumo em 1 minuto'));
  assert.equal(inicioDaSecao(r, r.length - 1, 1), r.length);
  // No começo de uma seção, volta para a anterior; no meio, volta ao começo dela.
  assert.equal(inicioDaSecao(r, ini('Resumo em 1 minuto'), -1), ini('Storytelling'));
  assert.equal(inicioDaSecao(r, ini('Resumo em 1 minuto') + 2, -1), ini('Resumo em 1 minuto'));
  assert.equal(inicioDaSecao(r, 0, -1), 0);
});

const VOZES = [
  { name: 'Google US English', lang: 'en-US' },
  { name: 'Microsoft Daniel - Portuguese (Brazil)', lang: 'pt-BR', localService: true },
  { name: 'Microsoft Francisca Online (Natural) - Portuguese (Brazil)', lang: 'pt-BR', localService: false },
  { name: 'Google português do Brasil', lang: 'pt-BR', localService: false },
  { name: 'Joana', lang: 'pt-PT' },
];

test('vozes do Brasil, a natural antes da robotizada', () => {
  const l = vozesPtBr(VOZES).map(v => v.name);
  assert.equal(l.length, 3);
  assert.equal(l[0], 'Microsoft Francisca Online (Natural) - Portuguese (Brazil)');
  assert.equal(l[1], 'Google português do Brasil');
  assert.equal(l[2], 'Microsoft Daniel - Portuguese (Brazil)');
});

test('no Chrome do Windows, a do Google ganha da Maria', () => {
  const chrome = [
    { name: 'Microsoft Daniel - Portuguese (Brazil)', lang: 'pt-BR', localService: true },
    { name: 'Microsoft Maria - Portuguese (Brazil)', lang: 'pt-BR', localService: true },
    { name: 'Google português do Brasil', lang: 'pt-BR', localService: false },
  ];
  assert.equal(escolherVoz(chrome).name, 'Google português do Brasil');
  assert.equal(vozesPtBr(chrome)[1].name, 'Microsoft Maria - Portuguese (Brazil)');
  assert.ok(vozRobotizada(chrome[1]));
  assert.ok(!vozRobotizada(chrome[2]));
});

test('escolhe a voz salva, senão a melhor, senão qualquer português', () => {
  assert.equal(escolherVoz(VOZES, 'Microsoft Daniel - Portuguese (Brazil)').name, 'Microsoft Daniel - Portuguese (Brazil)');
  assert.match(escolherVoz(VOZES, 'sumiu').name, /Francisca/);
  assert.equal(escolherVoz([{ name: 'Joana', lang: 'pt-PT' }]).name, 'Joana');
  assert.equal(escolherVoz([]), null);
});

const EDGE = [
  { name: 'Microsoft Antônio Online (Natural) - Portuguese (Brazil)', lang: 'pt-BR', localService: false },
  { name: 'Microsoft Francisca Online (Natural) - Portuguese (Brazil)', lang: 'pt-BR', localService: false },
  { name: 'Microsoft Thalita multilíngue Online (Natural) - Portuguese (Brazil)', lang: 'pt-BR', localService: false },
  { name: 'Microsoft Maria - Portuguese (Brazil)', lang: 'pt-BR', localService: true },
];

test('no Edge, uma feminina Natural; em matéria de idioma, a multilíngue', () => {
  assert.match(escolherVoz(EDGE).name, /Francisca/);
  assert.match(escolherVoz(EDGE, null, { idioma: true }).name, /Thalita/);
  // A voz que o aluno escolheu vale mesmo em inglês.
  assert.match(escolherVoz(EDGE, EDGE[0].name, { idioma: true }).name, /Antônio/);
  // Sem multilíngue, segue a melhor.
  assert.match(escolherVoz(EDGE.slice(0, 2), null, { idioma: true }).name, /Francisca/);
  assert.ok(vozNatural(EDGE[2]) && !vozNatural(EDGE[3]));
  assert.equal(nomeDaVoz(EDGE[2]), 'Thalita multilíngue');
  assert.equal(nomeDaVoz(EDGE[0]), 'Antônio');
});

test('matéria de idioma', () => {
  assert.ok(materiaDeIdioma('Língua Inglesa'));
  assert.ok(materiaDeIdioma('Inglês'));
  assert.ok(materiaDeIdioma('Língua Espanhola'));
  assert.ok(materiaDeIdioma('Língua Estrangeira - Espanhol'));
  assert.ok(!materiaDeIdioma('Língua Portuguesa'));
});

test('nome curto da voz', () => {
  assert.equal(nomeDaVoz(VOZES[2]), 'Francisca');
  assert.equal(nomeDaVoz(VOZES[1]), 'Daniel');
  assert.equal(nomeDaVoz(VOZES[3]), 'Google');
  assert.equal(nomeDaVoz({ name: 'Luciana', lang: 'pt-BR' }), 'Luciana');
});

test('velocidade gira de 0,75× a 2×', () => {
  assert.equal(proximaVelocidade(1), 1.25);
  assert.equal(proximaVelocidade(2), 0.75);
  assert.equal(proximaVelocidade(3), 0.75);
  assert.equal(velocidadeTxt(1.25), '1,25×');
});
