import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/nucleo/editalconcurso.js';

const TEXTO = 'NÍVEL SUPERIOR - CARGO: ANALISTA. Requisito: diploma de curso de graduação de nível superior em Direito. VENCIMENTO: R$ 7.526,14 por mês. Judiciária 25 vagas.';

test('dado com trecho do edital fica; sem trecho, cai', () => {
  const { cargos, descartes } = E.validarEdital({ cargos: [
    { nome: 'Analista Judiciário', escolaridade: 'superior', trechoEscolaridade: 'diploma de curso de graduação de nível superior em Direito', salario: 7526.14, trechoSalario: 'VENCIMENTO: R$ 7.526,14', vagas: 25 },
    { nome: 'Técnico', escolaridade: 'medio', trechoEscolaridade: 'ensino médio completo', salario: 5000, trechoSalario: 'R$ 5.000,00' },
    { nome: 'Analista TI', escolaridade: 'superior', trechoEscolaridade: 'diploma de curso de graduação de nível superior em Direito', salario: 9000, trechoSalario: 'VENCIMENTO: R$ 7.526,14' },
  ] }, TEXTO);
  assert.deepEqual(cargos.map(c => [c.nome, c.escolaridade, c.salario, c.vagas]), [['Analista Judiciário', 'superior', 7526, 25], ['Técnico', '', null, null], ['Analista TI', 'superior', null, null]]);
  assert.equal(descartes.length, 3);
});

test('valores em reais e resumo dos cargos', () => {
  assert.deepEqual(E.valoresEmReais('R$ 26.876,48 - subsídio de R$ 26.000,00'), [26876.48, 26000]);
  assert.deepEqual(E.resumoCargos([{ escolaridade: 'superior', salario: 9000 }, { escolaridade: 'medio', salario: 5000 }, { escolaridade: '', salario: null }]), { niveis: ['medio', 'superior'], salarioMin: 5000, salarioMax: 9000 });
});

test('trechos do edital: escolhe as páginas de cargos e remuneração, não o conteúdo programático', () => {
  const pags = ['Capa do edital', 'DOS CARGOS requisitos nível superior vencimento R$ 7.526,14 vagas', 'ANEXO II CONTEÚDO PROGRAMÁTICO conhecimentos básicos língua portuguesa cargo cargo', 'Disposições finais'];
  const t = E.trechosDoEdital(pags);
  assert.match(t, /página 2/); assert.doesNotMatch(t, /página 3/);
});

test('salário em tabela: trecho só com o valor vale se o valor estiver no texto (TJPB)', () => {
  const texto = 'Cargo Vagas Vencimento\nAnalista Judiciário 25 R$ 7.526,14';
  const ok = E.validarEdital({ cargos: [{ nome: 'Analista', salario: 7526.14, trechoSalario: 'R$ 7.526,14' }] }, texto);
  assert.equal(ok.cargos[0].salario, 7526);
  const falso = E.validarEdital({ cargos: [{ nome: 'Analista', salario: 9000, trechoSalario: 'R$ 9.000,00' }] }, texto);
  assert.equal(falso.cargos[0].salario, null);
});
