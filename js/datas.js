/* ------------------------- cronograma do concurso -------------------------
   Datas lidas do edital (inscrição, isenção, prova, resultado). O aluno confere,
   acrescenta as dele e, se sair retificação, manda o arquivo novo ou só o
   cronograma. Avisos dentro do app e no lembrete do navegador; com o app
   fechado, quem avisa é a agenda do Google do próprio aluno.
   Script comum, carregado depois do app.js. */
const dataBR = d => fmtData(dataDe(d), {day:'2-digit', month:'2-digit', year:'numeric'});
const periodoTxt = i => i.fim ? dataBR(i.inicio) + ' a ' + dataBR(i.fim) : dataBR(i.inicio);
function faltaTxt(i){
  const n = SIPC.cronograma.faltam(i, hojeISO());
  const aberto = i.fim && i.inicio <= hojeISO();
  if(n === 0) return aberto ? 'termina hoje' : 'é hoje';
  if(n === 1) return aberto ? 'termina amanhã' : 'é amanhã';
  return (aberto ? 'termina em ' : 'em ') + n + ' dias';
}

async function salvarCronograma(lista){
  S.cronograma = lista;
  const t = S.trilhas.find(x=>x.id===S.trilhaAtual); if(t) t.cronograma = lista;
  if(S.trilhaAtual) await SIPC.store.salvarTrilha(uid(), S.trilhaAtual, {cronograma: JSON.parse(JSON.stringify(lista))});
}
// Só as datas que o aluno adicionou podem sair; as do edital mudam pela retificação.
async function removerData(i){
  if(!(S.cronograma[i] && S.cronograma[i].manual)) return;
  const lista = S.cronograma.filter((_,k)=>k!==i);
  try{ await salvarCronograma(lista); }catch(e){ avisar('Não consegui salvar: ' + SIPC.traduzir(e)); }
  render(true);
}
async function adicionarData(){
  const v = id => (document.getElementById(id)||{}).value || '';
  const item = {evento:v('dtEvento'), inicio:v('dtInicio'), fim:v('dtFim'), manual:true};
  if(!item.evento.trim() || !item.inicio){ S.dtErro = 'Escreva o nome da data e escolha o dia.'; render(true); return; }
  S.dtErro = null;
  try{ await salvarCronograma(SIPC.cronograma.validarCronograma([...S.cronograma, item])); }catch(e){ avisar('Não consegui salvar: ' + SIPC.traduzir(e)); }
  render(true);
}
// Retificação ou trilha antiga: lê as datas de um ou mais arquivos (edital,
// cronograma e anexos separados) e do texto colado, numa chamada só de IA.
const MAX_ARQ_DATAS = 5;
async function lerDatas(){
  const arqs = [...((document.getElementById('dtArq')||{}).files || [])], colado = (document.getElementById('dtTexto')||{}).value || '';
  if(!arqs.length && !colado.trim()){ S.dtErro2 = 'Anexe um ou mais arquivos, ou cole o cronograma.'; render(true); return; }
  if(arqs.length > MAX_ARQ_DATAS){ S.dtErro2 = 'Envie até ' + MAX_ARQ_DATAS + ' arquivos de cada vez.'; render(true); return; }
  S.dtLendo = true; S.dtErro2 = null; render(true);
  try{
    limiteVisitante();
    const textos = [], semTexto = [];
    for(const a of arqs){
      let lido = null;
      try{ lido = await SIPC.lerArquivo(a); }catch(e){}
      const t = lido ? lido.completo || lido.texto : '';
      if(t && t.trim()) textos.push(t); else semTexto.push(a.name);
    }
    if(colado.trim()) textos.push(colado);
    if(!textos.length) throw new Error('Não consegui tirar texto ' + (arqs.length>1?'destes arquivos':'deste arquivo') + '. Use PDF, Word ou cole o cronograma.');
    const novas = await SIPC.ia.extrairCronograma(textos.length > 1 ? textos : textos[0]);
    if(!novas.length) throw new Error('Não encontrei datas ' + (textos.length>1?'nestes arquivos':'neste arquivo') + '. Se o cronograma é um documento separado, envie-o junto ou adicione as datas abaixo. Nada foi alterado.');
    if(semTexto.length) avisar('Não consegui ler: ' + semTexto.join(', ') + '. As datas vieram dos outros.');
    await salvarCronograma(SIPC.cronograma.atualizarCronograma(S.cronograma, novas));
    avisar('Cronograma atualizado com ' + novas.length + (novas.length===1?' data':' datas') + '. Confira com o edital.');
    // v1.14: a retificação mudou a data da prova? Pergunta antes de mudar o plano.
    const d = SIPC.cronograma.dataDaProva(S.cronograma);
    S.dtNovaProva = d && d > hojeISO() && d !== S.dataProva ? d : null;
  }catch(e){ S.dtErro2 = mensagemIA(e); }
  S.dtLendo = false; render(true);
}

async function usarNovaDataProva(){
  const d = S.dtNovaProva; if(!d) return;
  const ritmo = {horas:S.horas, dias:S.dias.slice(), dataProva:d, qtdQuestoes:S.qtdQuestoes};
  const prova = {...S.prova, data:d};
  try{ if(S.trilhaAtual) await SIPC.store.salvarTrilha(uid(), S.trilhaAtual, {ritmo, prova}); }
  catch(e){ avisar('Não consegui salvar: ' + SIPC.traduzir(e) + '. Nada foi alterado.'); return; }
  S.dataProva = d; S.prova = prova; S.dtNovaProva = null;
  const t = S.trilhas.find(x=>x.id===S.trilhaAtual); if(t){ t.ritmo = ritmo; t.prova = prova; }
  ev('prova-nova-data', d);
  avisar('Data da prova atualizada. O plano já se reorganizou a partir de hoje.'); render(true);
}

function linhaData(i, k, passada){
  return `<li class="data-item ${passada?'passada':''}">
    <div class="data-dia num">${dataBR(i.inicio).slice(0,5)}</div>
    <div class="data-txt"><b>${escHtml(i.evento)}</b><span class="dim">${periodoTxt(i)}${passada?'':' · '+faltaTxt(i)}${i.manual?' · você adicionou':' · prevista no edital'}</span></div>
    <div class="data-acoes">${passada?'':`<a class="btn sec" href="${escHtml(SIPC.cronograma.linkAgenda(i, S.prova.nome))}" target="_blank" rel="noopener" aria-label="Pôr ${escHtml(i.evento)} no Google Agenda">Google</a>
      <a class="btn sec" href="${escHtml(SIPC.cronograma.linkOutlook(i, S.prova.nome))}" target="_blank" rel="noopener" aria-label="Pôr ${escHtml(i.evento)} no Outlook">Outlook</a>`}
      ${i.manual?`<button class="arq-x" onclick="removerData(${k})" aria-label="Remover ${escHtml(i.evento)}">${ico('x')}</button>`:''}</div>
  </li>`;
}
// Um arquivo com todas as próximas datas, para qualquer agenda (Apple, celular, Outlook).
function baixarIcs(){
  const prox = SIPC.cronograma.proximasDatas(S.cronograma, hojeISO());
  if(!prox.length){ avisar('Não há datas futuras para levar à agenda.'); return; }
  const ics = SIPC.cronograma.gerarIcs(prox, S.prova.nome);
  const nome = 'sipc-datas-' + String(S.prova.nome||'concurso').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40) + '.ics';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], {type:'text/calendar;charset=utf-8'}));
  a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
  avisar('Arquivo baixado. Abra-o para pôr ' + prox.length + (prox.length>1?' datas':' data') + ' na sua agenda, com aviso na véspera.');
}
function abaDatas(){
  const hoje = hojeISO(), todas = (S.cronograma||[]).map((i,k)=>({i,k})), proximas = SIPC.cronograma.proximasDatas(S.cronograma, hoje);
  const futura = i => proximas.includes(i);
  const lista = todas.filter(x=>futura(x.i)), passadas = todas.filter(x=>!futura(x.i));
  return `<div class="datas">
    <section class="bloco">
      <h2 style="font-size:20px;margin-bottom:6px">Datas previstas no edital</h2>
      <p class="dim" style="font-size:14px;margin:0 0 14px">Datas identificadas no edital pelo SIPC. A leitura pode errar e o edital pode mudar por retificação: a data que vale é sempre a do edital e das publicações oficiais da banca. Ponha as datas na sua agenda para ser avisado mesmo com o SIPC fechado.</p>
      ${S.dtNovaProva ? `<div class="nota destaque-prova" role="status">${ico('info')}<div><b>A data da prova mudou para ${escHtml(fmtData(dataDe(S.dtNovaProva),{day:'2-digit',month:'2-digit',year:'numeric'}))}.</b> ${S.dataProva ? 'O seu plano usa ' + escHtml(fmtData(dataDe(S.dataProva),{day:'2-digit',month:'2-digit',year:'numeric'})) + '.' : ''} Usar a nova data? O plano se reorganiza a partir de hoje.
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn" onclick="usarNovaDataProva()">Usar a nova data</button><button class="btn sec" onclick="S.dtNovaProva=null;render(true)">Manter a atual</button></div></div></div>` : ''}
      ${conferirRetificacaoNota()}
      ${lista.length ? `<ul class="data-lista">${lista.map(x=>linhaData(x.i,x.k,false)).join('')}</ul>
      <button class="btn link" onclick="baixarIcs()">${ico('calendar')} Baixar todas para qualquer agenda (.ics)</button>` : `<p class="vazio">${todas.length?'Todas as datas já passaram.':'Nenhuma data ainda. Envie o edital abaixo: eu procuro as datas previstas no arquivo inteiro.'}</p>`}
      ${passadas.length ? `<details class="data-passadas"><summary>Datas que já passaram (${passadas.length})</summary><ul class="data-lista">${passadas.map(x=>linhaData(x.i,x.k,true)).join('')}</ul></details>` : ''}
    </section>
    <section class="bloco">
      <h3>Saiu retificação?</h3>
      <p class="dim" style="font-size:14px;margin:0 0 12px">Mande o edital novo, a retificação ou só o cronograma. Se o concurso tem edital, cronograma e anexos separados, mande todos juntos: eu junto as datas. As datas lidas são trocadas pelas novas, e as que você adicionou ficam.</p>
      <div class="campo-f"><label class="f" for="dtArq">Arquivos (PDF, Word ou TXT, até ${MAX_ARQ_DATAS})</label><input type="file" id="dtArq" multiple accept=".pdf,.docx,.txt" ${S.dtLendo?'disabled':''}></div>
      <div class="campo-f"><label class="f" for="dtTexto">Ou cole o cronograma</label><textarea id="dtTexto" rows="4" ${S.dtLendo?'disabled':''}></textarea></div>
      ${S.dtErro2 ? `<p class="erro-f" role="alert">${escHtml(S.dtErro2)}</p>` : ''}
      <button class="btn" onclick="lerDatas()" ${S.dtLendo?'disabled':''}>${S.dtLendo?'Lendo as datas…':'Atualizar cronograma'}</button>
    </section>
    <section class="bloco">
      <h3>Adicionar uma data</h3>
      <div class="campo-f"><label class="f" for="dtEvento">O que acontece</label><input type="text" id="dtEvento" maxlength="160" placeholder="Ex.: Pagar a taxa de inscrição"></div>
      <div class="data-campos">
        <div class="campo-f"><label class="f" for="dtInicio">Dia</label><input type="date" id="dtInicio"></div>
        <div class="campo-f"><label class="f" for="dtFim">Até (opcional)</label><input type="date" id="dtFim"></div>
      </div>
      ${S.dtErro ? `<p class="erro-f" role="alert">${escHtml(S.dtErro)}</p>` : ''}
      <button class="btn sec" onclick="adicionarData()">Adicionar</button>
    </section>
  </div>`;
}

// Aviso na tela de hoje e no lembrete do navegador.
const datasPerto = () => SIPC.cronograma.datasUrgentes(S.cronograma, hojeISO());
function cartaoDatas(){
  const prox = SIPC.cronograma.proximasDatas(S.cronograma, hojeISO()).slice(0,3);
  return `<section class="bloco p-datas"><h3>Próximas datas previstas no edital</h3>
    ${prox.length ? `<ul class="ev-lista">${prox.map(i=>`<li><span>${escHtml(i.evento)}</span><b class="num">${dataBR(i.inicio).slice(0,5)} · ${escHtml(faltaTxt(i))}</b></li>`).join('')}</ul>` : '<p class="dim" style="font-size:14px;margin:0">Ainda não temos as datas previstas no edital deste concurso.</p>'}
    ${prox.length ? '<p class="dim" style="font-size:12px;margin:8px 0 0">Confira sempre no edital e nas retificações oficiais.</p>' : ''}<button class="btn link" onclick="irAba('datas')">${prox.length?'Ver o cronograma completo':'Enviar o edital ou o cronograma'}</button></section>`;
}
// Dois dias antes de uma data do edital: conferir se saiu retificação.
const datasRetificacao = () => SIPC.cronograma.conferirRetificacao(S.cronograma, hojeISO());
function conferirRetificacaoNota(){
  const r = datasRetificacao(); if(!r.length) return '';
  return `<div class="nota">${ico('info')}<div><b>Confira se saiu retificação do edital:</b> ${r.map(i=>escHtml(i.evento)+' ('+escHtml(faltaTxt(i))+')').join(' · ')}. Se saiu, mande o arquivo novo em "Saiu retificação?".</div></div>`;
}
function avisoDatas(){
  const u = datasPerto(); if(!u.length) return '';
  const r = datasRetificacao();
  if(r.length) return `<div class="nota">${ico('info')}<div><b>Datas previstas no edital chegando:</b> ${u.slice(0,3).map(i=>escHtml(i.evento)+' ('+escHtml(faltaTxt(i))+')').join(' · ')}. Confira se saiu retificação do edital antes de ${escHtml(r[0].evento)}. <button class="btn link" onclick="irAba('datas')">Ver cronograma</button></div></div>`;
  return `<div class="nota">${ico('info')}<div><b>Datas previstas no edital chegando:</b> ${u.slice(0,3).map(i=>escHtml(i.evento)+' ('+escHtml(faltaTxt(i))+')').join(' · ')}. <button class="btn link" onclick="irAba('datas')">Ver cronograma</button></div></div>`;
}
