import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dataDoAto, escolaridadeMgi, itensMgi, itensFgv, ufDoTitulo } from '../ferramentas/coletar-concursos.mjs';

test('data do ato oficial', () => {
  assert.equal(dataDoAto('PORTARIA MGI Nº 442, DE 16 DE JANEIRO DE 2026'), '2026-01-16');
  assert.equal(dataDoAto('DECRETO Nº 12.810, DE 7 DE MARÇO DE 2026'), '2026-03-07');
  assert.equal(dataDoAto('sem data'), '');
});
test('escolaridade do MGI: vale a menor exigida', () => {
  assert.equal(escolaridadeMgi('NS'), 'superior'); assert.equal(escolaridadeMgi('NS/NI'), 'medio'); assert.equal(escolaridadeMgi('?'), '');
});
const cab = ['ÓRGÃO/ENTIDADE','VÍNCULO','CARGOS','ESCOLARIDADE','VAGAS','ATO OFICIAL','LINK DA PUBLICAÇÃO NO D.O.U.','ÁREA','TIPO DE AUTORIZAÇÃO'];
test('MGI: só concurso novo, com data e link oficial; aeronáutica civil não vira militar', () => {
  const linhas = [[''], cab,
    ['Comando da Aeronáutica','MD','Pesquisador\r\nTécnico I\r\nTecnologista','NS','99','PORTARIA MGI Nº 442, DE 16 DE JANEIRO DE 2026','https://www.in.gov.br/x','Governo','Provimento Originário'],
    ['FIOCRUZ','MS','Analista','NS','225','DECRETO DE 7 DE JANEIRO DE 2026','https://www.in.gov.br/y','Social','Provimento Excepcional'],
    ['INSS','MPS','Técnico','NI','100','PORTARIA SEM DATA','https://www.in.gov.br/z','Social','Provimento Originário'],
    ['IBGE','MPO','Recenseador','NI','500','PORTARIA DE 2 DE FEVEREIRO DE 2026','http://inseguro','Social','Contratação Temporária']];
  const r = itensMgi(linhas, 'https://planilha');
  assert.equal(r.length, 1);
  assert.equal(r[0].cargo, 'Pesquisador, Técnico I e mais 1');
  assert.equal(r[0].situacao, 'autorizado'); assert.equal(r[0].vagas, 99); assert.equal(r[0].fonte.data, '2026-01-16');
  assert.ok(!r[0].areas.includes('militar'));
});
test('FGV: lista em andamento, sem duplicar, com UF quando o título diz', () => {
  const linha = (h, t) => `<div class="views-row"><a href="${h}">${t}</a></div>`;
  const html = `<div class="view-concursos-em-andamento">${linha('/cpnu2', 'Concurso Público Nacional Unificado 2')}${linha('/concursos/cropr', 'Concurso Público para o Conselho Regional de Odontologia do Paraná – CRO/PR')}${linha('/cpnu2', 'Concurso Público Nacional Unificado 2')}${linha('/enam', 'Exame Nacional da Magistratura - ENAM')}<nav><a href="?page=3" title="Go to page 4">Page 4</a></nav></div><div class="tab-pane"><a href="/velho">Realizado</a></div>`;
  const r = itensFgv(html, 'https://conhecimento.fgv.br/concursos');
  assert.deepEqual(r.map(x => [x.id, x.uf[0], x.situacao]), [['fgv-cpnu2', 'BR', 'andamento'], ['fgv-concursos-cropr', 'PR', 'andamento']]);
  assert.equal(r[1].fonte.url, 'https://conhecimento.fgv.br/concursos/cropr');
  assert.equal(r[1].orgao, 'Conselho Regional de Odontologia do Paraná – CRO/PR');
});
test('UF pelo nome do estado', () => {
  assert.deepEqual(ufDoTitulo('Concurso para a Secretaria da Educação de São Paulo'), ['SP']);
  assert.deepEqual(ufDoTitulo('Prefeitura de Macaé'), []);
  assert.deepEqual(ufDoTitulo('Concurso Unificado para Juízes Leigos do Tribunal de Justiça do Estado do Rio Grande do Sul'), ['RS']);
});
