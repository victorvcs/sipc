import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iconeDoRamo, corDoRamo, CORES, svgIcone, roteiroDoMapa, ICONES } from '../js/nucleo/mapa.js';

test('ícone pelo papel do ramo', () => {
  assert.equal(iconeDoRamo('Conceito'), 'conceito');
  assert.equal(iconeDoRamo('O que é'), 'conceito');
  assert.equal(iconeDoRamo('Atributos'), 'conceito');
  assert.equal(iconeDoRamo('Exceções'), 'excecao');
  assert.equal(iconeDoRamo('Prazos'), 'prazo');
  assert.equal(iconeDoRamo('Requisitos de validade'), 'requisitos');
  assert.equal(iconeDoRamo('Competência'), 'quem');
  assert.equal(iconeDoRamo('Espécies'), 'tipos');
  assert.equal(iconeDoRamo('Procedimento'), 'etapas');
  assert.equal(iconeDoRamo('Base legal'), 'regra');
  assert.equal(iconeDoRamo('Pegadinhas da banca'), 'excecao');
  assert.equal(iconeDoRamo('Qualquer outra coisa'), 'ponto');
});

test('todo ícone usado existe', () => {
  for (const r of ['Conceito', 'Exceções', 'Prazo', 'Cálculo', 'Requisitos', 'Quem', 'Fases', 'Efeitos', 'Lei', 'Tipos', 'Exemplo', 'Dica', 'xyz'])
    assert.ok(ICONES[iconeDoRamo(r)], r);
});

test('cores se repetem depois do sexto ramo', () => {
  assert.equal(corDoRamo(0), CORES[0]);
  assert.equal(corDoRamo(6), CORES[0]);
  assert.equal(corDoRamo(-1), CORES[5]);
});

test('svg do ícone posicionado e com escala', () => {
  const s = svgIcone('prazo', 10, 20, 12);
  assert.match(s, /translate\(10 20\) scale\(0\.5\)/);
  assert.equal((s.match(/<path/g) || []).length, 2);
  assert.match(svgIcone('inexistente', 0, 0), /<path/);
});

test('roteiro do mapa: tempo por ramo e texto para a voz', () => {
  const r = roteiroDoMapa(['Atos administrativos', [['Requisitos', ['Competência', 'Finalidade', 'Forma']], ['Atributos', ['Presunção de legitimidade;']]]]);
  assert.equal(r.length, 2);
  assert.equal(r[0].icone, 'requisitos');
  assert.equal(r[0].fala, 'Requisitos. Competência. Finalidade. Forma.');
  assert.equal(r[1].fala, 'Atributos. Presunção de legitimidade.');
  assert.ok(r[0].ms >= 3500 && r[0].ms <= 12000);
  assert.deepEqual(roteiroDoMapa(null), []);
});
