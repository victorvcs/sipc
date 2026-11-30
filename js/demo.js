/* ------------------------- modo demonstração do app (v1.18) -------------------------
   Só no localhost: http://localhost:5502/?demo=app abre o SIPC sem conta, numa
   trilha FICTÍCIA com progresso, datas, panorama e um tópico pronto (sem gastar
   a IA, que o App Check bloqueia no localhost). Serve para a homologação e para
   o script que refaz os prints da Central de ajuda (scripts/prints-ajuda.mjs).
   Parâmetros: &aba=hoje|painel|trilhas|revisoes|datas|concurso|ajuda|novidades
               &topico=teoria|mapa|revisao  (abre o tópico de exemplo nessa parte)
               &apresentar=1 (no mapa, começa a apresentação ramo a ramo)
   Fora do localhost não faz nada. Script comum, carregado depois do concurso.js. */
const DEMO_TOPICO = { mat: 'Direito Administrativo', topico: 'Atos administrativos' };
const DEMO_CONTEUDO = {
  tempo: 15,
  pergunta: 'Por que um ato assinado pela pessoa errada pode ser anulado, mesmo com a melhor das intenções?',
  historia: '<p>Ana, servidora da Prefeitura de Exemplo, assinou a licença de um bar porque o chefe estava de férias. A intenção era boa, mas a lei dava essa assinatura só ao secretário. Meses depois, um vizinho reclamou e a licença caiu: faltou <b>competência</b>, um dos requisitos do ato.</p><p>É assim que a banca cobra: um caso concreto em que um requisito falha, e você precisa dizer o que acontece com o ato.</p>',
  resumo1: [['Requisitos', ['competência', 'finalidade', 'forma', 'motivo', 'objeto']], ['Atributos', ['presunção de legitimidade', 'imperatividade', 'autoexecutoriedade', 'tipicidade']], ['Extinção', ['anulação (ilegal)', 'revogação (inconveniente)', 'cassação', 'caducidade']]],
  resumo5: '<p><b>Requisitos</b> (CoFiFoMoOb): competência, finalidade e forma são vinculados; motivo e objeto podem ser discricionários.</p><p><b>Anulação</b> atinge ato ilegal, tem efeito retroativo e pode ser feita pela Administração ou pelo Judiciário. <b>Revogação</b> atinge ato legal que ficou inconveniente, não retroage e só a Administração faz.</p>',
  analogias: ['A competência é a chave da porta: sem a chave certa, a porta não abre, por melhor que seja a intenção.', 'Revogar é trocar o móvel de lugar porque não ficou bom; anular é tirar o móvel que nunca deveria ter entrado.'],
  mapa: ['Atos administrativos', [
    ['Conceito', ['Manifestação unilateral da Administração', 'Produz efeitos jurídicos imediatos']],
    ['Requisitos', ['Competência', 'Finalidade', 'Forma', 'Motivo', 'Objeto']],
    ['Atributos', ['Presunção de legitimidade', 'Imperatividade', 'Autoexecutoriedade']],
    ['Espécies', ['Normativos', 'Ordinatórios', 'Negociais', 'Enunciativos', 'Punitivos']],
    ['Prazos', ['Anular: 5 anos (Lei 9.784/99)', 'Salvo comprovada má-fé']],
    ['Exceções', ['Vício de competência pode ser convalidado', 'Competência exclusiva não se convalida']],
  ]],
  checklist: ['Sei os 5 requisitos (CoFiFoMoOb)', 'Diferencio anulação de revogação', 'Sei o prazo de 5 anos para anular'],
  flashcards: [['Quais requisitos são sempre vinculados?', 'Competência, finalidade e forma.'], ['Revogação retroage?', 'Não: tem efeito ex nunc.']],
};
function demoData(n){ return somarDiasHoje(n); }
async function demoApp(){
  try{ localStorage.setItem(CHAVE_VISTA, versaoDoAlerta()); }catch(e){}
  await demoPanorama(); // trilha sem conta, panorama e PDF de exemplo
  marcarTourVisto();
  const hoje = demoData(0);
  S.prova = { ...S.prova, nome: 'Prefeitura de Exemplo (fictício)', cargo: 'Analista Administrativo', bancaEdital: 'FGV', data: demoData(96) };
  S.dataProva = demoData(96);
  S.materias = [
    { nome: 'Direito Administrativo', peso: 20, topicos: ['Atos administrativos', 'Licitações', 'Poderes da Administração', 'Improbidade'] },
    { nome: 'Língua Portuguesa', peso: 15, topicos: ['Crase', 'Concordância', 'Regência', 'Interpretação de texto'] },
    { nome: 'Raciocínio Lógico', peso: 10, topicos: ['Proposições', 'Porcentagem', 'Sequências'] },
    { nome: 'Administração Pública', peso: 10, topicos: ['Planejamento', 'Gestão de pessoas', 'Orçamento público'] },
  ];
  const E = estadoVazio(), k = (m, t) => chave(m, t);
  [['Língua Portuguesa','Crase',-9], ['Língua Portuguesa','Concordância',-8], ['Direito Administrativo','Licitações',-7], ['Raciocínio Lógico','Proposições',-1], ['Administração Pública','Planejamento',-30]]
    .forEach(([m, t, d]) => { E.feito[k(m, t)] = demoData(d); E.revisoes.push(SIPC.revisao.agendar(m, t, demoData(d))); });
  E.foco[hoje] = 35*60; E.foco[demoData(-1)] = 80*60; E.foco[demoData(-2)] = 95*60;
  E.simulados = [
    { data: demoData(-14), total: 20, acertos: 11, nota: 55, seg: 3300, porMateria: {} },
    { data: demoData(-7), total: 20, acertos: 13, nota: 65, seg: 3100, porMateria: {} },
  ];
  E.notaCorte = { nota: 42, maximo: 60, ano: '2019', fonte: 'Resultado final publicado no site da banca (fictício)' };
  S.E = E; S.estadoOk = false;
  // No localhost a IA não responde (App Check): o simulado usa questões fictícias, montadas na hora.
  SIPC.ia = { ...SIPC.ia, gerarQuestoes: async ({ materia, topico, qtd = 5 }) => {
    await new Promise(r => setTimeout(r, 400 + Math.random() * 600));
    return Array.from({ length: qtd }, (_, i) => ({
      enun: `(Questão fictícia de demonstração) Sobre ${topico}, em ${materia}, um servidor da Prefeitura de Exemplo precisa decidir o caso ${i + 1}. Assinale a alternativa correta.`,
      alts: ['Alternativa correta de exemplo', 'Alternativa errada de exemplo 1', 'Alternativa errada de exemplo 2', 'Alternativa errada de exemplo 3', 'Alternativa errada de exemplo 4'],
      c: 0, just: 'Comentário fictício: a primeira alternativa é a correta neste exemplo; as outras trocam um conceito vizinho.',
    }));
  } };
  S.cronograma = [
    { evento: 'Inscrições', inicio: demoData(-5), fim: demoData(20) },
    { evento: 'Pagamento da taxa', inicio: demoData(21), fim: demoData(21) },
    { evento: 'Prova objetiva e discursiva', inicio: demoData(96), fim: demoData(96) },
    { evento: 'Gabarito preliminar', inicio: demoData(98), fim: demoData(98) },
  ];
  CONTEUDO['FGV|' + k(DEMO_TOPICO.mat, DEMO_TOPICO.topico)] = { C: DEMO_CONTEUDO };
  const q = new URLSearchParams(location.search);
  S.aba = q.get('aba') || 'hoje'; S.vista = null;
  render();
  const parte = q.get('topico');
  if(parte){
    abrirEstudo(DEMO_TOPICO.topico, DEMO_TOPICO.mat, null);
    S.estudo.parte = parte; render();
    if(parte === 'mapa' && q.get('apresentar')) setTimeout(() => apresentarMapa(false), 1800);
  }
  document.documentElement.dataset.demo = 'pronto';
}
if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('demo') === 'app'){
  const esperar = () => (window.SIPC && typeof S !== 'undefined' && S && S.tela !== 'carregando') ? demoApp().catch(e => console.error(e)) : setTimeout(esperar, 200);
  addEventListener('load', () => setTimeout(esperar, 300));
}
