import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trechoDoCargo, listaDeCargos } from '../js/nucleo/trechocargo.js';
import { validarEdital } from '../js/nucleo/validar.js';

const encher = (n, c = 'x') => (c + ' ').repeat(Math.ceil(n / 2)).slice(0, n);

test('texto que cabe vai inteiro', () => {
  const r = trechoDoCargo('Edital curto. Cargo: Contador.', 'Contador', 1000);
  assert.equal(r.cortado, false);
  assert.equal(r.texto, 'Edital curto. Cargo: Contador.');
});

test('edital grande: o cargo no começo não se perde (era cortado até a v1.10)', () => {
  const cargo = 'CARGO 12: TÉCNICO EM CONTABILIDADE — Contabilidade Pública: princípios e sistemas de contas';
  const texto = 'QUADRO DE VAGAS ' + encher(60000, 'a') + cargo + encher(200000, 'b');
  const antigo = texto.slice(-150000);
  assert.ok(!antigo.includes('TÉCNICO EM CONTABILIDADE'), 'o corte antigo perdia o cargo');
  const r = trechoDoCargo(texto, 'tecnico em contabilidade', 150000);
  assert.equal(r.cortado, true);
  assert.equal(r.achou, true);
  assert.equal(r.ocorrencias, 1);
  assert.ok(r.texto.includes(cargo));
  assert.ok(r.texto.length <= 150000 + 40);
});

test('acha sem acento, sem maiúsculas e com espaços diferentes', () => {
  const texto = encher(100000, 'a') + 'Analista   Judiciário — Área Administrativa' + encher(100000, 'b');
  const r = trechoDoCargo(texto, 'analista judiciario', 50000);
  assert.equal(r.achou, true);
  assert.ok(r.texto.includes('Analista   Judiciário'));
});

test('sobra do limite vai para o fim do texto (matérias comuns)', () => {
  const texto = 'Cargo: Agente ' + encher(20000, 'a') + encher(200000, 'b') + 'ANEXO FINAL comuns';
  const r = trechoDoCargo(texto, 'Agente', 100000);
  assert.ok(r.texto.includes('ANEXO FINAL comuns'));
  assert.ok(r.texto.startsWith('Cargo: Agente'));
});

test('não achou o cargo: começo (quadro de cargos) + fim', () => {
  const texto = 'QUADRO DE CARGOS: Agente, Fiscal ' + encher(300000, 'm') + 'FIM DO EDITAL';
  const r = trechoDoCargo(texto, 'Astronauta', 150000);
  assert.equal(r.achou, false);
  assert.ok(r.texto.startsWith('QUADRO DE CARGOS'));
  assert.ok(r.texto.endsWith('FIM DO EDITAL'));
  assert.ok(r.texto.length <= 150000 + 40);
});

test('muitas menções juntam as janelas e respeitam o limite', () => {
  let texto = '';
  for (let i = 0; i < 40; i++) texto += 'Fiscal de Tributos ' + encher(9000, 'q');
  const r = trechoDoCargo(texto, 'Fiscal de Tributos', 100000);
  assert.ok(r.texto.length <= 100000 + 200);
  assert.equal(r.ocorrencias, 40);
});

test('lista de cargos: limpa, sem repetir e no máximo 30', () => {
  const l = listaDeCargos(['Agente', ' agente ', 'Ágente', '', 'ab', 5, null, ...Array.from({ length: 40 }, (_, i) => 'Cargo ' + i)]);
  assert.deepEqual(l.slice(0, 2), ['Agente', 'Cargo 0']);
  assert.equal(l.length, 30);
  assert.deepEqual(listaDeCargos('não é lista'), []);
});

test('cargo não encontrado leva a lista de cargos no erro', () => {
  assert.throws(() => validarEdital({ cargoEncontrado: false, cargosNoTexto: ['Técnico em Contabilidade', 'Agente Administrativo'], materias: [] }),
    e => e.definitivo && e.cargoNaoEncontrado && e.cargos.length === 2 && /Escolha abaixo/.test(e.message));
  assert.throws(() => validarEdital({ cargoEncontrado: false, materias: [] }),
    e => e.cargoNaoEncontrado && e.cargos.length === 0 && /Confira como ele está escrito/.test(e.message));
});
