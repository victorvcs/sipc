import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trechoNoTexto, paginaDoTrecho, selo, validarPanorama, siteOficial, linksRelevantes, trechosUteis, dataDaFonte, idPanorama, normalizar } from '../js/nucleo/panorama.js';

const EDITAL = '2.3 A remuneração inicial do cargo de Analista é de R$ 6.200,00 (seis mil e duzentos reais), acrescida de auxílio-alimentação no valor de R$ 900,00.\nJornada: 40 (quarenta) horas semanais.';

test('trecho achado mesmo com acento, aspas e espaços diferentes', () => {
  assert.ok(trechoNoTexto('A remuneracao inicial do cargo de Analista é de R$ 6.200,00', EDITAL));
  assert.ok(trechoNoTexto('"Jornada: 40 (quarenta)   horas semanais."', EDITAL));
});

test('trecho com reticências: os pedaços precisam existir, na ordem', () => {
  assert.ok(trechoNoTexto('A remuneração inicial do cargo … auxílio-alimentação no valor de R$ 900,00', EDITAL));
  assert.ok(!trechoNoTexto('auxílio-alimentação no valor de R$ 900,00 … A remuneração inicial do cargo', EDITAL));
});

test('trecho inventado ou curto demais é recusado', () => {
  assert.ok(!trechoNoTexto('A remuneração inicial é de R$ 9.000,00', EDITAL));
  assert.ok(!trechoNoTexto('R$ 6.200', EDITAL));
  assert.ok(!trechoNoTexto('', EDITAL));
});

test('página do trecho, inclusive quebrado entre duas', () => {
  const p = ['capa do edital', 'item 2.3 A remuneração inicial do cargo de', 'Analista é de R$ 6.200,00 mensais'];
  assert.equal(paginaDoTrecho('item 2.3 A remuneração inicial', p), 2);
  assert.equal(paginaDoTrecho('A remuneração inicial do cargo de Analista é de R$ 6.200,00', p), 2);
  assert.equal(paginaDoTrecho('nada disso aparece aqui', p), null);
});

test('selo: edital, oficial recente e publicação antiga', () => {
  const hoje = new Date('2026-11-29');
  assert.equal(selo({ tipo: 'edital' }, hoje).tipo, 'edital');
  assert.deepEqual(selo({ tipo: 'site', data: '2026-03-10' }, hoje), { tipo: 'orgao', rotulo: 'Site oficial do órgão · 2026' });
  assert.deepEqual(selo({ tipo: 'site', data: '2023-05-01' }, hoje), { tipo: 'antigo', rotulo: 'Publicação de 2023 · estimativa' });
  assert.equal(selo({ tipo: 'site' }, hoje).tipo, 'antigo');
});

const FONTES = [
  { id: 'edital', tipo: 'edital', texto: EDITAL },
  { id: 's1', tipo: 'site', url: 'https://x.gov.br/tabela', data: '2026-02-01', texto: 'Tabela de vencimentos 2026. Analista: Nível I R$ 6.200,00; Nível V R$ 14.800,00 a partir do 22º ano.' },
];

test('validarPanorama descarta dado sem trecho na fonte e campo desconhecido', () => {
  const p = validarPanorama({
    cargo: 'Analista', orgao: 'Prefeitura de Exemplo', site: 'www.exemplo.rj.gov.br',
    itens: [
      { campo: 'salario', valor: 'R$ 6.200', trecho: 'A remuneração inicial do cargo de Analista é de R$ 6.200,00', ref: 'item 2.3', fonte: 'edital' },
      { campo: 'salario', valor: 'R$ 9.000', trecho: 'remuneração de R$ 9.000,00 para o cargo', fonte: 'edital' },
      { campo: 'inventado', valor: 'x', trecho: 'Jornada: 40 (quarenta) horas semanais.', fonte: 'edital' },
      { campo: 'carga', valor: '40 h', trecho: 'Jornada: 40 (quarenta) horas semanais.', fonte: 'edital' },
    ],
    carreira: [
      { nivel: 'Nível I', valor: 'R$ 6.200', trecho: 'Analista: Nível I R$ 6.200,00', fonte: 's1' },
      { nivel: 'Nível V', valor: 'R$ 14.800', quando: 'a partir do 22º ano', trecho: 'Nível V R$ 14.800,00 a partir do 22º ano', fonte: 's1' },
      { nivel: 'Nível VI', valor: 'R$ 20.000', trecho: 'Nível VI R$ 20.000,00', fonte: 's1' },
      { nivel: 'Nível I', valor: 'R$ 6.200', trecho: 'Analista: Nível I R$ 6.200,00', fonte: 'sumiu' },
    ],
  }, FONTES);
  assert.deepEqual(p.itens.map(i => i.campo), ['salario', 'carga']);
  assert.deepEqual(p.carreira.map(n => n.nivel), ['Nível I', 'Nível V']);
  assert.equal(p.site, 'https://www.exemplo.rj.gov.br');
});

test('site do órgão só de domínio público', () => {
  assert.equal(siteOficial('https://www.tjrj.jus.br/x'), 'https://www.tjrj.jus.br');
  assert.equal(siteOficial('italva.rj.gov.br'), 'https://italva.rj.gov.br');
  assert.equal(siteOficial('https://www.qconcursos.com'), '');
  assert.equal(siteOficial(''), '');
});

test('varredura: links do mesmo site que falam de carreira e salário', () => {
  const links = [
    { href: '/servidor/tabela-de-vencimentos.pdf', texto: 'Tabela de vencimentos' },
    { href: '/rh/plano-de-cargos', texto: 'Plano de cargos e carreiras' },
    { href: '/noticias/festa', texto: 'Festa junina' },
    { href: 'https://outro.gov.br/tabela-vencimentos', texto: 'Tabela de vencimentos' },
    { href: 'https://www.facebook.com/orgao', texto: 'Facebook' },
    { href: '/teletrabalho', texto: 'Portaria de teletrabalho' },
    { href: '/rh/plano-de-cargos#topo', texto: 'Plano de cargos' },
    { href: '/foto-do-servidor.jpg', texto: 'Servidor do mês' },
  ];
  const r = linksRelevantes(links, 'https://www.orgao.gov.br/');
  assert.deepEqual(r.map(x => new URL(x.url).pathname), ['/servidor/tabela-de-vencimentos.pdf', '/rh/plano-de-cargos', '/teletrabalho']);
  assert.ok(r[0].pdf);
  // Link sem texto: o endereço basta.
  assert.equal(linksRelevantes([{ href: '/gestao-de-pessoas', texto: '' }], 'https://www.tjrj.jus.br/').length, 1);
  assert.equal(linksRelevantes([{ href: '/web/comites-de-promocao-de-igualdade', texto: 'Comitê de promoção da igualdade' }], 'https://www.tjrj.jus.br/').length, 0);
});

test('trechos úteis: o que fala de salário e do cargo, dentro do limite', () => {
  const t = 'Bem-vindo ao portal.\n\nA festa será no sábado.\n\nO vencimento do Analista Judiciário no nível inicial é de R$ 9.000,00.\n\nNotícias da semana.';
  const r = trechosUteis(t, 'Analista Judiciário');
  assert.match(r, /vencimento do Analista/);
  assert.doesNotMatch(r, /festa|Notícias/);
});

test('data da fonte: cabeçalho do site, data no texto ou ano', () => {
  assert.equal(dataDaFonte('Tue, 10 Mar 2026 10:00:00 GMT', ''), '2026-03-10');
  assert.equal(dataDaFonte('', 'Publicada em 12/03/2025.'), '2025-03-12');
  assert.equal(dataDaFonte('', 'Tabela 2023 e reajuste 2024'), '2024-01-01');
  assert.equal(dataDaFonte('', 'sem data'), '');
});

test('site do órgão no edital: o mais citado, sem o da banca', async () => {
  const { sitesNoEdital, faltando, linksRelevantes } = await import('../js/nucleo/panorama.js');
  const t = 'Inscrições em https://conhecimento.fgv.br/concursos/x. Publicações em www.italva.rj.gov.br e no Diário (www.italva.rj.gov.br/diario). Recursos: conhecimento.fgv.br. Lei em www.alerj.rj.gov.br.';
  assert.deepEqual(sitesNoEdital(t), ['https://italva.rj.gov.br', 'https://alerj.rj.gov.br']);
  assert.deepEqual(sitesNoEdital('sem site'), []);
  assert.ok(faltando([{ campo: 'salario' }]).includes('previdencia'));
  assert.ok(!faltando([{ campo: 'salario' }]).includes('salario'));
  assert.ok(!faltando([]).includes('gratificacao')); // vários itens: o site sempre pode completar
  assert.equal(linksRelevantes([{ href: '/rh/adicional-de-qualificacao', texto: '' }], 'https://www.tjrj.jus.br/').length, 1);
});

test('id do panorama por órgão e cargo, estável', () => {
  assert.equal(idPanorama('Tribunal de Justiça do RJ', 'Analista Judiciário'), idPanorama('tribunal de justiça do rj', 'analista judiciario'));
  assert.ok(idPanorama('x', 'y').length <= 140);
  assert.equal(normalizar(' Á  b '), 'a b');
});

test('linha do PDF que faz parte do trecho, mesmo com pedaço a mais', async () => {
  const { linhaDoTrecho } = await import('../js/nucleo/panorama.js');
  const t = 'A remuneracao inicial do cargo de Analista Administrativo e de R$ 6.200,00';
  assert.ok(linhaDoTrecho('2.3 A remuneracao inicial do cargo de Analista Administrativo', t));
  assert.ok(linhaDoTrecho('e de R$ 6.200,00, acrescida de auxilio-alimentacao de R$ 900,00.', t)); // a linha tem parte do trecho
  assert.ok(!linhaDoTrecho('2.4 O regime juridico dos cargos e o estatutario municipal.', t));
  assert.ok(!linhaDoTrecho('2.', t));
});

test('histórico do concurso: campo com vários itens e links de convocação', async () => {
  const { faltando, linksRelevantes, CAMPOS } = await import('../js/nucleo/panorama.js');
  assert.equal(CAMPOS.historico, 'Histórico do concurso');
  assert.ok(!faltando([]).includes('historico'));
  assert.equal(linksRelevantes([{ href: '/concursos/2019/convocacoes', texto: 'Convocações do concurso de 2019' }], 'https://www.orgao.gov.br/').length, 1);
});

test('link da inscrição: o endereço do edital perto de "inscrição"', async () => {
  const { linkInscricao } = await import('../js/nucleo/panorama.js');
  const t = 'Publicações em www.italva.rj.gov.br. 4.1 As inscrições serão feitas exclusivamente pela internet, no endereço https://conhecimento.fgv.br/concursos/italva26, de 10/01 a 10/02. Dúvidas: concursoitalva@fgv.br.';
  assert.equal(linkInscricao(t), 'https://conhecimento.fgv.br/concursos/italva26');
  assert.equal(linkInscricao('Inscrições no site www.vunesp.com.br.'), 'https://www.vunesp.com.br');
  assert.equal(linkInscricao('Sem endereço nenhum aqui.'), '');
  assert.equal(linkInscricao('Leia em www.italva.rj.gov.br a lei municipal.'), '');
});

test('subdomínio do órgão conta como o mesmo site', async () => {
  const { mesmoOrgao, linksRelevantes } = await import('../js/nucleo/panorama.js');
  assert.ok(mesmoOrgao('transparencia.italva.rj.gov.br', 'www.italva.rj.gov.br'));
  assert.ok(mesmoOrgao('www.italva.rj.gov.br', 'italva.rj.gov.br'));
  assert.ok(!mesmoOrgao('italva.rj.gov.br.evil.com', 'italva.rj.gov.br'));
  assert.ok(!mesmoOrgao('campos.rj.gov.br', 'italva.rj.gov.br'));
  assert.equal(linksRelevantes([{ href: 'https://transparencia.italva.rj.gov.br/remuneracao', texto: 'Remuneração' }], 'https://www.italva.rj.gov.br/').length, 1);
});
