/* ------------------------- material de apoio (v1.16) -------------------------
   Etapa opcional depois do edital (e em Editar trilha): o aluno anexa provas
   anteriores, exercícios ou apostila; o SIPC lê no aparelho, a IA descreve
   como a banca pergunta e só essa descrição (o "perfil da banca") fica na
   trilha do aluno. As questões dessa trilha seguem o perfil. Os arquivos e o
   texto inteiro nunca são guardados. Regras: js/nucleo/apoio.js.
   Script comum, carregado depois do app.js. */

const APOIO_TEXTO = 'Tem provas anteriores, listas de exercícios ou apostila deste concurso? Anexe aqui e o SIPC aprende como a banca costuma perguntar: o tamanho dos enunciados, os comandos e as pegadinhas. As suas questões ficam mais parecidas com as da prova, principalmente em concursos com pouca coisa na internet.';
const APOIO_TRANSPARENCIA = [
  'Os arquivos são lidos no seu aparelho.',
  'O texto vai para a IA do Google só para descrever o estilo da banca.',
  'Os arquivos e o texto inteiro não são guardados: fica só essa descrição, na sua trilha.',
  'A descrição não aparece para outros alunos.',
  'As questões continuam inéditas: nada do material é copiado.',
  'Para apagar, use Editar trilha › Material de apoio › Apagar.',
];

function apoioResumo(p){
  if(!p) return '';
  return `<div class="apoio-perfil"><b>Perfil da banca pronto</b> <span class="dim">· ${p.arquivos} ${p.arquivos===1?'arquivo':'arquivos'}${p.questoesVistas ? ' · ' + p.questoesVistas + ' questões analisadas' : ''}</span>
    ${p.enunciados ? `<p>${escHtml(p.enunciados)}</p>` : ''}
    ${p.comandos && p.comandos.length ? `<p class="dim">Comandos típicos: ${p.comandos.slice(0,4).map(c=>'"' + escHtml(c) + '"').join(', ')}</p>` : ''}</div>`;
}

function apoioFormulario(id, estado, onLer, onPular){
  const transp = `<details class="apoio-transp"><summary>O que acontece com os seus arquivos</summary><ul>${APOIO_TRANSPARENCIA.map(t=>`<li>${escHtml(t)}</li>`).join('')}</ul></details>`;
  if(estado && estado.status === 'lendo') return `<p role="status"><span class="spin" aria-hidden="true"></span> Lendo o material e descrevendo o estilo da banca…</p>`;
  return `<p class="dim" style="font-size:14px;margin:0 0 10px">${escHtml(APOIO_TEXTO)}</p>
    <div class="campo-f"><label class="f" for="${id}">Arquivos (PDF, Word ou TXT; até 5, de até 20 MB)</label><input type="file" id="${id}" multiple accept=".pdf,.docx,.txt"></div>
    ${transp}
    ${estado && estado.erro ? `<p class="erro-f" role="alert">${escHtml(estado.erro)}</p>` : ''}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn sec" onclick="${onLer}">Analisar o material</button>${onPular ? `<button class="btn link" onclick="${onPular}">Pular</button>` : ''}</div>`;
}

// Os arquivos escolhidos, pegos ANTES de redesenhar a tela (o redesenho troca o campo e a escolha se perde).
const apoioArquivos = inputId => [...((document.getElementById(inputId)||{}).files || [])];
// Lê os arquivos e pede o perfil. Devolve o perfil ou lança erro com mensagem para o aluno.
async function apoioLer(arqs){
  const erro = SIPC.apoio.conferirArquivos(arqs);
  if(erro) throw new Error(erro);
  limiteVisitante();
  const textos = [], semTexto = [];
  for(const a of arqs){
    let lido = null;
    try{ lido = await SIPC.lerArquivo(a); }catch(e){}
    const t = lido ? (lido.completo || lido.texto || '') : '';
    if(t.trim()) textos.push(t); else semTexto.push(a.name);
  }
  if(!textos.length) throw new Error('Não consegui tirar texto ' + (arqs.length>1?'destes arquivos':'deste arquivo') + '. PDF escaneado (imagem) não dá para ler.');
  const p = await SIPC.ia.extrairPerfilBanca({ textos, banca: S.prova.bancaEdital || (S.bancas||[])[0] || '', cargo: S.prova.cargo || S.filtroCargo || '', arquivos: textos.length });
  if(semTexto.length) avisar('Não consegui ler: ' + semTexto.join(', ') + '. O perfil veio dos outros.');
  return p;
}

/* ---------- no assistente, depois do edital ---------- */
function blocoApoio(){
  const A = S.apoio || {};
  if(A.status === 'pulado') return '';
  const conteudo = S.perfilBanca
    ? apoioResumo(S.perfilBanca) + `<button class="btn link" onclick="S.perfilBanca=null;S.apoio={};render(true)">Trocar o material</button>`
    : apoioFormulario('apArq', A, 'lerApoioAssistente()', "S.apoio={status:'pulado'};render(true)");
  return `<section class="apoio" aria-labelledby="apTit"><h3 id="apTit">Material de apoio <span class="dim">(opcional)</span></h3>${conteudo}</section>`;
}
async function lerApoioAssistente(){
  const arqs = apoioArquivos('apArq');
  S.apoio = { status: 'lendo' }; render(true);
  try{ S.perfilBanca = await apoioLer(arqs); S.apoio = { status: 'pronto' }; ev('apoio-perfil', S.perfilBanca.arquivos + ' arquivos · ' + S.perfilBanca.questoesVistas + ' questões'); }
  catch(e){ S.apoio = { status: 'erro', erro: mensagemIA(e) }; }
  render(true);
}

/* ---------- em Editar trilha ---------- */
function blocoApoioEditar(){
  if(!ED) return '';
  const t = S.trilhas.find(x=>x.id===ED.id) || (ED.id===S.trilhaAtual ? { perfilBanca: S.perfilBanca } : {});
  const p = t.perfilBanca || null, A = ED.apoio || {};
  return `<div class="campo apoio-editar"><span class="f">Material de apoio</span>
    ${p && !A.trocar ? apoioResumo(p) + `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn sec" onclick="ED.apoio={trocar:true};renderEditar()">Trocar o material</button><button class="btn link ruim-txt" onclick="apagarApoio()">Apagar</button></div>`
      : apoioFormulario('edApArq', A, 'lerApoioEditar()', p ? 'ED.apoio=null;renderEditar()' : null)}</div>`;
}
async function salvarPerfil(p){
  await SIPC.store.salvarTrilha(uid(), ED.id, { perfilBanca: p });
  const t = S.trilhas.find(x=>x.id===ED.id); if(t) t.perfilBanca = p;
  if(ED.id === S.trilhaAtual) S.perfilBanca = p;
}
async function lerApoioEditar(){
  const arqs = apoioArquivos('edApArq');
  ED.apoio = { status: 'lendo', trocar: true }; renderEditar();
  try{ const p = await apoioLer(arqs); await salvarPerfil(p); ED.apoio = null; ev('apoio-perfil', 'editar · ' + p.arquivos + ' arquivos'); avisar('Perfil da banca pronto. As próximas questões desta trilha já seguem o estilo do material.'); }
  catch(e){ ED.apoio = { status: 'erro', erro: mensagemIA(e), trocar: true }; }
  renderEditar();
}
async function apagarApoio(){
  try{ await salvarPerfil(null); ev('apoio-apagado', ''); avisar('Perfil da banca apagado. As questões voltam ao estilo geral da banca.'); }
  catch(e){ avisar('Não consegui apagar: ' + SIPC.traduzir(e)); }
  renderEditar();
}
