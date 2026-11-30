/* ------------------------- simulado (v1.18) -------------------------
   Aba Simulado: o aluno escolhe o tamanho, o SIPC monta as questões do edital
   todo pelo peso das matérias, cronometra no ritmo da prova e corrige no fim.
   Os erros entram no registro de acertos (Precisa de atenção) e adiantam a
   revisão dos tópicos já estudados. Regras: js/nucleo/simulado.js.
   Só números ficam na trilha (S.E.simulados); a prova em andamento fica neste
   aparelho (localStorage) para não se perder se a página recarregar.
   Script comum, carregado depois do app.js. */
let SIM = null; // {status:'gerando'|'fazendo'|'pausado'|'resultado'|'erro', ...}
let SIM_RELOGIO = null;
// v1.18.1: cada simulado pertence a uma trilha (SIM.trilha). Ao trocar de
// trilha, o da outra fica guardado no aparelho com a chave dela e a tela
// mostra o simulado da trilha aberta.
const trilhaDoSim = () => S.trilhaAtual || 'sem';
const SIM_LOCAL = (tid = trilhaDoSim()) => 'sipc::simulado::' + tid;
const simGuardar = () => { if(!SIM) return; const k = SIM_LOCAL(SIM.trilha || trilhaDoSim());
  try{ if(SIM.status === 'fazendo' || SIM.status === 'pausado') localStorage.setItem(k, JSON.stringify(SIM)); else localStorage.removeItem(k); }catch(e){} };
const simApagarLocal = (tid) => { try{ localStorage.removeItem(SIM_LOCAL(tid || (SIM && SIM.trilha) || trilhaDoSim())); }catch(e){} };
function simRecuperar(){
  simDaTrilha();
  if(SIM) return;
  try{ const s = JSON.parse(localStorage.getItem(SIM_LOCAL())); if(s && (s.status === 'fazendo' || s.status === 'pausado')){
    SIM = { ...s, trilha: trilhaDoSim() };
    if(SIM.parado){ SIM.parado = false; SIM.desde = Date.now(); } // o relógio não correu enquanto estava em outra trilha
    if(SIM.status === 'fazendo') iniciarRelogioSimulado();
  } }catch(e){}
}
// Se o simulado na memória é de outra trilha, guarda o tempo dele e sai da tela.
function simDaTrilha(){
  if(!SIM || SIM.trilha === trilhaDoSim()) return;
  if(SIM.status === 'fazendo'){ SIM.gasto = simGasto(); SIM.desde = Date.now(); SIM.parado = true; }
  simGuardar(); clearInterval(SIM_RELOGIO);
  SIM = null; S.simCorteEd = false; S.simCorteErro = null; S.simOutro = false; S.simProvaEd = false; S.simErro = null;
  if(S.vista === 'simulado') S.vista = null;
}

// Questões e tempo da prova real, do panorama (lido do edital).
function provaDoPanorama(){
  const P = S.panorama && S.panorama.edital;
  const it = P && (P.itens || []).find(i => i.campo === 'prova');
  return SIPC.simulado.provaDoEdital(it ? (it.valor + ' ' + (it.detalhe || '') + ' ' + (it.trecho || '')) : '');
}
// v1.18.2: a prova que vale é a informada pelo aluno (ele pode corrigir) ou a do edital.
const provaReal = () => SIPC.simulado.provaQueVale(provaDoPanorama(), S.E.provaSim);
// Tamanho escolhido, guardado na trilha (cada trilha com a sua configuração).
const tamanhoSim = () => (S.E.simConfig && SIPC.simulado.tamanhoValido(S.E.simConfig.tam)) || 20;
function escolherTamanho(n){
  const t = SIPC.simulado.tamanhoValido(n);
  if(!t){ S.simErro = 'Escolha de ' + SIPC.simulado.TAMANHO_MIN + ' a ' + SIPC.simulado.TAMANHO_MAX + ' questões.'; render(true); return; }
  S.E.simConfig = { ...(S.E.simConfig || {}), tam: t }; S.simErro = null; S.simOutro = false; salvarE(); render(true);
}
function guardarProvaSim(){
  const v = id => (document.getElementById(id) || {}).value || '';
  const p = SIPC.simulado.validarProva({ questoes: v('spQ'), horas: v('spH'), minutos: v('spM') });
  if(!p){ S.simErro = 'Informe de 5 a 200 questões e a duração da prova (de 10 minutos a 10 horas).'; render(true); return; }
  S.E.provaSim = p; S.simProvaEd = false; S.simErro = null;
  S.E.simConfig = { ...(S.E.simConfig || {}), tam: Math.min(p.questoes, SIPC.simulado.TAMANHO_MAX) };
  salvarE(); ev('simulado-prova', p.questoes + ' questões · ' + p.minutos + ' min'); render(true);
}
function blocoSuaProva(pr){
  const ed = S.simProvaEd || !pr.questoes || !pr.minutos;
  const atual = pr.questoes ? `<p style="margin:0"><b class="num">${pr.questoes}</b> questões${pr.minutos ? ` em <b class="num">${minTxt(pr.minutos)}</b>` : ''} ·
      ${pr.origem === 'edital' ? '<span class="selo selo-edital">Do edital</span>' : '<span class="selo selo-aluno">Informado por você</span>'}
      ${!ed ? ` <button class="btn link" onclick="S.simProvaEd=true;render(true)">Corrigir</button>` : ''}</p>` : '';
  const form = ed ? `<p class="dim" style="font-size:13px;margin:6px 0 8px">${pr.questoes && !pr.minutos ? 'O edital não diz a duração. ' : !pr.questoes ? 'O edital desta trilha não diz quantas questões tem a prova. ' : ''}Informe como é a prova (está no edital, na parte da prova objetiva):</p>
      <div class="sim-prova-f">
        <div class="campo-f"><label class="f" for="spQ">Questões</label><input type="text" id="spQ" inputmode="numeric" value="${pr.questoes || ''}" placeholder="ex.: 60"></div>
        <div class="campo-f"><label class="f" for="spH">Horas</label><input type="text" id="spH" inputmode="numeric" value="${pr.minutos ? Math.floor(pr.minutos/60) : ''}" placeholder="ex.: 4"></div>
        <div class="campo-f"><label class="f" for="spM">Minutos</label><input type="text" id="spM" inputmode="numeric" value="${pr.minutos ? pr.minutos % 60 : ''}" placeholder="ex.: 30"></div>
        <button class="btn sec" onclick="guardarProvaSim()">Guardar</button>${S.simProvaEd ? `<button class="btn link" onclick="S.simProvaEd=false;S.simErro=null;render(true)">Cancelar</button>` : ''}
      </div>` : '';
  return `<div class="sim-passo"><h3>1. Sua prova</h3>${atual}${form}${S.E.provaSim && !ed ? '' : ''}</div>`;
}
const minTxt = m => m >= 60 ? Math.floor(m/60) + 'h' + (m%60 ? String(m%60).padStart(2,'0') : '') : m + ' min';
const relogioTxt = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60; return (h ? h + ':' + String(m).padStart(2,'0') : m) + ':' + String(x).padStart(2,'0'); };

/* ---------- aba Simulado ---------- */
function abaSimulado(){
  simRecuperar();
  const pr = provaReal(), hist = S.E.simulados || [], evo = SIPC.simulado.evolucao(hist);
  const tam = tamanhoSim();
  const completa = pr.questoes ? Math.min(pr.questoes, SIPC.simulado.TAMANHO_MAX) : null;
  const fixos = SIPC.simulado.TAMANHOS.filter(n => n !== completa);
  const outro = S.simOutro || (![...fixos, completa].includes(tam));
  const chip = (n, rot, marcado) => `<label><input type="radio" name="simTam" ${marcado?'checked':''} onchange="escolherTamanho(${n})"><span>${rot}</span></label>`;
  const emAndamento = SIM && (SIM.status === 'fazendo' || SIM.status === 'pausado');
  const semTopicos = !(S.materias || []).some(m => (m.topicos || []).length);
  const porQ = pr.questoes && pr.minutos ? pr.minutos / pr.questoes : SIPC.simulado.MIN_POR_QUESTAO;
  return `<div class="simulado">
    ${emAndamento ? `<div class="nota" role="status">${ico('info')}<div><b>Você tem um simulado em andamento</b> (${SIM.questoes.length} questões, ${SIM.resp.filter(r => r !== null).length} respondidas). <button class="btn" onclick="S.vista='simulado';render()">Voltar ao simulado</button> <button class="btn link" onclick="descartarSimulado()">Descartar</button></div></div>` : ''}
    <section class="bloco"><h2>Configurar o simulado</h2>
      <p class="dim" style="font-size:14px;margin:0 0 14px">Questões inéditas do edital todo, com cada matéria na proporção do peso. No fim, o SIPC corrige e mostra onde você errou. A configuração fica guardada nesta trilha.</p>
      ${blocoSuaProva(pr)}
      <div class="sim-passo"><h3>2. Quantas questões</h3>
        <div class="sim-chips" role="radiogroup" aria-label="Quantas questões">
          ${fixos.map(n => chip(n, n + ' questões', !outro && n === tam)).join('')}
          ${completa ? chip(completa, 'Prova completa (' + completa + ')', !outro && tam === completa) : ''}
          <label><input type="radio" name="simTam" ${outro?'checked':''} onchange="S.simOutro=true;render(true)"><span>Outro número</span></label>
        </div>
        ${outro ? `<div class="sim-outro"><label class="f" for="simN">Quantas questões (${SIPC.simulado.TAMANHO_MIN} a ${SIPC.simulado.TAMANHO_MAX})</label><input type="text" id="simN" inputmode="numeric" value="${tam}" onkeydown="if(event.key==='Enter')escolherTamanho(this.value)"><button class="btn sec" onclick="escolherTamanho(document.getElementById('simN').value)">Usar</button></div>` : ''}
        ${pr.questoes > SIPC.simulado.TAMANHO_MAX ? `<p class="dim" style="font-size:13px">A sua prova tem ${pr.questoes} questões; o simulado vai até ${SIPC.simulado.TAMANHO_MAX}.</p>` : ''}
      </div>
      <div class="sim-passo"><h3>3. Tempo</h3>
        <p style="margin:0"><b class="num">${minTxt(SIPC.simulado.tempoDoSimulado(tam, pr))}</b> para <b class="num">${tam}</b> questões, no ritmo da ${pr.minutos ? 'sua prova' : 'maioria das provas'} (${String(Math.round(porQ*10)/10).replace('.',',')} min por questão).</p>
        ${S.simErro ? `<p class="erro-f" role="alert">${escHtml(S.simErro)}</p>` : ''}
      </div>
      <ul class="sim-regras dim"><li>O tempo para quando você pausar, e dá para pausar uma vez.</li><li>Quando o tempo acaba, o simulado é entregue sozinho.</li><li>Tópico que você ainda não estudou também cai, como na prova.</li><li>Preparar as questões leva de ${Math.max(1, Math.round(tam/10))} a ${Math.max(2, Math.round(tam/5))} minutos${tam >= 40 ? '. Deixe a página aberta enquanto prepara' : ''}.</li></ul>
      <p class="sim-resumo"><b class="num">${tam}</b> questões · <b class="num">${minTxt(SIPC.simulado.tempoDoSimulado(tam, pr))}</b> · ${escHtml(bancasTxt())}${S.perfilBanca ? ' · no estilo do seu material de apoio' : ''}</p>
      ${semTopicos ? '<p class="erro-f">Esta trilha ainda não tem matérias e tópicos.</p>' : `<button class="btn" onclick="comecarSimulado(${tam})" ${emAndamento?'disabled':''}>${ico('simulado')} Começar o simulado</button>`}
    </section>
    ${evo ? blocoEvolucaoSimulado(hist, evo) : ''}
    ${blocoNotaCorte(hist)}
  </div>`;
}

function blocoEvolucaoSimulado(hist, evo){
  const ult = hist.slice(-10), max = 100;
  const barras = ult.map(s => `<div class="sim-barra" title="${dataBR(s.data)}: ${String(s.nota).replace('.',',')}%"><i style="height:${Math.max(4, s.nota/max*100)}%"></i><span class="num">${Math.round(s.nota)}</span></div>`).join('');
  return `<section class="bloco"><h2>Sua evolução nos simulados</h2>
    <div class="sim-evo"><div class="sim-barras" role="img" aria-label="Notas dos últimos ${ult.length} simulados: ${ult.map(s => Math.round(s.nota) + '%').join(', ')}">${barras}</div>
      <dl class="sim-evo-num"><div><dt>Média dos últimos 5</dt><dd class="num">${String(evo.media).replace('.',',')}%</dd></div>
        ${evo.diferenca !== null ? `<div><dt>Em relação ao anterior</dt><dd class="num ${evo.diferenca >= 0 ? 'ok-txt' : 'ruim-txt'}">${evo.diferenca > 0 ? '+' : ''}${String(evo.diferenca).replace('.',',')} pontos</dd></div>` : ''}
        <div><dt>Simulados feitos</dt><dd class="num">${evo.quantos}</dd></div></dl></div></section>`;
}

// Nota de corte: só com fonte (decisão do Victor, 30/11). Nada de "chance de aprovação" inventada.
function blocoNotaCorte(){
  const c = SIPC.simulado.validarCorte(S.E.notaCorte), ed = S.simCorteEd;
  if(c && !ed) return `<section class="bloco"><h2>Nota de corte de referência</h2>
    <p><b class="num">${String(c.nota).replace('.',',')}</b> de ${String(c.maximo).replace('.',',')} (${String(c.pct).replace('.',',')}% de acerto)${c.ano ? ' · concurso de ' + c.ano : ''}</p>
    <p class="dim" style="font-size:13px;margin:0 0 10px"><span class="selo selo-aluno">Informado por você</span> Fonte: ${escHtml(c.fonte)}. O resultado de cada simulado compara a sua nota com esta.</p>
    <button class="btn link" onclick="S.simCorteEd=true;render(true)">Mudar</button> <button class="btn link ruim-txt" onclick="S.E.notaCorte=null;salvarE();render(true)">Tirar</button></section>`;
  return `<section class="bloco"><h2>Nota de corte de referência <span class="dim">(opcional)</span></h2>
    <p class="dim" style="font-size:14px;margin:0 0 12px">O SIPC não calcula "chance de aprovação": sem as notas reais dos candidatos, seria um número inventado. Se você souber a nota de corte de um concurso anterior deste cargo, informe com a fonte, e cada resultado mostra a distância até ela.</p>
    <div class="sim-corte">
      <div class="campo-f"><label class="f" for="scNota">Nota de corte</label><input type="text" id="scNota" inputmode="decimal" value="${c ? c.nota : ''}" placeholder="ex.: 42,5"></div>
      <div class="campo-f"><label class="f" for="scMax">De quantos pontos</label><input type="text" id="scMax" inputmode="decimal" value="${c ? c.maximo : '100'}"></div>
      <div class="campo-f"><label class="f" for="scAno">Ano do concurso</label><input type="text" id="scAno" inputmode="numeric" maxlength="4" value="${c ? c.ano : ''}" placeholder="ex.: 2019"></div>
      <div class="campo-f sim-corte-fonte"><label class="f" for="scFonte">De onde veio (obrigatório)</label><input type="text" id="scFonte" maxlength="140" value="${c ? escHtml(c.fonte) : ''}" placeholder="ex.: Resultado final publicado no site da banca"></div>
    </div>
    ${S.simCorteErro ? `<p class="erro-f" role="alert">${escHtml(S.simCorteErro)}</p>` : ''}
    <button class="btn sec" onclick="salvarNotaCorte()">Guardar a nota de corte</button>${ed ? ' <button class="btn link" onclick="S.simCorteEd=false;render(true)">Cancelar</button>' : ''}</section>`;
}
function salvarNotaCorte(){
  const v = id => (document.getElementById(id) || {}).value || '';
  const c = SIPC.simulado.validarCorte({ nota: v('scNota'), maximo: v('scMax'), ano: v('scAno'), fonte: v('scFonte') });
  if(!c){ S.simCorteErro = 'Informe a nota (até o total de pontos) e de onde ela veio.'; render(true); return; }
  S.E.notaCorte = { nota: c.nota, maximo: c.maximo, ano: c.ano, fonte: c.fonte }; S.simCorteErro = null; S.simCorteEd = false;
  salvarE(); ev('simulado-corte', c.ano || 'sem ano'); render(true);
}

/* ---------- preparar as questões ---------- */
async function comecarSimulado(total){
  if(carregando()) return;
  try{ limiteVisitante(); }catch(e){ avisar(mensagemIA(e)); return; }
  const acerto = {};
  (S.E.questoes || []).forEach(q => { const a = acerto[q.chave] = acerto[q.chave] || [0,0]; a[0] += q.acertos; a[1] += q.total; });
  const pct = {}; Object.entries(acerto).forEach(([c, [a, t]]) => { pct[c] = t ? Math.round(a/t*100) : 100; });
  const plano = SIPC.simulado.distribuir(S.materias, total, { feito: S.E.feito, acerto: pct, chave });
  const pr = provaReal();
  const tid = trilhaDoSim();
  SIM = { trilha: tid, status: 'gerando', total, plano, prontas: 0, partes: {}, falhas: 0, desde: Date.now(), minutos: SIPC.simulado.tempoDoSimulado(total, pr) };
  S.vista = 'simulado'; window.scrollTo(0,0); render();
  ev('simulado-inicio', total + ' questões');
  const id = SIM.desde;
  let prox = 0;
  const trabalhar = async () => {
    while(SIM && SIM.desde === id && prox < plano.length){
      const k = prox++, p = plano[k];
      const C = (CONTEUDO[(S.bancas[0] || '') + '|' + chave(p.materia, p.topico)] || {}).C || null;
      try{
        const L = await SIPC.ia.gerarQuestoes({ banca: S.bancas[0] || '', formato: S.formatoQuestoes, materia: p.materia, topico: p.topico, conteudo: C, qtd: p.qtd, perfil: S.perfilBanca || null });
        if(!SIM || SIM.desde !== id) return;
        SIM.partes[k] = L.slice(0, p.qtd).map(q => ({ ...q, materia: p.materia, topico: p.topico, chave: chave(p.materia, p.topico) }));
        SIM.prontas += SIM.partes[k].length;
      }catch(e){ if(SIM && SIM.desde === id){ SIM.falhas++; SIM.ultimoErro = mensagemIA(e); } }
      if(SIM && SIM.desde === id) atualizarPreparo();
    }
  };
  await Promise.all([trabalhar(), trabalhar(), trabalhar()]);
  if(!SIM || SIM.desde !== id) return;
  const questoes = plano.flatMap((_, k) => SIM.partes[k] || []);
  if(questoes.length < Math.ceil(total / 2)){
    SIM = { trilha: tid, status: 'erro', total, erro: SIM.ultimoErro || 'A IA não respondeu agora.', vieram: questoes.length };
    render(); return;
  }
  SIM = { trilha: tid, status: 'fazendo', total, questoes, resp: questoes.map(() => null), i: 0, minutos: Math.max(5, Math.round(SIM.minutos * questoes.length / total)),
          gasto: 0, desde: Date.now(), pausaUsada: false, faltaram: total - questoes.length };
  simGuardar();
  // Trocou de trilha enquanto preparava: o simulado fica guardado para a trilha dele, parado.
  if(tid !== trilhaDoSim()){ SIM.parado = true; simGuardar(); SIM = null; avisar('O simulado da outra trilha ficou pronto. Ele espera por você lá, na aba Simulado.'); return; }
  render(); iniciarRelogioSimulado();
}
function atualizarPreparo(){
  const el = document.querySelector('.sim-preparo'); if(!el){ render(true); return; }
  const b = el.querySelector('.c-barra i'); if(b) b.style.width = Math.round(SIM.prontas / SIM.total * 100) + '%';
  const t = el.querySelector('.sim-prontas'); if(t) t.textContent = SIM.prontas + ' de ' + SIM.total + ' questões prontas';
}

/* ---------- cronômetro ---------- */
// Segundos já gastos: o que estava guardado mais o trecho atual (se não está pausado).
const simGasto = () => SIM ? SIM.gasto + (SIM.status === 'fazendo' ? (Date.now() - SIM.desde) / 1000 : 0) : 0;
function iniciarRelogioSimulado(){
  clearInterval(SIM_RELOGIO);
  SIM_RELOGIO = setInterval(() => {
    if(!SIM || SIM.status !== 'fazendo'){ clearInterval(SIM_RELOGIO); return; }
    if(SIM.trilha !== trilhaDoSim()){ simDaTrilha(); return; }
    const resta = SIM.minutos * 60 - simGasto();
    const el = document.querySelector('.sim-relogio b'); if(el) el.textContent = relogioTxt(resta);
    const box = document.querySelector('.sim-relogio'); if(box) box.classList.toggle('pouco', resta < 300);
    if(resta <= 0){ avisar('O tempo acabou. O simulado foi entregue.'); entregarSimulado(true); }
  }, 1000);
}
function pausarSimulado(){
  if(!SIM || SIM.status !== 'fazendo' || SIM.pausaUsada) return;
  SIM.gasto = simGasto(); SIM.status = 'pausado'; SIM.pausaUsada = true; simGuardar(); ev('simulado-pausa', ''); render();
}
function continuarSimulado(){
  if(!SIM || SIM.status !== 'pausado') return;
  SIM.status = 'fazendo'; SIM.desde = Date.now(); simGuardar(); render(); iniciarRelogioSimulado();
}

/* ---------- prova ---------- */
function marcarSim(k){ SIM.resp[SIM.i] = SIM.resp[SIM.i] === k ? null : k; SIM.confirmar = false; simGuardar(); render(true); }
function irQuestaoSim(i){ SIM.i = Math.max(0, Math.min(SIM.questoes.length - 1, i)); SIM.confirmar = false; simGuardar(); render(true); window.scrollTo(0,0); }
function descartarSimulado(){ SIM = null; simApagarLocal(); clearInterval(SIM_RELOGIO); ev('simulado-descartado', ''); S.vista = null; render(); }
function sairSimulado(){
  if(SIM && SIM.status === 'fazendo'){ SIM.gasto = simGasto(); SIM.desde = Date.now(); simGuardar(); }
  S.vista = null; S.aba = 'simulado'; render();
}

function vistaSimulado(){
  simRecuperar();
  const voltar = `<button class="voltar" onclick="sairSimulado()">${ico('back')} Simulado</button>`;
  if(!SIM) { S.vista = null; return abaSimulado(); }
  if(SIM.status === 'gerando') return `<div class="quiz">${voltar}<div class="carregando sim-preparo" role="status" aria-live="polite">${ico('spark')}<div><b>Preparando o seu simulado…</b>
      <span class="sim-prontas">${SIM.prontas} de ${SIM.total} questões prontas</span><span class="c-barra"><i style="width:${Math.round(SIM.prontas/SIM.total*100)}%"></i></span>
      <span class="dim c-tempo">A IA escreve as questões inéditas de cada matéria. Pode levar alguns minutos; não feche a página.</span></div></div>
      <div class="fim-estudo"><button class="btn link" onclick="descartarSimulado()">Cancelar</button></div></div>`;
  if(SIM.status === 'erro') return `<div class="quiz">${voltar}<div class="erro"><b>Não consegui montar o simulado agora.</b><br>${escHtml(SIM.erro)}${SIM.vieram ? ` Vieram só ${SIM.vieram} de ${SIM.total} questões.` : ''}</div>
      <div class="fim-estudo"><button class="btn" onclick="comecarSimulado(${SIM.total})">Tentar de novo</button><button class="btn sec" onclick="descartarSimulado()">Voltar</button></div></div>`;
  if(SIM.status === 'resultado') return resultadoSimulado();
  const L = SIM.questoes, q = L[SIM.i], letras = q.ce ? 'CE' : 'ABCDE', resta = SIM.minutos * 60 - simGasto();
  const nResp = SIM.resp.filter(r => r !== null).length, faltam = L.length - nResp;
  const relogio = `<div class="sim-relogio ${resta < 300 ? 'pouco' : ''}" role="timer" aria-label="Tempo restante"><span class="dim">Tempo</span> <b class="num">${relogioTxt(resta)}</b></div>`;
  if(SIM.status === 'pausado') return `<div class="quiz">${voltar}<div class="sim-topo">${relogio}</div>
    <div class="questao sim-pausa"><h2>Simulado pausado</h2><p class="dim">O tempo parou. Esta era a sua única pausa: ao continuar, o relógio volta a correr até o fim.</p>
    <button class="btn" onclick="continuarSimulado()">Continuar o simulado</button></div></div>`;
  const alts = q.alts.map((a, k) => `<button class="alt ${SIM.resp[SIM.i]===k?'sel':''}" onclick="marcarSim(${k})" aria-pressed="${SIM.resp[SIM.i]===k}"><span class="letra">${letras[k]}</span><span>${escHtml(a)}</span></button>`).join('');
  const grade = L.map((x, k) => `<button class="${SIM.resp[k]!==null?'resp':''} ${k===SIM.i?'atual':''}" onclick="irQuestaoSim(${k})" aria-label="Questão ${k+1}${SIM.resp[k]!==null?', respondida':''}">${k+1}</button>`).join('');
  return `<div class="quiz sim-prova">
    ${voltar}
    <div class="sim-topo">${relogio}<span class="dim num">${nResp} de ${L.length} respondidas</span>
      ${SIM.pausaUsada ? '<span class="dim">pausa já usada</span>' : `<button class="btn link" onclick="pausarSimulado()">Pausar (1 vez)</button>`}</div>
    ${SIM.faltaram > 0 && SIM.i === 0 ? `<div class="nota">${ico('info')}<div>Vieram ${L.length} de ${SIM.total} questões: a IA não respondeu para algumas matérias. O tempo foi ajustado.</div></div>` : ''}
    <article class="questao">
      <span class="dim" style="font-size:13px">Questão <b class="num">${SIM.i+1}</b> de ${L.length} · ${escHtml(q.materia)}</span>
      ${q.ce && q.base ? `<blockquote class="texto-base">${escHtml(q.base).replace(/\n/g,'<br>')}</blockquote><p class="enunciado"><b>${escHtml(q.comando||'')}</b></p>` : ''}
      ${enunciado(q.enun)}
      <div class="alts" role="radiogroup">${alts}</div>
      ${rascunhoHTML('sim#' + SIM.desde + '#' + SIM.i)}
      <div class="quiz-acoes"><button class="btn sec" onclick="irQuestaoSim(${SIM.i-1})" ${SIM.i===0?'disabled':''}>Anterior</button>
        ${SIM.i+1 < L.length ? `<button class="btn" onclick="irQuestaoSim(${SIM.i+1})">Próxima</button>` : ''}</div>
    </article>
    <nav class="sim-grade" aria-label="Ir para a questão">${grade}</nav>
    <div class="fim-estudo">${SIM.confirmar
      ? `<div class="nota" role="alert">${ico('alert')}<div><b>Entregar com ${faltam} ${faltam===1?'questão':'questões'} em branco?</b> Em branco conta como erro.</div></div><button class="btn" onclick="entregarSimulado()">Entregar assim</button><button class="btn sec" onclick="SIM.confirmar=false;render(true)">Voltar às questões</button>`
      : `<button class="btn" onclick="${faltam ? 'SIM.confirmar=true;render(true)' : 'entregarSimulado()'}">Entregar o simulado</button>`}</div>
  </div>`;
}

/* ---------- correção ---------- */
function entregarSimulado(acabouTempo){
  if(!SIM || (SIM.status !== 'fazendo' && SIM.status !== 'pausado')) return;
  if(SIM.trilha !== trilhaDoSim()){ simDaTrilha(); return; } // nunca grava o resultado na trilha errada
  clearInterval(SIM_RELOGIO);
  const seg = Math.min(SIM.minutos * 60, simGasto());
  const res = SIPC.simulado.corrigir(SIM.questoes, SIM.resp, seg), hoje = hojeISO();
  // Erros viram revisão: o mesmo registro das questões do dia (Precisa de atenção) e a revisão do tópico amanhã.
  Object.entries(res.porTopico).forEach(([c, p]) => {
    S.E.questoes.push({ data: hoje, chave: c, ...p });
    if(p.acertos < p.total){
      const i = S.E.revisoes.findIndex(x => x.chave === c), r = S.E.revisoes[i];
      if(r && r.consolidado) S.E.revisoes[i] = SIPC.revisao.reabrir(r, hoje);
      else if(r && (!r.proxima || r.proxima > somar(hoje, 1))) r.proxima = somar(hoje, 1);
    }
  });
  S.E.simulados = SIPC.simulado.guardarNoHistorico(S.E.simulados, SIPC.simulado.paraHistorico(res, hoje));
  S.E.minutos[hoje] = (S.E.minutos[hoje] || 0) + Math.round(seg / 60);
  salvarE();
  ev('simulado-fim', res.acertos + '/' + res.total + (acabouTempo ? ' · tempo esgotado' : ''));
  SIM = { ...SIM, status: 'resultado', res, acabouTempo: !!acabouTempo, aberta: null };
  simApagarLocal(); S.vista = 'simulado'; window.scrollTo(0,0); render();
}

function resultadoSimulado(){
  const R = SIM.res, L = SIM.questoes, corte = SIPC.simulado.comparaCorte(R.nota, S.E.notaCorte);
  const evo = SIPC.simulado.evolucao(S.E.simulados);
  const mats = Object.entries(R.porMateria).sort((a, b) => a[1][0]/a[1][1] - b[1][0]/b[1][1]);
  const erradas = L.map((q, k) => ({ q, k })).filter(({ q, k }) => SIM.resp[k] !== q.c);
  const letras = q => q.ce ? 'CE' : 'ABCDE';
  const nota = v => String(v).replace('.', ',');
  const topicosErrados = [...new Set(erradas.map(x => x.q.topico))];
  return `<div class="quiz sim-res">
    <button class="voltar" onclick="SIM=null;S.vista=null;S.aba='simulado';render()">${ico('back')} Simulado</button>
    <div class="questao placar"><h2>Resultado do simulado</h2>
      ${SIM.acabouTempo ? '<p class="dim">O tempo acabou e o simulado foi entregue sozinho.</p>' : ''}
      <p class="sim-nota"><b class="num">${nota(R.nota)}%</b><span class="dim">${R.acertos} de ${R.total} certas · ${relogioTxt(R.segundos)} · ${relogioTxt(R.segPorQuestao)} por questão</span></p>
      ${evo && evo.diferenca !== null ? `<p class="${evo.diferenca >= 0 ? 'ok-txt' : 'ruim-txt'}">${evo.diferenca >= 0 ? '+' : ''}${nota(evo.diferenca)} pontos em relação ao simulado anterior.</p>` : ''}
      ${corte ? `<div class="sim-corte-res ${corte.acima ? 'acima' : 'abaixo'}"><b>${corte.acima ? 'Acima' : 'Abaixo'} da nota de corte de referência</b> por ${nota(Math.abs(corte.dif))} pontos percentuais.
        <span class="dim">Nota de corte${corte.ano ? ' de ' + corte.ano : ''}: ${nota(corte.pct)}% · <span class="selo selo-aluno">Informado por você</span> ${escHtml(corte.fonte)}. É uma referência, não uma previsão: a nota de corte muda a cada concurso.</span></div>`
        : `<p class="dim" style="font-size:13px">Sabe a nota de corte de um concurso anterior? Informe com a fonte na aba Simulado para comparar.</p>`}
    </div>
    <section class="bloco"><h2>Acerto por matéria</h2>
      <ul class="sim-mats">${mats.map(([m, [a, t]]) => { const p = Math.round(a/t*100); return `<li><span>${escHtml(m)}</span><span class="sim-mbar"><i class="${p<70?'fraco':''}" style="width:${p}%"></i></span><b class="num">${a}/${t}</b></li>`; }).join('')}</ul>
      ${topicosErrados.length ? `<p class="dim" style="font-size:14px;margin:12px 0 0">Os tópicos que você errou entram em "Precisa de atenção" no Hoje, e os já estudados voltam para revisão amanhã: ${topicosErrados.slice(0, 8).map(escHtml).join(', ')}${topicosErrados.length > 8 ? ' e outros' : ''}.</p>` : '<p class="ok-txt">Você acertou todas. Excelente.</p>'}
    </section>
    ${erradas.length ? `<section class="bloco"><h2>Gabarito comentado dos erros <span class="dim num">· ${erradas.length}</span></h2>
      ${erradas.map(({ q, k }) => `<details class="aj sim-erro"><summary>Questão ${k+1} · ${escHtml(q.topico)} <span class="dim">(${escHtml(q.materia)})</span></summary>
        ${q.ce && q.base ? `<blockquote class="texto-base">${escHtml(q.base).replace(/\n/g,'<br>')}</blockquote>` : ''}
        ${enunciado(q.enun)}
        <ul class="sim-alts">${q.alts.map((a, j) => `<li class="${j===q.c?'certa':j===SIM.resp[k]?'errada':''}"><b>${letras(q)[j]}</b> ${escHtml(a)}${j===q.c?' <span class="ok-txt">(gabarito)</span>':j===SIM.resp[k]?' <span class="ruim-txt">(sua resposta)</span>':''}</li>`).join('')}</ul>
        ${SIM.resp[k] === null ? '<p class="ruim-txt" style="font-size:14px">Ficou em branco.</p>' : ''}
        <p style="font-size:14px">${escHtml(q.just)}</p></details>`).join('')}</section>` : ''}
    <div class="fim-estudo"><button class="btn" onclick="SIM=null;S.vista=null;S.aba='hoje';render()">Ir para o plano de hoje</button><button class="btn sec" onclick="SIM=null;S.vista=null;S.aba='simulado';render()">Ver a evolução</button></div>
  </div>`;
}
