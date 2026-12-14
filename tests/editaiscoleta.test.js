import { test } from 'node:test';
import assert from 'node:assert/strict';
import { editalFgv, resumoParaCatalogo, lerEditais } from '../ferramentas/editais-coleta.mjs';
import { lerChave } from '../ferramentas/gemini-node.mjs';

const BASE = 'https://conhecimento.fgv.br/concursos/dataprev26';
// Recorte real da página da Dataprev (14/12/2026): vários "Edital de convocação…" e o edital retificado.
const PAGINA = `
<a href="https://conhecimento.fgv.br/sites/default/files/concursos/18.11-edital-de-convocacao-quilombola-dataprev.pdf">Edital de convocação para Procedimento de Verificação</a>
<a href="https://conhecimento.fgv.br/sites/default/files/concursos/extrato-1a-retificacao-do-edital.pdf">1ª Retificação</a>
<a href="/sites/default/files/concursos/edital-original.pdf">Edital</a>
<a href="https://conhecimento.fgv.br/sites/default/files/concursos/29.10-edital-2-retificacao-dataprev.pdf">Edital (retificado em 04/11/2026)</a>
<a href="https://conhecimento.fgv.br/sites/default/files/concursos/x-tipo-1.pdf">Tipo 1</a>`;

test('acha o edital na página da FGV: o retificado mais novo, nunca "Edital de convocação"', () => {
  assert.equal(editalFgv(PAGINA, BASE), 'https://conhecimento.fgv.br/sites/default/files/concursos/29.10-edital-2-retificacao-dataprev.pdf');
  assert.equal(editalFgv('<a href="/a/edital.pdf">Edital</a>', BASE), 'https://conhecimento.fgv.br/a/edital.pdf');
  assert.equal(editalFgv('<a href="/a/c.pdf">Edital de convocação</a> <a href="/a/r.pdf">Resultado</a>', BASE), ''); // Macaé: sem edital
  assert.equal(editalFgv('<a href="/a/1.pdf">Edital (retificado em 01/10/2026)</a><a href="/a/2.pdf">Edital (retificado em 20/10/2026)</a>', BASE), 'https://conhecimento.fgv.br/a/2.pdf');
});

test('variações reais do link do edital na FGV (14/12/2026)', () => {
  const um = t => editalFgv(`<a href="/a/x.pdf">${t}</a>`, BASE);
  for (const t of ['Edital (07/12/2026)', 'Edital nº 01/2026 (compilado até a 1ª Retificação, de 20.07.2026)', 'Edital do XXXIX Concurso para Ingresso na Classe Inicial',
    'Edital (retificado em 09/04/2026 e atualizado em 09/06/2026)', 'Edital&nbsp;(retificação em 13/01/2025)'])
    assert.equal(um(t), 'https://conhecimento.fgv.br/a/x.pdf', t);
  for (const t of ['Edital n° 291/2026 Resultado do Recurso da Avaliação Médica', 'Edital de convocação para o Exame Psicotécnico&nbsp;(atualizado em 09/09/2025)',
    'Edital nº 30/2025 - Edital de Resultado Final', 'Edital Enap nº 340, de 03 de dezembro de 2026: recomposição de vagas remanescentes', '1ª RETIFICAÇÃO DO EDITAL Nº 01/2026'])
    assert.equal(um(t), '', t);
});

const LEITURA = {
  cargos: [
    { nome: 'Delegado de Polícia', escolaridade: 'superior', requisito: 'Bacharel em Direito', salario: 26876, vagas: null, provas: { salario: 'R$ 26.876,48' } },
    { nome: 'Agente', escolaridade: 'medio', requisito: '', salario: 9008, vagas: 10, provas: {} },
  ],
  resumo: { niveis: ['medio', 'superior'], salarioMin: 9008, salarioMax: 26876 },
};

test('catálogo leve: sem trechos; escolaridade = a menor; salário = o maior', () => {
  const r = resumoParaCatalogo(LEITURA);
  assert.deepEqual(r.cargos, ['Delegado de Polícia', 'Agente']);
  assert.equal(r.escolaridade, 'medio'); assert.equal(r.salario, 26876); assert.equal(r.salarioMin, 9008);
  assert.equal(JSON.stringify(r).includes('provas'), false);
  // um cargo sem escolaridade: não dá para dizer a menor, fica vazio
  const sem = resumoParaCatalogo({ cargos: [LEITURA.cargos[0], { ...LEITURA.cargos[1], escolaridade: '' }], resumo: { niveis: ['superior'], salarioMin: null, salarioMax: null } });
  assert.equal(sem.escolaridade, undefined); assert.equal(sem.salario, undefined);
});

test('coleta: lê o edital uma vez, usa o cache depois e relê quando o edital muda', async () => {
  const guardado = {};
  const cache = { ler: id => guardado[id] || null, gravar: (id, o) => { guardado[id] = o; } };
  let pagina = '<a href="/e/v1.pdf">Edital</a>', chamadasIA = 0;
  const dep = {
    baixar: async (url, bin) => bin ? Buffer.from(url) : pagina,
    paginasDoPdf: async () => ['DOS CARGOS requisitos vencimento R$ 9.007,67 Agente de Polícia: curso superior completo em qualquer área'],
    gerarJSON: async () => { chamadasIA++; return { cargos: [{ nome: 'Agente de Polícia', escolaridade: 'superior', trechoEscolaridade: 'curso superior completo em qualquer área', salario: 9007.67, trechoSalario: 'R$ 9.007,67' }] }; },
    cache, hoje: '2026-12-14', pausa: async () => {},
  };
  const novo = () => [{ id: 'fgv-pcpr', orgao: 'PC-PR', banca: 'FGV', cargo: 'Vários cargos (veja o edital)', fonte: { url: 'https://conhecimento.fgv.br/concursos/pcpr' }, historico: [] }];

  let itens = novo(); let rel = await lerEditais(itens, dep);
  assert.equal(rel.lidos, 1); assert.equal(chamadasIA, 1);
  assert.deepEqual([itens[0].cargo, itens[0].escolaridade, itens[0].salario], ['Agente de Polícia', 'superior', 9008]);
  assert.ok(guardado['fgv-pcpr'].cargos[0].provas.salario); // trecho fica no cache, não no catálogo

  itens = novo(); rel = await lerEditais(itens, dep);
  assert.equal(rel.doCache, 1); assert.equal(chamadasIA, 1); assert.equal(itens[0].salario, 9008);

  pagina = '<a href="/e/v2.pdf">Edital (retificado em 10/12/2026)</a>';
  itens = novo(); rel = await lerEditais(itens, dep);
  assert.equal(rel.lidos, 1); assert.equal(chamadasIA, 2);
  assert.equal(itens[0].historico.at(-1).situacao, 'retificado');

  // sem cota (limite 0): não chama a IA e mantém a leitura anterior
  pagina = '<a href="/e/v3.pdf">Edital (retificado em 12/12/2026)</a>';
  itens = novo(); rel = await lerEditais(itens, { ...dep, limite: 0 });
  assert.equal(rel.adiados, 1); assert.equal(chamadasIA, 2); assert.equal(itens[0].salario, 9008);
});

test('chave do Gemini: da variável ou do arquivo; sem chave, erro que explica onde gravar', () => {
  assert.equal(lerChave({ env: { GEMINI_API_KEY: ' abc ' } }), 'abc');
  assert.equal(lerChave({ env: {}, ler: () => '{"chave":"xyz"}' }), 'xyz');
  assert.equal(lerChave({ env: {}, ler: () => '\uFEFF{"chave":"bom"}' }), 'bom'); // arquivo gravado pelo PowerShell 5.1
  assert.throws(() => lerChave({ env: {}, ler: () => { throw new Error('sem arquivo'); } }), /gemini\.json/);
});
