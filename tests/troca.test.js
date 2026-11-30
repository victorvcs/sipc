import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapearTopicos, compararEditais, migrarEstado, chavesEstudadas, parecido, chavesDe } from '../js/nucleo/troca.js';

const ANTIGO = [
  { nome: 'Direito Administrativo', topicos: ['Atos administrativos', 'Licitações e contratos', 'Agentes públicos'] },
  { nome: 'Língua Portuguesa', topicos: ['Crase', 'Concordância verbal'] },
];
const NOVO = [
  { nome: 'Noções de Direito Administrativo', topicos: ['Atos administrativos: conceito e espécies', 'Licitações e contratos', 'Improbidade administrativa'] },
  { nome: 'Língua Portuguesa', topicos: ['Crase', 'Concordância verbal e nominal'] },
  { nome: 'Informática', topicos: ['Excel'] },
];

test('parecido: palavras em comum, sem acento e sem plural', () => {
  assert.equal(parecido('Atos administrativos', 'ato administrativo'), 1);
  assert.ok(parecido('Concordância verbal', 'Concordância verbal e nominal') >= 0.6);
  assert.ok(parecido('Crase', 'Excel') === 0);
});

test('mapeia tópicos iguais, renomeados e com matéria renomeada', () => {
  const m = mapearTopicos(ANTIGO, NOVO);
  assert.equal(m['Língua Portuguesa::Crase'], 'Língua Portuguesa::Crase');
  assert.equal(m['Direito Administrativo::Licitações e contratos'], 'Noções de Direito Administrativo::Licitações e contratos');
  assert.equal(m['Direito Administrativo::Atos administrativos'], 'Noções de Direito Administrativo::Atos administrativos: conceito e espécies');
  assert.equal(m['Língua Portuguesa::Concordância verbal'], 'Língua Portuguesa::Concordância verbal e nominal');
  assert.equal(m['Direito Administrativo::Agentes públicos'], undefined);
});

test('um tópico novo não recebe dois antigos', () => {
  const m = mapearTopicos([{ nome: 'A', topicos: ['Crase', 'Crase e regência'] }], [{ nome: 'A', topicos: ['Crase'] }]);
  assert.equal(Object.values(m).filter(v => v === 'A::Crase').length, 1);
});

test('compara: ficam, saem e entram, com o que já foi estudado', () => {
  const c = compararEditais(ANTIGO, NOVO, new Set(['Direito Administrativo::Agentes públicos', 'Língua Portuguesa::Crase']));
  assert.equal(c.ficam.length, 4);
  assert.deepEqual(c.saem.map(s => s.topico), ['Agentes públicos']);
  assert.ok(c.saem[0].estudado);
  assert.deepEqual(c.entram.map(e => e.topico), ['Improbidade administrativa', 'Excel']);
  assert.equal(c.renomeados, 3);
});

const E = {
  feito: { 'Direito Administrativo::Atos administrativos': '2026-11-01', 'Direito Administrativo::Agentes públicos': '2026-11-02' },
  revisoes: [
    { chave: 'Direito Administrativo::Atos administrativos', materia: 'Direito Administrativo', topico: 'Atos administrativos', etapa: 1, proxima: '2026-12-01' },
    { chave: 'Direito Administrativo::Agentes públicos', materia: 'Direito Administrativo', topico: 'Agentes públicos', etapa: 0, proxima: '2026-11-30' },
  ],
  questoes: [{ data: '2026-11-01', chave: 'Direito Administrativo::Atos administrativos', acertos: 4, total: 5 }],
  parcial: { 'Língua Portuguesa::Crase': { estudo: { chave: 'Língua Portuguesa::Crase', mat: 'Língua Portuguesa', topico: 'Crase', parte: 'questoes' } }, 'Direito Administrativo::Agentes públicos': { estudo: {} } },
  rascunhos: { 'Direito Administrativo::Atos administrativos#123#0': 'x' },
  minutos: { '2026-11-01': 40 },
};

test('migra o progresso para as chaves novas e arquiva as revisões que saíram', () => {
  const m = mapearTopicos(ANTIGO, NOVO);
  const n = migrarEstado(E, m, chavesDe(NOVO));
  const atos = 'Noções de Direito Administrativo::Atos administrativos: conceito e espécies';
  assert.equal(n.feito[atos], '2026-11-01');
  assert.equal(n.feito['Direito Administrativo::Agentes públicos'], '2026-11-02'); // histórico fica
  assert.deepEqual(n.revisoes.map(r => r.chave), [atos]);
  assert.equal(n.revisoes[0].materia, 'Noções de Direito Administrativo');
  assert.equal(n.revisoes[0].etapa, 1);
  assert.equal(n.revisoesArquivadas.length, 1);
  assert.equal(n.questoes[0].chave, atos);
  assert.deepEqual(Object.keys(n.parcial), ['Língua Portuguesa::Crase']);
  assert.ok(n.rascunhos[atos + '#123#0']);
  assert.deepEqual(n.minutos, E.minutos);
  assert.equal(E.feito['Direito Administrativo::Atos administrativos'], '2026-11-01'); // original intacto
});

test('chaves estudadas: feito, revisões e questões', () => {
  const s = chavesEstudadas(E);
  assert.ok(s.has('Direito Administrativo::Agentes públicos'));
  assert.ok(s.has('Direito Administrativo::Atos administrativos'));
  assert.ok(!s.has('Língua Portuguesa::Crase'));
});
