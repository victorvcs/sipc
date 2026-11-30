/* ------------------------- trocar o edital ou o cargo (v1.14) -------------------------
   Dentro do Editar trilha: o aluno manda o edital novo (ou só troca o cargo),
   o SIPC lê, mostra o que muda (tópicos que ficam com o progresso, que entram
   e que saem) e só troca depois da confirmação. As regras estão em
   js/nucleo/troca.js (SIPC.troca). Script comum, carregado depois do app.js. */

function trocaPermitida(){ return ED && ED.id === S.trilhaAtual && S.estadoOk; }

function abrirTroca(){
  if(!trocaPermitida()) { ED.erro = 'Abra esta trilha (em Minhas trilhas) para trocar o edital ou o cargo.'; return renderEditar(); }
  ED.troca = { etapa: 'escolher', modo: 'arquivo', cargo: S.prova.cargo || '', erro: null };
  renderEditar();
}
function cancelarTroca(){ if(ED) { ED.troca = null; renderEditar(); } }

function blocoTroca(){
  if(!ED) return '';
  if(!ED.troca) return `<div class="campo troca-campo"><span class="f">Edital e cargo</span>
      <p class="dim" style="font-size:13px;margin:0 0 8px">${S.prova && S.prova.cargo ? 'Cargo: <b>' + escHtml(S.prova.cargo) + '</b>. ' : ''}Saiu edital novo ou quer mudar de cargo? Troque sem perder o que já estudou.</p>
      <button class="btn sec" onclick="abrirTroca()">Trocar o edital ou o cargo</button></div>`;
  const T = ED.troca;
  if(T.etapa === 'lendo') return `<div class="troca"><h3>Trocar o edital ou o cargo</h3><p role="status"><span class="spin" aria-hidden="true"></span> Lendo o edital novo… Edital grande pode levar até um minuto.</p></div>`;
  if(T.etapa === 'comparar' || T.etapa === 'aplicando') return trocaComparar(T);
  return `<div class="troca"><h3>Trocar o edital ou o cargo</h3>
    <p class="dim" style="font-size:13px;margin:0 0 10px">Mande o edital novo. Para só trocar de cargo no mesmo edital, mande o mesmo edital e escreva o cargo novo.</p>
    <div class="qtd" role="group" aria-label="Como mandar o edital" style="margin-bottom:10px"><button class="chip ${T.modo==='arquivo'?'on':''}" aria-pressed="${T.modo==='arquivo'}" onclick="ED.troca.modo='arquivo';renderEditar()">Arquivo</button><button class="chip ${T.modo==='texto'?'on':''}" aria-pressed="${T.modo==='texto'}" onclick="ED.troca.modo='texto';renderEditar()">Colar o texto</button></div>
    ${T.modo === 'arquivo'
      ? `<div class="campo-f"><label class="f" for="trArq">Edital (PDF, Word, planilha ou TXT; até 5 arquivos)</label><input type="file" id="trArq" multiple accept="${ACEITOS}"></div>`
      : `<div class="campo-f"><label class="f" for="trTexto">Texto do edital</label><textarea id="trTexto" rows="5"></textarea></div>`}
    <div class="campo-f"><label class="f" for="trCargo">Cargo (como está no edital)</label><input type="text" id="trCargo" value="${escHtml(T.cargo)}" oninput="ED.troca.cargo=this.value"></div>
    ${T.cargos && T.cargos.length ? `<p class="f" style="margin:8px 0 6px">Cargos que aparecem no edital:</p><div class="qtd">${T.cargos.map((c,i)=>`<button class="chip" onclick="ED.troca.cargo=ED.troca.cargos[${i}];ED.troca.cargos=[];renderEditar()">${escHtml(c)}</button>`).join('')}</div>` : ''}
    ${T.erro ? `<p class="erro-f" role="alert">${escHtml(T.erro)}</p>` : ''}
    <div class="rep-acoes"><button class="btn sec" onclick="cancelarTroca()">Voltar</button><button class="btn" onclick="lerTroca()">Ler o edital novo</button></div></div>`;
}

async function lerTroca(){
  const T = ED && ED.troca; if(!T) return;
  const arqs = [...((document.getElementById('trArq')||{}).files || [])], colado = (document.getElementById('trTexto')||{}).value || '';
  if(T.modo === 'arquivo' && !arqs.length) { T.erro = 'Escolha o arquivo do edital.'; return renderEditar(); }
  if(T.modo === 'texto' && !colado.trim()) { T.erro = 'Cole o texto do edital.'; return renderEditar(); }
  if(arqs.length > 5) { T.erro = 'Envie até 5 arquivos de cada vez.'; return renderEditar(); }
  if(!SIPC.cargoValido(T.cargo)) { T.erro = 'Escreva o cargo, como está no edital.'; return renderEditar(); }
  T.erro = null; T.etapa = 'lendo'; renderEditar();
  try{
    limiteVisitante();
    let res, texto = colado, paginas = null, pdf = null;
    if(T.modo === 'arquivo'){
      const lidos = [];
      for(const a of arqs){
        if(a.size > 20e6) throw new Error('O arquivo ' + a.name + ' passa de 20 MB.');
        try{ lidos.push({ a, r: await SIPC.lerArquivo(a) }); }catch(e){ throw new Error('Não consegui ler ' + a.name + ': ' + e.message + '.'); }
      }
      const plan = lidos.find(x => x.r.tipo === 'planilha');
      if(plan){
        const p = SIPC.planilhaParaEdital(plan.r.abas);
        res = { materias: p.materias, banca: p.prova.banca, data: '', formato: S.formatoQuestoes, cronograma: [] };
      }
      texto = lidos.filter(x => x.r.tipo !== 'planilha').map(x => x.r.completo || x.r.texto).join('\n\n');
      const pdfLido = lidos.find(x => x.r.tipo === 'pdf');
      if(pdfLido){ paginas = pdfLido.r.paginasTexto; pdf = pdfLido.a; }
    }
    if(!res){
      const tr = SIPC.trechoDoCargo(texto, T.cargo);
      const ed = await SIPC.ia.extrairEdital(tr.texto, T.cargo);
      let cron = ed.cronograma || [];
      if(!cron.length){ try{ cron = await SIPC.ia.extrairCronograma(texto); }catch(e){} }
      res = { materias: ed.materias, banca: ed.banca, data: ed.dataProva || '', formato: ed.formatoQuestoes || 'multipla5', cronograma: cron, nome: ed.nome };
      if(!res.data){ const d = SIPC.cronograma.dataDaProva(cron); if(d) res.data = d; }
    }
    if(!ED || ED.troca !== T) return; // fechou no meio
    const novas = limparMaterias(res.materias.map(m => ({ ...m, faixa: '' })));
    if(!novas.length) throw new Error('Não encontrei a lista de matérias deste cargo no edital novo.');
    const cmp = SIPC.troca.compararEditais(S.materias, novas, SIPC.troca.chavesEstudadas(S.E));
    Object.assign(T, { etapa: 'comparar', res: { ...res, materias: novas }, cmp, texto, paginas, pdf, usarData: !!(res.data && res.data > hojeISO() && res.data !== S.dataProva) });
  }catch(e){
    if(!ED || ED.troca !== T) return;
    T.etapa = 'escolher'; T.erro = mensagemIA(e); T.cargos = e.cargoNaoEncontrado ? (e.cargos || []) : [];
  }
  renderEditar();
}

function trocaComparar(T){
  const c = T.cmp, est = c.ficam.filter(f => f.estudado).length, saemEst = c.saem.filter(s => s.estudado).length;
  const fmt = d => fmtData(dataDe(d), { day: '2-digit', month: '2-digit', year: 'numeric' });
  const lista = (itens, max = 6) => `<ul class="troca-lista">${itens.slice(0, max).map(x => `<li>${escHtml(x.topico)} <span class="dim">· ${escHtml(x.materia)}</span></li>`).join('')}${itens.length > max ? `<li class="dim">e mais ${itens.length - max}</li>` : ''}</ul>`;
  return `<div class="troca"><h3>O que muda com o edital novo</h3>
    <p class="dim" style="font-size:13px;margin:0 0 12px">Cargo: <b>${escHtml(T.cargo)}</b>${T.res.banca ? ' · banca ' + escHtml(T.res.banca) : ''} · ${T.res.materias.length} matérias. Nada muda até você confirmar.</p>
    <div class="troca-resumo">
      <div class="ok"><b class="num">${c.ficam.length}</b><span>tópicos continuam${est ? `, ${est} com o seu progresso` : ''}</span></div>
      <div class="novo"><b class="num">${c.entram.length}</b><span>tópicos entram no plano</span></div>
      <div class="sai"><b class="num">${c.saem.length}</b><span>tópicos saem do plano${saemEst ? `, ${saemEst} ${saemEst === 1 ? 'já estudado' : 'já estudados'}` : ''}</span></div>
    </div>
    ${c.entram.length ? `<details><summary>Ver os que entram</summary>${lista(c.entram)}</details>` : ''}
    ${c.saem.length ? `<details><summary>Ver os que saem</summary>${lista(c.saem)}<p class="dim" style="font-size:13px;margin:6px 0 0">O que você estudou deles fica no seu histórico, mas eles saem do plano e das revisões.</p></details>` : ''}
    ${c.renomeados ? `<p class="dim" style="font-size:13px;margin:8px 0 0">${c.renomeados} ${c.renomeados === 1 ? 'tópico mudou' : 'tópicos mudaram'} de nome no edital novo; o progresso vai junto.</p>` : ''}
    ${T.res.data && T.res.data > hojeISO() && T.res.data !== S.dataProva ? `<label class="troca-data"><input type="checkbox" ${T.usarData ? 'checked' : ''} onchange="ED.troca.usarData=this.checked"> Usar a data da prova do edital novo: <b>${fmt(T.res.data)}</b> (hoje: ${S.dataProva ? fmt(S.dataProva) : 'sem data'})</label>` : ''}
    <div class="rep-acoes"><button class="btn sec" onclick="cancelarTroca()" ${T.etapa === 'aplicando' ? 'disabled' : ''}>Cancelar</button><button class="btn" onclick="aplicarTroca()" ${T.etapa === 'aplicando' ? 'disabled' : ''}>${T.etapa === 'aplicando' ? 'Trocando…' : 'Confirmar a troca'}</button></div></div>`;
}

async function aplicarTroca(){
  const T = ED && ED.troca; if(!T || T.etapa !== 'comparar' || !trocaPermitida()) return;
  T.etapa = 'aplicando'; renderEditar();
  const novas = T.res.materias;
  const Enovo = SIPC.troca.migrarEstado(S.E, T.cmp.mapa, SIPC.troca.chavesDe(novas));
  const cron = T.res.cronograma && T.res.cronograma.length ? SIPC.cronograma.atualizarCronograma(S.cronograma, T.res.cronograma) : S.cronograma;
  const banca = T.res.banca ? bancaDaLista(T.res.banca) : (S.prova.bancaEdital || '');
  const prova = { ...S.prova, cargo: T.cargo.trim(), bancaEdital: banca, bancaADefinir: !banca, data: T.res.data || S.prova.data || '', formatoQuestoes: T.res.formato || S.formatoQuestoes, semEdital: false };
  const dataProva = T.usarData ? T.res.data : S.dataProva;
  const ritmo = { horas: S.horas, dias: S.dias.slice(), dataProva, qtdQuestoes: S.qtdQuestoes };
  const dados = JSON.parse(JSON.stringify({ materias: novas.map(m => ({ nome: m.nome, peso: m.peso, faixa: m.faixa || '', topicos: m.topicos })), prova, bancas: banca ? [banca] : S.bancas, cronograma: cron, ritmo }));
  try{
    await SIPC.store.salvarTrilha(uid(), S.trilhaAtual, dados);
  }catch(e){ T.etapa = 'comparar'; ED.erro = 'Não consegui trocar: ' + SIPC.traduzir(e) + '. Nada foi alterado.'; return renderEditar(); }
  // Trilha gravada: agora o progresso, com as chaves novas.
  S.materias = dados.materias; S.prova = prova; S.bancas = dados.bancas; S.cronograma = cron; S.formatoQuestoes = prova.formatoQuestoes; S.dataProva = dataProva;
  S.E = { ...estadoVazio(), ...Enovo }; salvarE(); await SIPC.store.salvarAgora().catch(() => {});
  const t = S.trilhas.find(x => x.id === S.trilhaAtual); if(t) Object.assign(t, dados);
  ev('trilha-edital-trocado', T.cargo + ' · ficam ' + T.cmp.ficam.length + ' · entram ' + T.cmp.entram.length + ' · saem ' + T.cmp.saem.length);
  // Panorama do edital novo, em segundo plano.
  if(window.iniciarPanorama && T.texto) { S.panorama = null; iniciarPanorama({ texto: T.texto, paginas: T.paginas, cargo: T.cargo, pdf: T.pdf }); }
  fecharEditar();
  avisar('Edital trocado: ' + T.cmp.ficam.length + ' tópicos continuam (o que você estudou foi junto), ' + T.cmp.entram.length + ' entram e ' + T.cmp.saem.length + ' saem. O plano de hoje já segue o edital novo.');
  render(true);
}
