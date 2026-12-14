import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/nucleo/editalconcurso.js';

const TEXTO = 'NÍVEL SUPERIOR - CARGO: ANALISTA. Requisito: diploma de curso de graduação de nível superior em Direito. VENCIMENTO: R$ 7.526,14 por mês. Judiciária 25 vagas.';

test('dado com trecho do edital fica; sem trecho, cai', () => {
  const { cargos, descartes } = E.validarEdital({ cargos: [
    { nome: 'Analista Judiciário', escolaridade: 'superior', trechoEscolaridade: 'diploma de curso de graduação de nível superior em Direito', salario: 7526.14, trechoSalario: 'VENCIMENTO: R$ 7.526,14', vagas: 25, trechoVagas: 'Judiciária 25 vagas' },
    { nome: 'Técnico', escolaridade: 'medio', trechoEscolaridade: 'ensino médio completo', salario: 5000, trechoSalario: 'R$ 5.000,00' },
    { nome: 'Analista TI', escolaridade: 'superior', trechoEscolaridade: 'diploma de curso de graduação de nível superior em Direito', salario: 9000, trechoSalario: 'VENCIMENTO: R$ 7.526,14' },
  ] }, TEXTO);
  assert.deepEqual(cargos.map(c => [c.nome, c.escolaridade, c.salario, c.vagas]), [['Analista Judiciário', 'superior', 7526, 25], ['Técnico', '', null, null], ['Analista TI', 'superior', null, null]]);
  assert.equal(descartes.length, 3);
  // vagas somadas pela IA (sem o número no trecho) caem
  const soma = E.validarEdital({ cargos: [{ nome: 'Analista', vagas: 117, trechoVagas: 'Judiciária 25 vagas' }] }, TEXTO);
  assert.equal(soma.cargos[0].vagas, null);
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

test('salário em tabela sem "R$" vale com centavos; vagas e ano não viram salário (MPES)', () => {
  const texto = 'Nível Superior Agente Técnico Todas 7.312,44\nAdministrativa 13 2 4 1 20 em 2026';
  const ok = E.validarEdital({ cargos: [{ nome: 'Agente Técnico', salario: 7312.44, trechoSalario: '7.312,44' }] }, texto);
  assert.equal(ok.cargos[0].salario, 7312);
  const longo = E.validarEdital({ cargos: [{ nome: 'Agente Técnico', salario: 7312.44, trechoSalario: 'Nível Superior Agente Técnico Todas 7.312,44' }] }, texto);
  assert.equal(longo.cargos[0].salario, 7312);
  assert.deepEqual(E.valoresEmReais('Administrativa 13 2 4 1 20 em 2026'), []);
  const fora = E.validarEdital({ cargos: [{ nome: 'Agente Técnico', salario: 8000, trechoSalario: '8.000,00' }] }, texto);
  assert.equal(fora.cargos[0].salario, null);
});

test('edital grande: divide em partes na ordem e junta os cargos sem repetir', async () => {
  const relevante = n => `DOS CARGOS requisitos vencimento R$ 1.000,00 vagas perfil ${n} ` + 'x'.repeat(900);
  const pags = ['Capa', relevante(1), relevante(2), 'CONTEÚDO PROGRAMÁTICO conhecimentos básicos', relevante(3)];
  const partes = E.partesDoEdital(pags, 2000, 3);
  assert.equal(partes.length, 2);
  assert.match(partes[0], /página 2[\s\S]*página 3/); assert.match(partes[1], /página 5/);
  assert.equal(E.partesDoEdital(pags, 2000, 1).length, 1);

  const pedidos = [];
  const respostas = [
    { cargos: [{ nome: 'Analista - Perfil 1', escolaridade: 'superior', trechoEscolaridade: 'DOS CARGOS requisitos vencimento', vagas: 1, trechoVagas: 'vagas perfil 1' }] },
    { cargos: [{ nome: 'Analista - Perfil 1', salario: 1000, trechoSalario: 'R$ 1.000,00' }, { nome: 'Analista - Perfil 3', vagas: 3, trechoVagas: 'vagas perfil 3' }] },
  ];
  const r = await E.lerEdital(pags, p => { pedidos.push(p.user); return respostas[pedidos.length - 1]; }, { maxChars: 2000 });
  assert.equal(r.partes, 2);
  assert.match(pedidos[1], /já encontrados em outra parte: Analista - Perfil 1/);
  assert.deepEqual(r.cargos.map(c => [c.nome, c.escolaridade, c.salario, c.vagas]), [['Analista - Perfil 1', 'superior', 1000, 1], ['Analista - Perfil 3', '', null, 3]]);
});
