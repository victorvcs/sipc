import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { textoDaPagina, semCabecalhos, textoDoPdf } from '../js/nucleo/textopdf.js';
import { trechoDoCargo } from '../js/nucleo/trechocargo.js';
import { dataDaProva } from '../js/nucleo/cronograma.js';

const it = (str, x, y, w, extra = {}) => ({ str, x, y, w, h: 12, ...extra });

test('pedaços colados da mesma palavra não ganham espaço', () => {
  assert.equal(textoDaPagina([it('Cont', 10, 100, 24), it('abilidade', 34, 100, 50)]), 'Contabilidade');
  assert.equal(textoDaPagina([it('ASSI', 10, 100, 28), it('STENTE SOCIAL', 38.5, 100, 80)]), 'ASSISTENTE SOCIAL');
});

test('pedaços separados ganham espaço e linhas novas quebram', () => {
  assert.equal(textoDaPagina([it('Prova', 10, 100, 30), it('Objetiva', 44, 100, 40), it('24/01/2027', 10, 80, 50)]), 'Prova Objetiva\n24/01/2027');
  assert.equal(textoDaPagina([it('fim', 10, 100, 20, { eol: true }), it('', 0, 0, 0, { eol: true }), it('novo', 10, 80, 20)]), 'fim\nnovo');
  assert.equal(textoDaPagina([]), '');
});

test('cabeçalho e rodapé repetidos saem, conteúdo fica', () => {
  const pag = n => `Rua Exemplo, 12 - CNPJ 00.000/0001\nConteúdo da página ${n} diferente ${'x'.repeat(n)}\n${n}`;
  const p = semCabecalhos([1, 2, 3, 4, 5].map(pag));
  assert.ok(p.every(x => !x.includes('CNPJ')));
  assert.ok(p[2].includes('Conteúdo da página 3'));
  assert.deepEqual(semCabecalhos(['a', 'b']), ['a', 'b']);
  assert.equal(textoDoPdf([[it('Oi', 1, 1, 10)]]), 'Oi');
});

test('data da prova pelo cronograma: só a prova objetiva', () => {
  const c = [
    { evento: 'Consulta do local da Prova Objetiva', inicio: '2027-01-08' },
    { evento: 'Prova Objetiva', inicio: '2027-01-24' },
    { evento: 'Recurso contra o Gabarito da Prova Objetiva', inicio: '2027-01-26' },
    { evento: 'Prova de Títulos', inicio: '2027-03-02' },
  ];
  assert.equal(dataDaProva(c), '2027-01-24');
  assert.equal(dataDaProva([{ evento: 'Aplicação das provas', inicio: '2027-05-10' }]), '2027-05-10');
  assert.equal(dataDaProva([{ evento: 'Inscrições', inicio: '2026-11-16' }]), '');
  assert.equal(dataDaProva([{ evento: 'Prova Objetiva', inicio: '2027-01-24', manual: true }]), '');
});

// Regressão: edital real (público) de Italva - RJ, Instituto Ação, 72 páginas.
// Reporte do Anderson em 15/11/2026: cargo não encontrado e data da prova errada.
test('Italva: o trecho do Fiscal de Tributos traz cronograma, matérias comuns e específicas', () => {
  const t = gunzipSync(readFileSync(new URL('./fixtures/edital-italva-2026.txt.gz', import.meta.url))).toString('utf8');
  const tem = (txt, s) => txt.replace(/\s+/g, ' ').includes(s);
  assert.ok(!/Cont abilidade|ASSI STENTE/.test(t), 'sem palavras quebradas');
  assert.ok(!t.includes('CNPJ: 14.139.326/0001'), 'sem o rodapé repetido');
  // Com a extração antiga (299 mil caracteres, só os últimos 150 mil para a IA)
  // ficavam de fora o cronograma, o Português e as matérias do cargo.
  assert.ok(t.length < 270000, 'o texto ficou menor sem os cabeçalhos');
  const r = trechoDoCargo(t, 'Fiscal de Tributos');
  for (const s of ['Prova Objetiva 24/01/2027', 'NÍVEL SUPERIOR', 'LÍNGUA PORTUGUESA', 'CONHECIMENTOS ESPECÍFICOS – FISCAL DE TRIBUTOS', 'Fundamentos legais e técnicos de contabilidade pública'])
    assert.ok(tem(r.texto, s), 'faltou: ' + s);
  assert.ok(r.texto.length <= 150100);
});
