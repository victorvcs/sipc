import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/nucleo/radar.js';

const HOJE = '2026-12-10';
const fonte = (data = '2026-12-01') => ({ nome: 'Teste', url: 'https://exemplo.gov.br/x', data });
const C = (id, o) => ({ id, orgao: 'Órgão ' + id, cargo: 'Analista', situacao: 'aberto', fonte: fonte(), ...o });
const perfil = o => ({ ...R.perfilVazio(), areas: ['tribunais'], escolaridade: 'superior', ...o });

test('perfil só fica completo com área e escolaridade', () => {
  assert.equal(R.perfilCompleto(R.perfilVazio()), false);
  assert.equal(R.perfilCompleto({ ...R.perfilVazio(), areas: ['ti'] }), false);
  assert.equal(R.perfilCompleto(perfil()), true);
});

test('inferirAreas pelo órgão e cargo', () => {
  assert.deepEqual(R.inferirAreas('Tribunal Regional do Trabalho', 'Analista Judiciário'), ['tribunais']);
  assert.ok(R.inferirAreas('Secretaria de Fazenda', 'Auditor Fiscal').includes('fiscal'));
  assert.ok(R.inferirAreas('Banco do Brasil', 'Escriturário').includes('bancaria'));
  assert.ok(R.inferirAreas('Ministério X', 'Analista de Tecnologia da Informação').includes('ti'));
  assert.deepEqual(R.inferirAreas('Ministério X', 'Agente Administrativo'), ['administrativa']);
  assert.ok(!R.inferirAreas('Tribunal de Justiça', 'Oficial de Justiça').includes('militar'));
  assert.ok(R.inferirAreas('Comando da Marinha', 'Fuzileiro Naval').includes('militar'));
});

test('item sem fonte oficial não entra', () => {
  assert.equal(R.itemValido(C('a', { areas: ['tribunais'] })), true);
  assert.equal(R.itemValido(C('a', { fonte: { nome: 'x', url: 'http://sem-https', data: '2026-12-01' } })), false);
  assert.equal(R.itemValido(C('a', { fonte: null })), false);
  assert.equal(R.itemValido(C('a', { situacao: 'boato' })), false);
});

test('escolaridade acima da do aluno barra', () => {
  const a = R.avaliar(perfil({ escolaridade: 'medio' }), C('a', { areas: ['tribunais'], escolaridade: 'superior' }));
  assert.equal(a.passa, false); assert.ok(a.barreiras.includes('escolaridade'));
  assert.equal(R.avaliar(perfil(), C('b', { areas: ['tribunais'], escolaridade: 'medio' })).passa, true);
});

test('salário informado abaixo do mínimo barra; ausente vira ressalva', () => {
  const p = perfil({ salarioMin: 6000 });
  assert.equal(R.avaliar(p, C('a', { areas: ['tribunais'], salario: 4000 })).passa, false);
  const ok = R.avaliar(p, C('b', { areas: ['tribunais'], salario: 9000 }));
  assert.equal(ok.passa, true); assert.ok(ok.motivos.includes('Acima de R$ 6 mil'));
  const sem = R.avaliar(p, C('c', { areas: ['tribunais'] }));
  assert.equal(sem.passa, true); assert.ok(sem.ressalvas.includes('Salário não informado na fonte'));
  assert.equal(sem.nivel, 'combina');
});

test('estado: fora dos marcados barra, a menos que aceite mudar; nacional sempre passa', () => {
  const p = perfil({ ufs: ['RJ'] });
  assert.equal(R.avaliar(p, C('a', { areas: ['tribunais'], uf: ['SP'] })).passa, false);
  assert.equal(R.avaliar({ ...p, mudaEstado: true }, C('a', { areas: ['tribunais'], uf: ['SP'] })).passa, true);
  const n = R.avaliar(p, C('b', { areas: ['tribunais'], uf: ['BR'] }));
  assert.equal(n.passa, true); assert.ok(n.motivos.includes('Vagas em todo o país'));
  assert.ok(R.avaliar(p, C('c', { areas: ['tribunais'], uf: ['RJ'] })).motivos.includes('Você marcou RJ'));
});

test('militar só aparece para quem marcou militar', () => {
  const c = C('a', { areas: ['militar'] });
  assert.equal(R.avaliar(perfil({ areas: ['tribunais', 'militar'] }), c).passa, true);
  assert.equal(R.avaliar(perfil({ areas: ['tribunais'] }), C('b', { areas: ['tribunais'], regime: 'militar' })).passa, false);
});

test('área diferente barra, mas o cargo digitado salva', () => {
  const c = C('a', { areas: ['fiscal'], cargo: 'Auditor Fiscal' });
  assert.equal(R.avaliar(perfil(), c).passa, false);
  const a = R.avaliar(perfil({ cargo: 'auditor' }), c);
  assert.equal(a.passa, true); assert.equal(a.motivos[0], 'Cargo de Auditor Fiscal');
});

test('nunca devolve percentual', () => {
  const a = R.avaliar(perfil(), C('a', { areas: ['tribunais'], uf: ['BR'] }));
  assert.ok(['muito', 'combina'].includes(a.nivel));
  assert.ok(!JSON.stringify(a).includes('%'));
});

test('lista: tira encerrados e inscrição vencida; ordena aberto → autorizado → previsto', () => {
  const cat = [
    C('prev', { areas: ['tribunais'], situacao: 'previsto' }),
    C('aut-velho', { areas: ['tribunais'], situacao: 'autorizado', fonte: fonte('2026-01-01') }),
    C('aut-novo', { areas: ['tribunais'], situacao: 'autorizado', fonte: fonte('2026-11-01') }),
    C('ab-longe', { areas: ['tribunais'], inscricoesAte: '2027-02-01' }),
    C('ab-perto', { areas: ['tribunais'], inscricoesAte: '2026-12-15' }),
    C('ab-vencido', { areas: ['tribunais'], inscricoesAte: '2026-12-01' }),
    C('fim', { areas: ['tribunais'], situacao: 'encerrado' }),
    { id: 'lixo' },
  ];
  assert.deepEqual(R.listar(perfil(), cat, HOJE).map(x => x.c.id), ['ab-perto', 'ab-longe', 'aut-novo', 'aut-velho', 'prev']);
  assert.deepEqual(R.contar(R.listar(perfil(), cat, HOJE)), { aberto: 2, andamento: 0, autorizado: 2, previsto: 1 });
});

test('lista vazia sugere o filtro que mais traz concursos', () => {
  const cat = [C('a', { areas: ['tribunais'], uf: ['SP'], salario: 5000 }), C('b', { areas: ['fiscal'], uf: ['RJ'] })];
  const p = perfil({ ufs: ['RJ'], salarioMin: 6000 });
  assert.equal(R.listar(p, cat, HOJE).length, 0);
  const s = R.afrouxar(p, cat, HOJE);
  assert.deepEqual(s.map(x => x.campo), ['areas']);
  assert.equal(R.afrouxar({ ...p, salarioMin: 0 }, cat, HOJE)[0].campo, 'ufs');
});

test('resumo do perfil em linguagem do aluno', () => {
  assert.equal(R.resumoPerfil(perfil({ areas: ['tribunais', 'fiscal'], ufs: ['RJ', 'SP'], salarioMin: 6000 })),
    'Tribunais, Fiscal · Superior · RJ, SP · a partir de R$ 6 mil');
  assert.equal(R.resumoPerfil(perfil()), 'Tribunais · Superior · Todo o país');
});

test('primeiro acesso não gera aviso de novos; depois, só os que entraram', () => {
  const cat = [C('a', { areas: ['tribunais'] }), C('b', { areas: ['tribunais'] })];
  const p = perfil();
  assert.deepEqual(R.avisos(p, R.estadoVazio(), cat, HOJE), []);
  let est = R.conhecer(R.estadoVazio(), R.listar(p, cat, HOJE));
  const cat2 = [...cat, C('c', { areas: ['tribunais'] })];
  const av = R.avisos(p, est, cat2, HOJE);
  assert.equal(av.length, 1); assert.equal(av[0].tipo, 'novos'); assert.deepEqual(av[0].ids, ['c']);
  est = R.marcarVisto(est, av[0], cat2);
  assert.deepEqual(R.avisos(p, est, cat2, HOJE), []);
  assert.deepEqual(R.avisos({ ...p, avisos: { novos: false, prazo: true } }, R.conhecer(R.estadoVazio(), R.listar(p, cat, HOJE)), cat2, HOJE), []);
});

test('acompanhado que muda de situação avisa uma vez', () => {
  const c = C('a', { areas: ['tribunais'], situacao: 'autorizado' });
  let est = R.alternarAcompanhar(R.estadoVazio(), c);
  assert.equal(est.acompanhando.a, true);
  const depois = [{ ...c, situacao: 'aberto', inscricoesAte: '2027-01-30' }];
  const av = R.avisos(perfil(), est, depois, HOJE);
  assert.deepEqual(av.map(x => [x.tipo, x.de, x.para]), [['mudou', 'autorizado', 'aberto']]);
  est = R.marcarVisto(est, av[0], depois);
  assert.deepEqual(R.avisos(perfil(), est, depois, HOJE), []);
  assert.equal(R.alternarAcompanhar(est, c).acompanhando.a, undefined);
});

test('prazo de inscrição avisa em 7 e de novo em 2 dias', () => {
  const c = C('a', { areas: ['tribunais'], inscricoesAte: '2026-12-16' });
  let est = R.alternarAcompanhar(R.estadoVazio(), c);
  const a7 = R.avisos(perfil(), est, [c], HOJE);
  assert.deepEqual(a7.map(x => [x.tipo, x.dias]), [['prazo', 6]]);
  est = R.marcarVisto(est, a7[0], [c]);
  assert.deepEqual(R.avisos(perfil(), est, [c], '2026-12-12'), []);
  const a2 = R.avisos(perfil(), est, [c], '2026-12-14');
  assert.equal(a2[0].chave, 'prazo:a:2');
  assert.deepEqual(R.avisos(perfil(), est, [c], '2026-12-17'), []);
});

test('podar tira o que sumiu do catálogo', () => {
  const est = { acompanhando: { a: true, x: true }, conhecidos: { a: 'aberto', x: 'aberto' }, vistos: { 'prazo:x:2': true, 'prazo:a:7': true, 'novos:a,x': true, 'novos:a': true } };
  assert.deepEqual(R.podar(est, [C('a')]), { acompanhando: { a: true }, conhecidos: { a: 'aberto' }, vistos: { 'prazo:a:7': true, 'novos:a': true } });
});

test('dados da trilha: aberto leva o edital; autorizado nasce sem edital', () => {
  const ab = R.dadosTrilha(C('a', { orgao: 'TRT 1', cargo: 'Analista', banca: 'FGV', dataProva: '2027-03-01' }));
  assert.deepEqual(ab, { nome: 'TRT 1 · Analista', cargo: 'Analista', banca: 'FGV', dataProva: '2027-03-01', semEdital: false, editalUrl: 'https://exemplo.gov.br/x' });
  assert.equal(R.dadosTrilha(C('b', { situacao: 'autorizado' })).semEdital, true);
});

test('em andamento vem depois de aberto e leva o edital', () => {
  const cat = [C('aut', { areas: ['tribunais'], situacao: 'autorizado' }), C('and', { areas: ['tribunais'], situacao: 'andamento' }), C('ab', { areas: ['tribunais'] })];
  assert.deepEqual(R.listar(perfil(), cat, HOJE).map(x => x.c.id), ['ab', 'and', 'aut']);
  assert.equal(R.dadosTrilha(cat[1]).semEdital, false);
});
test('cargo digitado acha dentro da lista de cargos', () => {
  const a = R.avaliar(perfil({ areas: ['ti'], cargo: 'tecnologista' }), C('a', { areas: ['saude'], cargo: 'Pesquisador e mais 2', cargos: ['Pesquisador', 'Tecnologista em Saúde Pública'] }));
  assert.equal(a.passa, true); assert.equal(a.motivos[0], 'Cargo de Tecnologista em Saúde Pública');
});

test('mesmo nível: estado marcado vem antes de estado não informado', () => {
  const cat = [C('sem-uf', { areas: ['tribunais'], situacao: 'andamento', ordem: 0 }), C('rj', { areas: ['tribunais'], situacao: 'andamento', uf: ['RJ'], ordem: 5 })];
  assert.deepEqual(R.listar(perfil({ ufs: ['RJ'], salarioMin: 6000 }), cat, HOJE).map(x => x.c.id), ['rj', 'sem-uf']);
});

test('reais em linguagem simples', () => {
  assert.equal(R.reais(6000), 'R$ 6 mil'); assert.equal(R.reais(13900), 'R$ 13,9 mil'); assert.equal(R.reais(950), 'R$ 950');
});

test('trilha de concurso com vários cargos usa só o órgão e deixa o cargo para o aluno', () => {
  const d = R.dadosTrilha(C('a', { orgao: 'TJRJ', cargo: 'Vários cargos (veja o edital)', situacao: 'andamento' }));
  assert.equal(d.nome, 'TJRJ'); assert.equal(d.cargo, '');
  assert.equal(R.dadosTrilha(C('b', { orgao: 'MGI', cargo: 'A e B', cargos: ['A', 'B'] })).cargo, '');
});

test('salário digitado pelo aluno, em vários formatos', () => {
  for (const [txt, v] of [['12500', 12500], ['12.500', 12500], ['R$ 12.500,00', 12500], ['12,5 mil', 12500], ['12k', 12000], ['15 mil', 15000], ['30000', 30000]])
    assert.equal(R.lerSalario(txt), v, txt);
  for (const txt of ['', 'abc', '500', '250000', '12,5,3 mil']) assert.equal(R.lerSalario(txt), null, txt);
  assert.equal(R.reais(12500), 'R$ 12,5 mil');
  const p = perfil({ salarioMin: 12500 });
  assert.equal(R.avaliar(p, C('a', { areas: ['tribunais'], salario: 12000 })).passa, false);
  assert.equal(R.resumoPerfil(p), 'Tribunais · Superior · Todo o país · a partir de R$ 12,5 mil');
});

test('escolaridade pelo cargo só quando o nome diz o cargo', () => {
  assert.equal(R.escolaridadePeloCargo(C('a', { orgao: 'Tribunal de Justiça do Estado do Amapá - Juiz de Direito Substituto', cargo: 'Vários cargos (veja o edital)' })), 'superior');
  assert.equal(R.escolaridadePeloCargo(C('b', { orgao: 'Defensoria Pública do Estado do Rio de Janeiro', cargo: 'Vários cargos (veja o edital)' })), '');
  assert.equal(R.escolaridadePeloCargo(C('c', { orgao: 'Tribunal de Justiça do Estado da Paraíba', cargo: 'Vários cargos (veja o edital)' })), '');
  const a = R.avaliar(perfil({ escolaridade: 'medio', areas: ['juridica'] }), C('d', { orgao: 'TJSC - Juiz Substituto', areas: ['juridica'] }));
  assert.ok(a.barreiras.includes('escolaridade'));
  const b = R.avaliar(perfil({ areas: ['juridica'] }), C('e', { orgao: 'TJSC - Juiz Substituto', areas: ['juridica'] }));
  assert.ok(b.motivos.includes('Exige nível superior (pelo cargo)'));
});

test('filtros da lista: área, estado (nacional entra) e busca', () => {
  const p = perfil({ areas: ['tribunais', 'ti'], ufs: ['RJ', 'SP'] });
  const cat = [C('a', { orgao: 'TJRJ', cargo: 'Técnico judiciário', areas: ['tribunais'], uf: ['RJ'] }), C('b', { orgao: 'Dataprev', cargo: 'Analista de TI', areas: ['ti'], uf: ['BR'] }), C('c', { orgao: 'TJSP', cargo: 'Escrevente', areas: ['tribunais'], uf: ['SP'] })];
  const l = cat.map(c => ({ c, a: R.avaliar(p, c) }));
  assert.deepEqual(R.filtrarLista(l, { area: 'ti' }).map(x => x.c.id), ['b']);
  assert.deepEqual(R.filtrarLista(l, { uf: 'RJ' }).map(x => x.c.id), ['a', 'b']);
  assert.deepEqual(R.filtrarLista(l, { busca: 'analista' }).map(x => x.c.id), ['b']);
  assert.deepEqual(R.opcoesFiltro(l, p).uf, [['RJ', 'RJ', 2], ['SP', 'SP', 2]]);
});
