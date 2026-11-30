import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trechosDoMaterial, semCopia, validarPerfil, perfilEmTexto, conferirArquivos } from '../js/nucleo/apoio.js';

const PROVA = 'Prova de 2019.\n\nQuestão 12. Maria, servidora municipal, praticou ato sem competência para tanto. Assinale a alternativa correta.\nA) O ato é nulo\nB) O ato é válido\n\nIntrodução da apostila sobre história da cidade, sem nada de questão nenhuma aqui.';

test('trechos do material: as partes com cara de questão vêm primeiro', () => {
  const t = trechosDoMaterial([PROVA], 200);
  assert.match(t, /^Questão 12/);
  assert.ok(t.length <= 200);
});

test('perfil sem frases copiadas do material', () => {
  const copiada = 'Maria, servidora municipal, praticou ato sem competência para tanto.';
  assert.equal(semCopia('Os enunciados trazem um caso concreto com uma servidora. ' + copiada, PROVA), 'Os enunciados trazem um caso concreto com uma servidora.');
});

test('validar perfil: limites, formato e sem perfil vazio', () => {
  const p = validarPerfil({ enunciados: 'Casos concretos de 60 a 120 palavras, com personagem e órgão.', comandos: ['Assinale a alternativa correta', 'Julgue o item'], pegadinhas: ['troca de competência por finalidade'], temas: ['atos administrativos'], formato: 'multipla5', questoesVistas: '40' }, PROVA, 2);
  assert.equal(p.formato, 'multipla5');
  assert.equal(p.questoesVistas, 40);
  assert.equal(p.arquivos, 2);
  assert.deepEqual(p.comandos, ['Assinale a alternativa correta', 'Julgue o item']);
  assert.equal(validarPerfil({}, PROVA), null);
  assert.equal(validarPerfil({ enunciados: 'x', formato: 'inventado' }, PROVA).formato, '');
});

test('perfil em texto para a IA, curto', () => {
  const t = perfilEmTexto({ enunciados: 'Casos concretos.', comandos: ['Assinale'], pegadinhas: ['exceção como regra'], temas: ['atos'] });
  assert.match(t, /Enunciados: Casos concretos\./);
  assert.match(t, /Comandos típicos: "Assinale"/);
  assert.ok(t.length <= 1500);
  assert.equal(perfilEmTexto(null), '');
});

test('arquivos aceitos', () => {
  assert.match(conferirArquivos([]), /Escolha/);
  assert.match(conferirArquivos([{ name: 'a.png', size: 10 }]), /PDF, Word/);
  assert.match(conferirArquivos([{ name: 'a.pdf', size: 30e6 }]), /20 MB/);
  assert.match(conferirArquivos(Array.from({ length: 6 }, (_, i) => ({ name: i + '.pdf', size: 1 }))), /até 5/);
  assert.equal(conferirArquivos([{ name: 'prova.PDF', size: 1000 }]), null);
});
