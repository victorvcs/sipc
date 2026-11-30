import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distribuir, provaDoEdital, tempoDoSimulado, corrigir, evolucao, validarCorte, comparaCorte, guardarNoHistorico, paraHistorico, POR_CHAMADA, MAX_SIMULADOS } from '../js/nucleo/simulado.js';

const MATS = [
  { nome: 'Direito', peso: 20, topicos: ['A', 'B', 'C', 'D'] },
  { nome: 'Português', peso: 10, topicos: ['E', 'F'] },
  { nome: 'Lógica', peso: 10, topicos: ['G'] },
];
const soma = l => l.reduce((a, x) => a + x.qtd, 0);
const fixo = () => 0.5;

test('distribui pelo peso e fecha o total', () => {
  const d = distribuir(MATS, 20, { sortear: fixo });
  assert.equal(soma(d), 20);
  assert.equal(soma(d.filter(x => x.materia === 'Direito')), 10);
  assert.equal(soma(d.filter(x => x.materia === 'Português')), 5);
  assert.equal(soma(d.filter(x => x.materia === 'Lógica')), 5);
  assert.ok(d.every(x => x.qtd >= 1 && x.qtd <= POR_CHAMADA));
});

test('espalha pelos tópicos antes de repetir', () => {
  const d = distribuir(MATS, 8, { sortear: fixo }).filter(x => x.materia === 'Direito');
  assert.equal(d.length, 4); // 4 questões de Direito, uma por tópico
});

test('tópico estudado com pouco acerto vem primeiro', () => {
  const d = distribuir([{ nome: 'Direito', peso: 1, topicos: ['A', 'B', 'C'] }], 1, { feito: { 'Direito::C': '2026-11-01' }, acerto: { 'Direito::C': 40 }, sortear: fixo });
  assert.deepEqual(d, [{ materia: 'Direito', topico: 'C', qtd: 1 }]);
});

test('matéria com poucos tópicos não passa do limite por tópico', () => {
  const d = distribuir([{ nome: 'Lógica', peso: 1, topicos: ['G'] }], 12, { sortear: fixo });
  assert.equal(soma(d), POR_CHAMADA);
  assert.deepEqual(distribuir([], 10), []);
});

test('prova do edital: questões e tempo', () => {
  assert.deepEqual(provaDoEdital('Objetiva (60 questões, 5 alternativas), duração de 4 horas'), { questoes: 60, minutos: 240 });
  assert.deepEqual(provaDoEdital('120 itens em 4h30min'), { questoes: 120, minutos: 270 });
  assert.deepEqual(provaDoEdital('prova com 80 questoes em 210 minutos'), { questoes: 80, minutos: 210 });
  assert.deepEqual(provaDoEdital('sem nada'), { questoes: null, minutos: null });
});

test('tempo do simulado proporcional à prova', () => {
  assert.equal(tempoDoSimulado(20, { questoes: 60, minutos: 240 }), 80);
  assert.equal(tempoDoSimulado(10, {}), 30);
  assert.equal(tempoDoSimulado(1, {}), 5);
});

test('correção: nota, matéria, tópico e tempo', () => {
  const Q = [{ c: 0, materia: 'Direito', topico: 'A' }, { c: 1, materia: 'Direito', topico: 'B' }, { c: 2, materia: 'Lógica', topico: 'G' }, { c: 0, materia: 'Lógica', topico: 'G' }];
  const r = corrigir(Q, [0, 0, 2, null], 600);
  assert.equal(r.acertos, 2); assert.equal(r.respondidas, 3); assert.equal(r.nota, 50);
  assert.deepEqual(r.porMateria, { Direito: [1, 2], Lógica: [1, 2] });
  assert.deepEqual(r.porTopico['Lógica::G'], { acertos: 1, total: 2 });
  assert.equal(r.segPorQuestao, 150);
});

test('histórico curto e evolução', () => {
  let h = [];
  for (let i = 0; i < MAX_SIMULADOS + 3; i++) h = guardarNoHistorico(h, paraHistorico({ total: 10, acertos: i % 10, nota: (i % 10) * 10, segundos: 60, porMateria: {} }, '2026-11-30'));
  assert.equal(h.length, MAX_SIMULADOS);
  const e = evolucao([{ total: 10, nota: 50 }, { total: 10, nota: 70 }]);
  assert.equal(e.diferenca, 20); assert.equal(e.media, 60); assert.equal(e.quantos, 2);
  assert.equal(evolucao([]), null);
});

test('nota de corte só com fonte', () => {
  assert.equal(validarCorte({ nota: 70 }), null);
  assert.equal(validarCorte({ nota: 70, fonte: 'x' }), null);
  assert.equal(validarCorte({ nota: 120, maximo: 100, fonte: 'Resultado final 2019' }), null);
  assert.deepEqual(validarCorte({ nota: '42,5', maximo: '60', fonte: 'Resultado final no site da banca', ano: '2019' }), { nota: 42.5, maximo: 60, pct: 70.8, fonte: 'Resultado final no site da banca', ano: '2019' });
  const c = comparaCorte(75, { nota: 70, fonte: 'Edital de resultado 2019' });
  assert.equal(c.dif, 5); assert.equal(c.acima, true);
  assert.equal(comparaCorte(75, null), null);
});

import { tamanhoValido, validarProva, provaQueVale } from '../js/nucleo/simulado.js';
test('tamanho livre de 5 a 120', () => {
  assert.equal(tamanhoValido('60'), 60);
  assert.equal(tamanhoValido(4), null);
  assert.equal(tamanhoValido(121), null);
  assert.equal(tamanhoValido('abc'), null);
});
test('prova informada pelo aluno', () => {
  assert.deepEqual(validarProva({ questoes: '60', horas: '4', minutos: '30' }), { questoes: 60, minutos: 270 });
  assert.equal(validarProva({ questoes: 60, horas: 0, minutos: 5 }), null);
  assert.equal(validarProva({ questoes: 2, horas: 3 }), null);
});
test('a prova do aluno vale mais que a do edital', () => {
  assert.deepEqual(provaQueVale({ questoes: 60, minutos: 240 }, { questoes: 70, minutos: 270 }), { questoes: 70, minutos: 270, origem: 'aluno' });
  assert.deepEqual(provaQueVale({ questoes: 60, minutos: null }, null), { questoes: 60, minutos: null, origem: 'edital' });
  assert.deepEqual(provaQueVale({ questoes: null, minutos: null }, null), { questoes: null, minutos: null, origem: null });
});
