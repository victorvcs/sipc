/* ------------------------- panorama do concurso (v1.13) -------------------------
   Mostra o que o edital e o site oficial do órgão dizem do cargo: salário,
   vagas, carga horária, requisito, benefícios, regime, carreira. Cada dado
   tem o selo de origem e o botão para conferir na fonte; "Conferir no
   edital" abre o PDF que o aluno anexou, em tela cheia, na página do trecho.

   O PDF fica só neste aparelho (IndexedDB "sipc-editais"): guardar arquivo no
   Firebase exige o plano pago. Leitura e varredura: js/panorama.js.
   Script comum, carregado depois do app.js. */

/* ---------- PDF do edital no aparelho ---------- */
const PAN_DB = 'sipc-editais';
function panBanco(){
  return new Promise((ok, falha) => {
    try{
      const r = indexedDB.open(PAN_DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('pdfs');
      r.onsuccess = () => ok(r.result); r.onerror = () => falha(r.error);
    }catch(e){ falha(e); }
  });
}
async function panGuardarPdf(chave, arquivo){
  try{
    const db = await panBanco();
    await new Promise((ok, falha) => { const t = db.transaction('pdfs', 'readwrite'); t.objectStore('pdfs').put({ blob: arquivo, nome: arquivo.name || 'edital.pdf', em: Date.now() }, chave); t.oncomplete = ok; t.onerror = () => falha(t.error); });
  }catch(e){ /* sem IndexedDB (aba anônima): o modal mostra o trecho em texto */ }
}
async function panLerPdf(chave){
  try{
    const db = await panBanco();
    return await new Promise(ok => { const r = db.transaction('pdfs').objectStore('pdfs').get(chave); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); });
  }catch(e){ return null; }
}
async function panMoverPdf(de, para){ const x = await panLerPdf(de); if(x) await panGuardarPdf(para, Object.assign(x.blob, { name: x.nome })); }
const panChave = () => S.trilhaAtual || 'rascunho';

/* ---------- geração ---------- */
let panGen = 0;
// Chamado pelo lerEdital, em segundo plano: primeiro o edital, depois o site do órgão.
async function iniciarPanorama({ texto, paginas, cargo, pdf }){
  const gen = ++panGen;
  S.panorama = { status: 'lendo', paginas: paginas || null };
  if(pdf) panGuardarPdf(S.trilhaAtual || 'rascunho', pdf); // troca de edital (v1.14): já vai para a trilha
  const vale = () => gen === panGen && S.panorama;
  try{
    const ed = await SIPC.panorama.doEdital({ texto, paginas, cargo });
    if(!vale()) return;
    S.panorama = { status: 'pronto', edital: ed, orgao: ed.site ? { status: 'lendo', passo: 'Abrindo o site do órgão' } : { status: 'sem-site' }, temPdf: !!pdf };
    ev('panorama', (ed.itens.length) + ' dados do edital' + (ed.site ? ' · site ' + ed.site : ' · sem site'));
    panRedesenhar();
    if(!ed.site) return;
    const og = await SIPC.panorama.doOrgao({ orgao: ed.orgao, cargo, site: ed.site, itensDoEdital: ed.itens, uid: S.visitante ? null : uid(),
      aoAvancar: passo => { if(vale() && S.panorama.orgao) { S.panorama.orgao.passo = passo; panRedesenhar(); } } });
    if(!vale()) return;
    S.panorama.orgao = og ? { status: 'pronto', ...og } : { status: 'sem-site' };
    ev('panorama-orgao', og ? (og.itens.length + ' dados e ' + og.carreira.length + ' níveis de ' + og.varridas + ' páginas') : 'sem site');
  }catch(e){
    if(!vale()) return;
    if(S.panorama.status === 'lendo') S.panorama = { status: 'erro', erro: mensagemIA(e) };
    else S.panorama.orgao = { status: 'erro', erro: String(e && e.message || e) };
  }
  panRedesenhar();
  // Já criou a trilha enquanto a varredura rodava: guarda o resultado final nela.
  if(S.trilhaAtual && S.panorama && S.panorama.status === 'pronto') guardarPanoramaNaTrilha(S.trilhaAtual, true);
}

// comecar() chama ao criar a trilha: o panorama e o PDF passam do rascunho para ela.
function guardarPanoramaNaTrilha(tid, soDados){
  const P = S.panorama;
  if(!soDados) panMoverPdf('rascunho', tid);
  if(!P || P.status !== 'pronto' || S.visitante) return;
  // A página de cada dado já vai no item (it.pagina): o texto das páginas não
  // é guardado (passaria do limite de 1 MB do documento).
  const dados = { edital: P.edital, orgao: P.orgao && P.orgao.status === 'pronto' ? P.orgao : null, temPdf: !!P.temPdf };
  SIPC.store.salvarPanoramaTrilha(uid(), tid, JSON.parse(JSON.stringify(dados))).catch(e => console.error(e));
}

async function carregarPanoramaDaTrilha(){
  if(S.panorama || !S.trilhaAtual) return;
  S.panorama = { status: 'carregando' };
  try{
    const d = S.visitante ? null : await SIPC.store.lerPanoramaTrilha(uid(), S.trilhaAtual);
    S.panorama = d && d.edital ? { status: 'pronto', edital: d.edital, orgao: d.orgao || { status: 'sem-site' }, temPdf: !!d.temPdf } : { status: 'vazio' };
  }catch(e){ S.panorama = { status: 'vazio' }; }
  if(S.aba === 'concurso') render(true);
}

function panRedesenhar(){
  const dlg = document.getElementById('panDlg');
  if(dlg && dlg.open) dlg.querySelector('.pan-corpo').innerHTML = htmlPanorama('assist');
  if((S.tela === 'assist' && S.passo === 1) || (S.tela === 'app' && S.aba === 'concurso' && !S.vista)) render(true);
}

/* ---------- tela ---------- */
const PAN_KPIS = ['salario', 'vagas', 'carga', 'taxa'];
const PAN_ICO_DOC = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';
const PAN_ICO_LINK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';

function panTodos(P){
  const ed = (P.edital && P.edital.itens) || [], og = (P.orgao && P.orgao.status === 'pronto' && P.orgao.itens) || [];
  return [...ed.map(i => ({ ...i, origem: 'edital' })), ...og.map(i => ({ ...i, origem: 'orgao' }))];
}
const panFonte = (P, id) => ((P.orgao && P.orgao.fontes) || []).find(f => f.id === id);
let PAN_ITENS = []; // índice → item, para os botões de conferir

function panSelo(P, it){
  if(it.origem === 'edital') return `<span class="pselo edital">Edital</span>${it.ref ? ` <span class="pref">${escHtml(it.ref)}</span>` : ''}`;
  const f = panFonte(P, it.fonte) || {};
  // Fato histórico (nomeações de 2019) é antigo por natureza: não é estimativa.
  if(it.campo === 'historico') { const ano = f.data ? String(f.data).slice(0, 4) : ''; return `<span class="pselo orgao">Publicação oficial do órgão${ano ? ' · ' + escHtml(ano) : ''}</span>`; }
  const s = SIPC.panorama.selo({ tipo: 'site', data: f.data });
  return `<span class="pselo ${s.tipo}">${escHtml(s.rotulo)}</span>`;
}
function panConferir(P, it){
  const k = PAN_ITENS.push(it) - 1;
  if(it.origem === 'edital') return `<button class="pconferir" onclick="conferirNoEdital(${k})">${PAN_ICO_DOC} Conferir no edital</button>`;
  const f = panFonte(P, it.fonte);
  return f ? `<a class="pconferir" href="${escHtml(f.url)}" target="_blank" rel="noopener noreferrer">${PAN_ICO_LINK} Conferir no site do órgão</a>` : '';
}
function panItem(P, it, comValor = true){
  return `<li>${comValor ? `<span class="pval">${escHtml(it.valor)}</span>` : ''}${it.detalhe ? `<span class="pdet">${escHtml(it.detalhe)}</span>` : ''}
    <span class="pref-l">${panSelo(P, it)}</span>${panConferir(P, it)}</li>`;
}

function htmlPanorama(onde){
  const P = S.panorama;
  PAN_ITENS = [];
  if(!P || P.status === 'carregando') return '<p class="dim">Carregando o panorama…</p>';
  if(P.status === 'lendo') return `<div class="pan-lendo" role="status"><span class="spin" aria-hidden="true"></span> Montando o panorama do concurso a partir do edital…</div>`;
  if(P.status === 'erro') return `<div class="erro"><b>Não consegui montar o panorama agora.</b><br>${escHtml(P.erro || '')}</div>`;
  if(P.status === 'vazio') return `<div class="secao"><p style="margin:0">Esta trilha foi criada antes do panorama do concurso. Ele aparece nas trilhas novas, logo depois da leitura do edital.</p></div>`;
  const itens = panTodos(P), por = c => itens.filter(i => i.campo === c);
  const um = c => por(c)[0];
  const ed = P.edital || {}, og = P.orgao || {};

  // Link da inscrição: o endereço do próprio edital (página do concurso na banca).
  const insc = ed.inscricao ? `<a class="btn pinscricao" href="${escHtml(ed.inscricao)}" target="_blank" rel="noopener noreferrer" onclick="ev('panorama-inscricao', this.href)">Fazer a inscrição ${PAN_ICO_LINK}</a>` : '';
  const kpis = PAN_KPIS.map(c => { const it = um(c);
    if(!it) return c === 'taxa' && insc ? `<div class="pkpi"><small>Inscrição</small><b>Pela internet</b><span class="pdet">no endereço indicado no edital</span>${insc}</div>` : '';
    return `<div class="pkpi ${c === 'salario' ? 'destaque' : ''}"><small>${escHtml(SIPC.panorama.CAMPOS[c])}</small><b>${escHtml(it.valor)}</b>${it.detalhe ? `<span class="pdet">${escHtml(it.detalhe)}</span>` : ''}
      <span class="pref-l">${panSelo(P, it)}</span>${panConferir(P, it)}${c === 'taxa' ? insc : ''}</div>`; }).join('');

  const carreira = (og.status === 'pronto' && og.carreira && og.carreira.length) ? (() => {
    const f = panFonte(P, og.carreira[0].fonte) || {}, s = SIPC.panorama.selo({ tipo: 'site', data: f.data });
    return `<section class="secao pcarreira"><h2>Sua carreira, do início ao fim</h2>
      <ol class="pniveis">${og.carreira.map((n, i) => `<li class="${i === 0 ? 'inicio' : i === og.carreira.length - 1 ? 'fim' : ''}"><i aria-hidden="true"></i><span class="pnivel">${escHtml(n.nivel)}${n.quando ? `<span class="pquando">${escHtml(n.quando)}</span>` : ''}</span><span class="pval num">${escHtml(n.valor)}</span></li>`).join('')}</ol>
      <div class="pbarra" aria-hidden="true"></div>
      <p class="pfonte ${s.tipo}"><b>${escHtml(s.rotulo)}.</b> ${s.tipo === 'orgao' ? 'Confira sempre no próprio órgão: os valores podem ter sido reajustados.' : 'Documento antigo: use como estimativa e confira no órgão.'}
        ${f.url ? `<a class="pconferir" href="${escHtml(f.url)}" target="_blank" rel="noopener noreferrer">${PAN_ICO_LINK} Abrir a fonte</a>` : ''}</p></section>`;
  })() : `<section class="secao pcarreira vazia"><h2>Sua carreira, do início ao fim</h2><p class="dim" style="margin:0">${og.status === 'lendo' ? 'Procurando a tabela de salários no site do órgão…' : 'A progressão e o salário no fim da carreira não estão no edital nem foram encontrados no site do órgão. Eles ficam na lei de cargos do órgão.'}</p></section>`;

  const grupo = (titulo, campos) => {
    const lista = campos.flatMap(por);
    const faltam = campos.filter(c => !por(c).length && ['previdencia', 'teletrabalho'].includes(c));
    if(!lista.length && !faltam.length) return '';
    return `<section class="secao"><h2>${titulo}</h2><ul class="pitens">${lista.map(it => panItem(P, it)).join('')}
      ${faltam.map(c => `<li><span class="pval">${escHtml(SIPC.panorama.CAMPOS[c])}</span><span class="pfalta">${og.status === 'lendo' ? 'procurando no site do órgão' : 'não informado no edital nem no site do órgão'}</span></li>`).join('')}</ul></section>`;
  };

  const varrendo = og.status === 'lendo' ? `<p class="pan-varrendo" role="status"><span class="spin" aria-hidden="true"></span> ${escHtml(og.passo || 'Procurando no site do órgão')}…</p>` : '';
  const avisoOrgao = og.status === 'erro' ? `<p class="dim pan-nota">Não consegui ler o site do órgão agora (${escHtml(og.erro)}). O panorama mostra só o que está no edital.</p>`
    : og.status === 'pronto' && og.semTexto ? `<p class="dim pan-nota">O site do órgão carrega o conteúdo de um jeito que o SIPC ainda não consegue ler. Carreira, histórico e gratificações: confira direto no <a href="${escHtml(og.site || ed.site || '')}" target="_blank" rel="noopener noreferrer">site do órgão</a>.</p>` : '';

  return `<header class="pan-cab">
      <p class="pan-sup">Panorama do concurso</p>
      <h1 class="pan-tit">${escHtml(ed.cargo || S.prova.cargo || S.filtroCargo || 'Seu cargo')}</h1>
      <p class="pan-sub">${escHtml([ed.orgao, S.prova.bancaEdital ? 'banca ' + S.prova.bancaEdital : ''].filter(Boolean).join(' · '))}${ed.site ? ` · <a href="${escHtml(ed.site)}" target="_blank" rel="noopener noreferrer">site do órgão</a>` : ''}${ed.inscricao ? ` · <a href="${escHtml(ed.inscricao)}" target="_blank" rel="noopener noreferrer">página do concurso</a>` : ''}</p>
    </header>
    <div class="pan-legenda"><b>De onde vem cada dado:</b> <span class="pselo edital">Edital</span> <span class="pselo orgao">Site oficial do órgão</span> <span class="pselo antigo">Publicação antiga · estimativa</span></div>
    <p class="pan-aviso">${ico('info')} <span>Cada dado saiu de uma fonte oficial, com o trecho. A leitura pode errar e as regras mudam: o que vale é o edital, as retificações e o próprio órgão. Confira antes de decidir.</span></p>
    ${varrendo}${avisoOrgao}
    ${kpis ? `<section class="pkpis" aria-label="Números principais">${kpis}</section>` : ''}
    ${(() => { const h = por('historico');
      return `<section class="secao phist"><h2>Histórico do concurso</h2>
        ${h.length ? `<ul class="pitens">${h.map(it => panItem(P, it)).join('')}</ul>`
          : `<p class="dim" style="margin:0">${og.status === 'lendo' ? 'Procurando concursos anteriores, convocações e nomeações no site do órgão…' : 'Não encontrei no site do órgão publicações de concursos anteriores para este cargo (convocações, nomeações, cadastro de reserva).'}</p>`}</section>`; })()}
    ${carreira}
    <div class="pgrade">
      ${grupo('Requisito', ['requisito'])}
      ${grupo('Gratificação por formação', ['gratificacao'])}
      ${grupo('Benefícios', ['beneficio'])}
      ${grupo('Regime de trabalho', ['regime', 'previdencia', 'teletrabalho', 'probatorio'])}
      ${grupo('Onde pode trabalhar', ['lotacao'])}
      ${grupo('O que faz no dia a dia', ['atribuicoes'])}
      ${grupo('Como é a prova', ['prova'])}
    </div>
    ${!itens.length && og.status !== 'lendo' ? '<div class="secao"><p style="margin:0">Não encontrei no edital os dados do cargo (salário, vagas, requisito). Confira o edital completo.</p></div>' : ''}
    <div class="pan-cta" role="region" aria-label="Próximo passo"><div class="pan-cta-in">
      <span class="pan-cta-txt"><b>${onde === 'assist' ? 'Gostou do concurso?' : 'Foco no que importa.'}</b> ${onde === 'assist' ? 'O SIPC monta o que estudar em cada dia até a prova.' : 'Seu plano de hoje já está pronto.'}</span>
      <button class="btn pan-cta-btn" onclick="${onde === 'assist' ? 'fecharPanorama();irPasso(2)' : "irAba('hoje')"}">${onde === 'assist' ? 'Montar meu plano de estudo' : 'Ir para o plano de hoje'} ${ico('chev')}</button>
    </div></div>`;
}

// Aba Concurso (menu).
function abaConcurso(){
  if(!S.panorama) { setTimeout(carregarPanoramaDaTrilha, 0); return '<p class="dim">Carregando o panorama…</p>'; }
  return `<div class="pan">${htmlPanorama('app')}</div>`;
}

// No passo do edital, logo abaixo de "Achei X matérias".
function resumoPanorama(){
  const P = S.panorama;
  if(!P) return '';
  if(P.status === 'lendo') return `<div class="pan-resumo"><span class="spin" aria-hidden="true"></span> Montando o panorama do concurso: salário, vagas, carreira…</div>`;
  if(P.status !== 'pronto') return '';
  const itens = panTodos(P), v = c => (itens.find(i => i.campo === c) || {}).valor;
  const partes = [v('salario') && 'salário inicial ' + v('salario'), v('carga'), v('vagas') && v('vagas') + ' vagas'].filter(Boolean);
  return `<div class="pan-resumo pronto"><div><b>Panorama do concurso pronto.</b>${partes.length ? `<br><span class="dim">${escHtml(partes.join(' · '))}</span>` : ''}</div>
    <button class="btn sec" onclick="abrirPanorama()">Ver o panorama</button></div>`;
}

function dialogo(id, rotulo){
  let d = document.getElementById(id);
  if(!d){ d = document.createElement('dialog'); d.id = id; d.className = 'pan-dlg'; d.setAttribute('aria-label', rotulo); document.body.appendChild(d); }
  return d;
}
function abrirPanorama(){
  const d = dialogo('panDlg', 'Panorama do concurso');
  d.innerHTML = `<div class="pan-dlg-topo"><button class="pan-fechar" onclick="fecharPanorama()" aria-label="Fechar o panorama">${ico('x')}</button></div><div class="pan pan-corpo">${htmlPanorama('assist')}</div>`;
  d.showModal(); ev('panorama-aberto', 'assistente');
}
function fecharPanorama(){ const d = document.getElementById('panDlg'); if(d && d.open) d.close(); }

/* ---------- conferir no edital: PDF em tela cheia ---------- */
let panPdfJs = null;
function carregarPdfJs(){
  if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return panPdfJs ??= new Promise((ok, falha) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; s.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; ok(pdfjsLib); }; s.onerror = () => { panPdfJs = null; falha(new Error('não consegui abrir o leitor de PDF')); }; document.head.appendChild(s); });
}

async function conferirNoEdital(k){
  const it = PAN_ITENS[k]; if(!it) return;
  const d = dialogo('pdfDlg', 'Conferir no edital');
  const pag = it.pagina || (S.panorama && S.panorama.paginas ? SIPC.panorama.paginaDoTrecho(it.trecho, S.panorama.paginas) : null);
  d.innerHTML = `<div class="pdf-in">
    <div class="pdf-topo"><div><b>Conferir no edital</b><span class="pdf-sub">${escHtml(SIPC.panorama.CAMPOS[it.campo] || '')}${it.ref ? ' · ' + escHtml(it.ref) : ''}${pag ? ' · página ' + pag : ''}</span></div>
      <button class="pan-fechar" onclick="this.closest('dialog').close()" aria-label="Fechar e voltar ao panorama">${ico('x')}</button></div>
    <p class="pdf-aviso">Este é o edital que você anexou. O trecho usado está destacado em amarelo. Em caso de dúvida, vale o que está escrito aqui e nas retificações oficiais.</p>
    <div class="pdf-visor" id="pdfVisor"><p class="pdf-carregando">Abrindo o edital…</p></div>
    <div class="pdf-rodape"><span>${pag ? 'Página ' + pag : 'Trecho do edital'}</span><button class="btn sec" onclick="this.closest('dialog').close()">Fechar</button></div></div>`;
  if(!d.open) d.showModal();
  ev('panorama-conferir', SIPC.panorama.CAMPOS[it.campo] || it.campo);
  const visor = d.querySelector('#pdfVisor');
  const soTrecho = msg => { visor.innerHTML = `<div class="pdf-pagina"><p class="dim" style="font:13px Inter,system-ui,sans-serif;margin:0 0 14px">${escHtml(msg)}</p><p><mark>${escHtml(it.trecho)}</mark></p></div>`; };
  const salvo = await panLerPdf(panChave());
  if(!salvo || !pag) return soTrecho(!salvo ? 'O PDF do edital não está guardado neste aparelho (foi anexado em outro, ou o edital veio colado). Este é o trecho exato usado:' : 'Não achei a página exata. Este é o trecho exato usado:');
  try{
    const lib = await carregarPdfJs();
    const pdf = await lib.getDocument({ data: await salvo.blob.arrayBuffer(), isEvalSupported: false }).promise;
    const pagina = await pdf.getPage(pag);
    const largura = Math.min(visor.clientWidth - 24, 900);
    const base = pagina.getViewport({ scale: 1 }), escala = largura / base.width, vp = pagina.getViewport({ scale: escala * (window.devicePixelRatio || 1) });
    const canvas = document.createElement('canvas'); canvas.width = vp.width; canvas.height = vp.height;
    canvas.style.width = largura + 'px'; canvas.className = 'pdf-canvas';
    await pagina.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
    // Destaque: os pedaços de texto da página que fazem parte do trecho.
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#ffe58a';
    let primeiroY = null;
    for(const t of (await pagina.getTextContent()).items){
      if(!SIPC.panorama.linhaDoTrecho(t.str, it.trecho)) continue;
      const [x, y] = vp.convertToViewportPoint(t.transform[4], t.transform[5]);
      const h = Math.abs(t.transform[3]) * vp.scale, w = t.width * vp.scale;
      ctx.fillRect(x - 2, y - h - 2, w + 4, h + 5);
      if(primeiroY == null) primeiroY = (y - h) / (window.devicePixelRatio || 1);
    }
    visor.innerHTML = ''; visor.appendChild(canvas);
    if(primeiroY != null) visor.scrollTop = Math.max(0, primeiroY - 120);
  }catch(e){ soTrecho('Não consegui desenhar a página do PDF (' + (e.message || e) + '). Este é o trecho exato usado:'); }
}

/* ---------- modo demonstração (só no localhost) ----------
   http://localhost:5502/?demo=panorama abre o app sem conta, numa trilha de
   exemplo, na aba Concurso, com um concurso FICTÍCIO completo e um PDF de
   edital gerado aqui mesmo. Serve para ver a tela sem gastar a IA (que o App
   Check bloqueia no localhost). Fora do localhost não faz nada. */
function pdfDeExemplo(paginas){
  const objs = [], add = s => { objs.push(s); return objs.length; };
  const fonte = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const conts = paginas.map(linhas => { const c = 'BT /F1 11 Tf 50 780 Td 15 TL ' + linhas.map(l => '(' + l + ') Tj T*').join(' ') + ' ET'; return add('<< /Length ' + c.length + ' >>\nstream\n' + c + '\nendstream'); });
  const pai = objs.length + conts.length + 1;
  const kids = conts.map(c => add('<< /Type /Page /Parent ' + pai + ' 0 R /MediaBox [0 0 595 842] /Contents ' + c + ' 0 R /Resources << /Font << /F1 ' + fonte + ' 0 R >> >> >>'));
  add('<< /Type /Pages /Kids [' + kids.map(k => k + ' 0 R').join(' ') + '] /Count ' + kids.length + ' >>');
  const cat = add('<< /Type /Catalog /Pages ' + pai + ' 0 R >>');
  let out = '%PDF-1.4\n'; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const x = out.length;
  out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + cat + ' 0 R >>\nstartxref\n' + x + '\n%%' + 'EOF';
  return new File([out], 'edital-exemplo-ficticio.pdf', { type: 'application/pdf' });
}
async function demoPanorama(){
  const pdf = pdfDeExemplo([
    ['PREFEITURA DE EXEMPLO - EDITAL 01/2026 - DOCUMENTO FICTICIO', '1. DAS DISPOSICOES PRELIMINARES', '1.1 O concurso sera regido por este edital e executado pela banca FGV.', '1.2 Publicacoes oficiais: www.exemplo.rj.gov.br', '4.1 As inscricoes serao feitas em conhecimento.fgv.br/concursos/exemplo2026', '4.2 O valor da taxa de inscricao e de R$ 95,00.'],
    ['2. DO CARGO E DA REMUNERACAO', '2.1 O concurso destina-se ao provimento de cargos efetivos.', '2.3 A remuneracao inicial do cargo de Analista Administrativo', 'e de R$ 6.200,00, acrescida de auxilio-alimentacao de R$ 900,00.', '2.4 O regime juridico dos cargos e o estatutario municipal.', '2.5 O servidor cumprira estagio probatorio de 3 anos.'],
    ['ANEXO I - VAGAS E REQUISITOS', 'Analista Administrativo: 12 vagas, sendo 1 para PcD e 3 para negros.', 'Jornada de trabalho: 40 horas semanais.', 'Requisito: bacharelado em Administracao, Ciencias Contabeis ou Economia,', 'com registro no conselho de classe.'],
    ['ANEXO II - ATRIBUICOES E LOTACAO', 'Analista Administrativo: elaborar e conferir documentos, acompanhar', 'processos e contratos e apoiar o planejamento do setor.', 'Lotacao: Secretaria de Fazenda, Secretaria de Saude e Gabinete do Prefeito.', '7.1 Prova objetiva com 60 questoes de 5 alternativas e prova discursiva.'],
  ]);
  const lido = await SIPC.lerArquivo(pdf);
  const R = SIPC.panorama;
  const it = (campo, valor, trecho, ref, detalhe) => ({ campo, valor, trecho, ref, detalhe: detalhe || '', fonte: 'edital' });
  const ed = R.validarPanorama({ orgao: 'Prefeitura de Exemplo', cargo: 'Analista Administrativo', itens: [
    it('salario', 'R$ 6.200,00', 'A remuneracao inicial do cargo de Analista Administrativo e de R$ 6.200,00', 'item 2.3', '+ auxílio-alimentação de R$ 900,00'),
    it('vagas', '12', 'Analista Administrativo: 12 vagas, sendo 1 para PcD e 3 para negros', 'Anexo I', '1 PcD · 3 negros'),
    it('carga', '40 h por semana', 'Jornada de trabalho: 40 horas semanais', 'Anexo I'),
    it('taxa', 'R$ 95,00', 'O valor da taxa de inscricao e de R$ 95,00', 'item 4.2'),
    it('requisito', 'Bacharelado em Administração, Ciências Contábeis ou Economia', 'Requisito: bacharelado em Administracao, Ciencias Contabeis ou Economia, com registro no conselho de classe', 'Anexo I', 'Com registro no conselho de classe.'),
    it('beneficio', 'Auxílio-alimentação · R$ 900,00', 'acrescida de auxilio-alimentacao de R$ 900,00', 'item 2.3'),
    it('regime', 'Estatutário (servidor público municipal)', 'O regime juridico dos cargos e o estatutario municipal', 'item 2.4'),
    it('probatorio', 'Estágio probatório de 3 anos', 'O servidor cumprira estagio probatorio de 3 anos', 'item 2.5'),
    it('atribuicoes', 'Elabora e confere documentos, acompanha processos e contratos e apoia o planejamento do setor', 'elaborar e conferir documentos, acompanhar processos e contratos e apoiar o planejamento do setor', 'Anexo II'),
    it('lotacao', 'Secretaria de Fazenda · Secretaria de Saúde · Gabinete do Prefeito', 'Lotacao: Secretaria de Fazenda, Secretaria de Saude e Gabinete do Prefeito', 'Anexo II'),
    it('prova', 'Objetiva (60 questões, 5 alternativas) e discursiva', 'Prova objetiva com 60 questoes de 5 alternativas e prova discursiva', 'item 7.1'),
  ] }, [{ id: 'edital', texto: lido.completo }]);
  ed.itens.forEach(i => { i.pagina = R.paginaDoTrecho(i.trecho, lido.paginasTexto); });
  ed.site = 'https://exemplo.rj.gov.br';
  ed.inscricao = R.linkInscricao(lido.completo);
  const o = (campo, valor, fonte, detalhe) => ({ campo, valor, fonte, detalhe: detalhe || '', trecho: '' });
  const og = { status: 'pronto', site: ed.site, varridas: 9,
    fontes: [{ id: 's1', url: 'https://exemplo.rj.gov.br/rh/tabela-de-vencimentos-2026.pdf', titulo: 'Tabela de vencimentos 2026', data: '2026-03-10' },
             { id: 's2', url: 'https://exemplo.rj.gov.br/rh/adicional-de-qualificacao', titulo: 'Adicional de qualificação', data: '2022-05-01' },
             { id: 's3', url: 'https://exemplo.rj.gov.br/concursos/anteriores', titulo: 'Concursos anteriores', data: '2024-08-01' },
             { id: 's4', url: 'https://exemplo.rj.gov.br/rh/teletrabalho', titulo: 'Portaria de teletrabalho', data: '2025-09-15' }],
    itens: [o('historico', 'Concurso de 2019: 87 nomeados para 30 vagas', 's3', 'O cadastro de reserva foi chamado até o 87º colocado (190% a mais que as vagas).'),
            o('historico', 'Concurso de 2015: 25 nomeados para 25 vagas', 's3', 'O cadastro de reserva não foi chamado.'),
            o('gratificacao', 'Especialização: +7,5% sobre o vencimento', 's2'), o('gratificacao', 'Mestrado: +12,5%', 's2'), o('gratificacao', 'Doutorado: +20%', 's2'),
            o('previdencia', 'Regime próprio do município, com previdência complementar', 's2'),
            o('teletrabalho', 'Até 2 dias por semana, a critério da chefia', 's4')],
    carreira: [{ nivel: 'Nível I · entrada', quando: 'após a posse', valor: 'R$ 6.200,00', fonte: 's1' }, { nivel: 'Nível II', quando: 'após o estágio probatório (3º ano)', valor: 'R$ 7.450,00', fonte: 's1' },
               { nivel: 'Nível III', quando: 'a partir do 8º ano', valor: 'R$ 9.300,00', fonte: 's1' }, { nivel: 'Nível IV', quando: 'a partir do 15º ano', valor: 'R$ 11.900,00', fonte: 's1' },
               { nivel: 'Nível V · topo da carreira', quando: 'a partir do 22º ano', valor: 'R$ 14.800,00', fonte: 's1' }] };
  usarSemConta();
  await new Promise(r => setTimeout(r, 300));
  await panGuardarPdf('demo', pdf);
  S.prova = { ...S.prova, nome: 'Prefeitura de Exemplo (fictício)', cargo: 'Analista Administrativo', bancaEdital: 'FGV' };
  S.bancas = ['FGV']; S.materias = [{ nome: 'Língua Portuguesa', peso: 10, topicos: ['Crase'] }]; S.filtroCargo = 'Analista Administrativo';
  S.trilhaAtual = 'demo'; S.tela = 'app'; S.aba = 'concurso'; S.vista = null;
  S.panorama = { status: 'pronto', edital: ed, orgao: og, temPdf: true };
  render();
}
if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('demo') === 'panorama'){
  const esperar = () => (window.SIPC && typeof S !== 'undefined' && S && S.tela !== 'carregando') ? demoPanorama().catch(e => console.error(e)) : setTimeout(esperar, 200);
  addEventListener('load', () => setTimeout(esperar, 300));
}
