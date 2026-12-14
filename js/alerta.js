/* ------------------------- Alerta de concursos (versão inicial) -------------------------
   Perfil em 2 passos → lista "Para você" (aberto, em andamento, autorizado,
   previsto) com motivo e fonte → detalhe → acompanhar, avisos dentro do app e
   criar trilha. Regras em js/nucleo/radar.js; catálogo em data/concursos.json
   (gerado por ferramentas/coletar-concursos.mjs). Requisitos e heurísticas:
   docs/ALERTA-CONCURSOS-REQUISITOS.md. Script comum, carregado depois do app.js.

   Dados do aluno: users/{uid}/alerta/atual = { perfil, est }. Visitante: só
   neste aparelho (localStorage). Nada vai para a IA nesta versão. */

let ALERTA_CAT = null;          // { geradoEm, fontes, concursos }
const AL_POR_PAGINA = 20;
const AL_CHAVE_LOCAL = 'sipc::alerta';

const R = () => SIPC.radar;
const brData = iso => iso ? iso.slice(0, 10).split('-').reverse().join('/') : '';
function al(){ return S.alerta || (S.alerta = { vista: 'carregando', de: 'trilhas', filtro: 'todos', mostrar: AL_POR_PAGINA }); }

/* ---------- carga e gravação ---------- */
async function lerDadosAlerta(){
  if(!S.usuario){ try{ return JSON.parse(localStorage.getItem(AL_CHAVE_LOCAL) || 'null'); }catch(e){ return null; } }
  return SIPC.store.lerAlerta(uid());
}
async function gravarDadosAlerta(){
  const A = al(), dados = { perfil: A.perfil, est: R().podar(A.est, ALERTA_CAT ? ALERTA_CAT.concursos : []) };
  A.est = dados.est;
  try{
    if(!S.usuario){ localStorage.setItem(AL_CHAVE_LOCAL, JSON.stringify(dados)); return; }
    await SIPC.store.salvarAlerta(uid(), dados);
  }catch(e){ avisar('Não consegui salvar no alerta agora. Confira a internet; o que você marcou continua nesta tela.'); }
}
function carregarAlerta(){
  // A promessa fica no estado da tela (S.alerta): ao sair da conta o S é refeito
  // e o próximo aluno carrega o próprio perfil.
  const A = al();
  if(A._carga) return A._carga;
  A._carga = (async () => {
    try{
      const [cat, dados] = await Promise.all([
        ALERTA_CAT ? ALERTA_CAT : fetch('data/concursos.json', { cache: 'no-cache' }).then(r => { if(!r.ok) throw new Error('lista ' + r.status); return r.json(); }),
        A.perfil ? { perfil: A.perfil, est: A.est } : lerDadosAlerta().catch(() => null),
      ]);
      ALERTA_CAT = { ...cat, concursos: (cat.concursos || []).filter(c => R().itemValido(c)) };
      A.perfil = (dados && dados.perfil) || A.perfil || null;
      A.est = (dados && dados.est) || A.est || R().estadoVazio();
      A.erro = null;
    }catch(e){ A.erro = 'Não consegui carregar a lista de concursos. Confira a internet e tente de novo.'; A._carga = null; }
    return A;
  })();
  return A._carga;
}

/* ---------- navegação ---------- */
async function abrirAlerta(){
  const A = al();
  if(S.tela !== 'alerta') A.de = S.tela;
  S.tela = 'alerta'; A.vista = 'carregando'; window.scrollTo(0, 0); render();
  await carregarAlerta();
  if(S.tela !== 'alerta') return;
  A.vista = A.erro ? 'erro' : R().perfilCompleto(A.perfil) ? 'lista' : 'perfil1';
  if(A.vista === 'perfil1'){ A.rasc = { ...R().perfilVazio(), ...(A.perfil || {}) }; ev('alerta-perfil-inicio', ''); }
  if(A.vista === 'lista') aoMostrarLista();
  irVistaAlerta(A.vista);
}
function irVistaAlerta(v, extra){
  const A = al(); A.vista = v; Object.assign(A, extra || {});
  window.scrollTo(0, 0); render();
  setTimeout(() => { const t = document.getElementById('acTit'); if(t) t.focus({ preventScroll: true }); }, 30);
}
// Voltar da tela (botão e voltar do navegador): um nível por vez.
function alertaVoltar(){
  const A = al();
  if(A.vista === 'detalhe' || A.vista === 'como') return irVistaAlerta('lista');
  if(A.vista === 'perfil2') return irVistaAlerta('perfil1');
  if(A.vista === 'perfil1' && R().perfilCompleto(A.perfil)) return irVistaAlerta('lista');
  sairDoAlerta();
}
function sairDoAlerta(){
  const A = al();
  if(A.de === 'app' && S.trilhaAtual){ S.tela = 'app'; S.vista = null; }
  else if(A.de === 'assist'){ S.tela = 'assist'; }
  else { S.tela = 'trilhas'; }
  window.scrollTo(0, 0); render();
}
const chaveNavAlerta = () => al().vista + (al().vista === 'detalhe' ? ':' + al().id : '');

/* ---------- perfil (2 passos) ---------- */
function rascP(){ const A = al(); return A.rasc || (A.rasc = { ...R().perfilVazio(), ...(A.perfil || {}) }); }
function alAlternar(campo, valor){
  const p = rascP(), lista = p[campo] || (p[campo] = []), i = lista.indexOf(valor);
  if(i > -1) lista.splice(i, 1); else lista.push(valor);
  render(true);
}
function alEscolher(campo, valor){ rascP()[campo] = valor; if(campo === 'salarioMin'){ al().salOutro = false; al().salErro = null; } render(true); }
/* salário: faixas prontas ou "Outro valor" digitado */
const salarioPronto = v => R().SALARIOS.some(([x]) => x === v);
const outroSalarioAberto = () => !!al().salOutro || !salarioPronto(rascP().salarioMin || 0);
function chipsSalario(){
  const outro = outroSalarioAberto(), v = rascP().salarioMin || 0;
  return chipsAlerta('salarioMin', R().SALARIOS.map(([x, r]) => [x, r]), false).replace(/class="chip on" aria-pressed="true"/g, outro ? 'class="chip" aria-pressed="false"' : '$&').replace(/<svg class="ico ico-chip"[\s\S]*?<\/svg>/g, m => outro ? '' : m)
    + `<button type="button" class="chip ${outro ? 'on' : ''}" aria-pressed="${outro}" onclick="alSalarioOutro()">${outro ? ico('check', 'ico-chip') : ''}${outro && v > 0 && !al().salErro ? 'Outro: ' + escHtml(R().reais(v)) : 'Outro valor'}</button>`;
}
function alSalarioOutro(){
  const A = al(), v = rascP().salarioMin || 0;
  A.salOutro = true; A.salErro = null; A.salTxt = A.salTxt || (v > 0 && !salarioPronto(v) ? v.toLocaleString('pt-BR') : '');
  render(true); setTimeout(() => { const i = document.getElementById('acSal'); if(i) i.focus(); }, 20);
}
function alSalarioTexto(t){ const A = al(); A.salTxt = t; const v = R().lerSalario(t); if(v){ rascP().salarioMin = v; if(A.salErro){ A.salErro = null; render(true); } } }
function alSalarioConferir(){
  const A = al(); if(!A.salOutro && salarioPronto(rascP().salarioMin || 0)) return true;
  const v = R().lerSalario(A.salTxt || '');
  if(!v){ A.salErro = (A.salTxt || '').trim() ? 'Não entendi esse valor. Escreva entre R$ 1 mil e R$ 100 mil, por exemplo 12.500.' : 'Escreva o valor ou escolha uma das faixas.'; render(true); return false; }
  rascP().salarioMin = v; A.salErro = null; render(true); return true;
}
function alTexto(campo, valor){ rascP()[campo] = valor.slice(0, 80); }
function chipsAlerta(campo, opcoes, multi){
  const p = rascP();
  return opcoes.map(([v, r]) => {
    const on = multi ? (p[campo] || []).includes(v) : p[campo] === v;
    const acao = multi ? `alAlternar('${campo}','${v}')` : `alEscolher('${campo}',${typeof v === 'number' ? v : `'${v}'`})`;
    return `<button type="button" class="chip ${on ? 'on' : ''}" aria-pressed="${on}" onclick="${acao}">${on ? ico('check', 'ico-chip') : ''}${escHtml(r)}</button>`;
  }).join('');
}
function passosAlerta(n){
  return `<p class="ac-passo" aria-label="Passo ${n} de 2"><span class="${n >= 1 ? 'on' : ''}"></span><span class="${n >= 2 ? 'on' : ''}"></span> Passo ${n} de 2</p>`;
}
function vistaPerfil1(){
  const p = rascP(), ok = (p.areas || []).length && p.escolaridade;
  return `${passosAlerta(1)}
    <h2 id="acTit" tabindex="-1">O que você quer fazer?</h2>
    <p class="dim">Com isso a gente mostra só os concursos que combinam com você. Dá para mudar depois.</p>
    <fieldset class="ac-campo"><legend>Áreas que te interessam <span class="dim">(uma ou mais)</span></legend>
      <div class="qtd">${chipsAlerta('areas', R().AREAS, true)}</div></fieldset>
    <fieldset class="ac-campo"><legend>Sua escolaridade <span class="dim">(a mais alta que você já concluiu)</span></legend>
      <div class="qtd">${chipsAlerta('escolaridade', R().ESCOLARIDADES, false)}</div>
      ${p.escolaridade === 'superior' ? `<div class="campo-f" style="margin-top:12px"><label class="f" for="acCurso">Curso <span class="dim">(opcional)</span></label>
        <input type="text" id="acCurso" maxlength="80" value="${escHtml(p.curso)}" oninput="alTexto('curso',this.value)" placeholder="Ex.: Direito, Sistemas de Informação"></div>` : ''}
    </fieldset>
    <div class="campo-f ac-campo"><label class="f" for="acCargo">Tem um cargo em mente? <span class="dim">(opcional)</span></label>
      <input type="text" id="acCargo" maxlength="80" value="${escHtml(p.cargo)}" oninput="alTexto('cargo',this.value)" placeholder="Ex.: Analista judiciário, Auditor fiscal">
      <p class="dim ac-ajuda">Se escrever, mostramos também concursos desse cargo fora das áreas marcadas.</p></div>
    <div class="ac-acoes">
      <button class="btn" ${ok ? '' : 'disabled aria-describedby="acFalta"'} onclick="irVistaAlerta('perfil2')">Continuar</button>
      ${ok ? '' : `<p class="dim ac-ajuda" id="acFalta">Escolha pelo menos uma área e a escolaridade.</p>`}
    </div>`;
}
function vistaPerfil2(){
  const p = rascP(), editando = R().perfilCompleto(al().perfil);
  const ufs = R().UFS.map(u => [u, u]);
  return `${passosAlerta(2)}
    <h2 id="acTit" tabindex="-1">Onde e como?</h2>
    <p class="dim">Se não marcar nenhum estado, mostramos o país todo.</p>
    <fieldset class="ac-campo"><legend>Estados onde você quer trabalhar</legend>
      <div class="qtd ac-ufs">${chipsAlerta('ufs', ufs, true)}</div>
      <label class="ac-check"><input type="checkbox" ${p.mudaEstado ? 'checked' : ''} onchange="alEscolher('mudaEstado',this.checked)"> Aceito mudar de estado (mostra os outros estados também, com aviso)</label>
    </fieldset>
    <fieldset class="ac-campo"><legend>Concursos militares</legend>
      <div class="qtd">${chipsAlerta('regimes', [['militar', 'Quero ver concursos militares']], true)}</div>
      <p class="dim ac-ajuda">Polícia Militar, Forças Armadas e bombeiros só aparecem se você marcar aqui ou a área Militar.</p>
    </fieldset>
    <fieldset class="ac-campo"><legend>Salário mínimo que você aceita</legend>
      <div class="qtd">${chipsSalario()}</div>
      ${outroSalarioAberto() ? `<div class="campo-f ac-sal-outro"><label class="f" for="acSal">Salário mínimo, em reais</label>
        <input type="text" id="acSal" inputmode="numeric" autocomplete="off" maxlength="14" value="${escHtml(al().salTxt || '')}" placeholder="Ex.: 12.500" ${al().salErro ? 'aria-invalid="true" aria-describedby="acSalErro"' : ''} oninput="alSalarioTexto(this.value)" onblur="alSalarioConferir()">
        ${al().salErro ? `<p class="erro-f" id="acSalErro" role="alert">${escHtml(al().salErro)}</p>` : `<p class="dim ac-ajuda">De R$ 1 mil a R$ 100 mil. Pode escrever 12500, 12.500 ou 12,5 mil.</p>`}</div>` : ''}
      <p class="dim ac-ajuda">Concurso sem salário informado na fonte continua aparecendo, com aviso.</p>
    </fieldset>
    ${editando ? `<fieldset class="ac-campo"><legend>Avisos</legend>
      <label class="ac-check"><input type="checkbox" ${p.avisos && p.avisos.novos === false ? '' : 'checked'} onchange="alAviso('novos',this.checked)"> Concurso novo que combina comigo</label>
      <label class="ac-check"><input type="checkbox" ${p.avisos && p.avisos.prazo === false ? '' : 'checked'} onchange="alAviso('prazo',this.checked)"> Inscrição acabando (7 e 2 dias antes) nos que acompanho</label>
      <p class="dim ac-ajuda">Mudança de situação dos concursos que você acompanha é sempre avisada.</p></fieldset>` : ''}
    <p class="ac-transp">${ico('info')}<span>Usamos só estas respostas para escolher os concursos, aqui no seu aparelho. ${S.usuario ? 'Ficam na sua conta' : 'Sem conta, ficam só neste aparelho'} e você apaga quando quiser. <button class="mini" onclick="irVistaAlerta('como')">Como funciona</button></span></p>
    <div class="ac-acoes">
      <button class="btn sec" onclick="irVistaAlerta('perfil1')">Voltar</button>
      <button class="btn" onclick="salvarPerfilAlerta()">${editando ? 'Salvar e ver concursos' : 'Ver concursos'}</button>
      ${editando ? '' : `<button class="btn link" onclick="rascP().ufs=[];rascP().salarioMin=0;al().salOutro=false;salvarPerfilAlerta()">Pular este passo</button>`}
    </div>
    ${editando ? `<div class="ac-apagar"><button class="btn link ruim-txt" onclick="apagarPerfilAlerta()">Apagar meu perfil do alerta</button></div>` : ''}`;
}
function alAviso(k, v){ const p = rascP(); p.avisos = { ...(p.avisos || { novos: true, prazo: true }), [k]: v }; }
async function salvarPerfilAlerta(){
  if(al().salOutro && !alSalarioConferir()){ const i = document.getElementById('acSal'); if(i) i.focus(); return; }
  const A = al(), novo = !R().perfilCompleto(A.perfil);
  A.salOutro = false; A.salTxt = ''; A.salErro = null;
  A.perfil = { ...rascP(), cargo: (rascP().cargo || '').trim(), curso: (rascP().curso || '').trim() };
  A.rasc = null; A.filtro = 'todos'; A.mostrar = AL_POR_PAGINA; A.fArea = A.fUf = A.busca = '';
  ev(novo ? 'alerta-perfil-criado' : 'alerta-perfil-editado', R().resumoPerfil(A.perfil));
  aoMostrarLista(true);
  irVistaAlerta('lista');
  gravarDadosAlerta();
}
async function apagarPerfilAlerta(){
  if(!confirm('Apagar seu perfil do alerta, os concursos que você acompanha e os avisos? Isso não mexe nas suas trilhas.')) return;
  const A = al();
  try{
    if(S.usuario) await SIPC.store.apagarAlerta(uid()); else localStorage.removeItem(AL_CHAVE_LOCAL);
  }catch(e){ avisar('Não consegui apagar agora. Confira a internet e tente de novo.'); return; }
  A.perfil = null; A.est = R().estadoVazio(); A.rasc = { ...R().perfilVazio() };
  ev('alerta-perfil-apagado', '');
  avisar('Perfil do alerta apagado.');
  irVistaAlerta('perfil1');
}

/* ---------- lista ---------- */
const listaAlerta = () => R().listar(al().perfil, ALERTA_CAT.concursos, hojeISO());
const avisosAlerta = () => (ALERTA_CAT && al().perfil && R().perfilCompleto(al().perfil)) ? R().avisos(al().perfil, al().est, ALERTA_CAT.concursos, hojeISO()) : [];
// Primeiro acesso (ou perfil novo): a lista de agora vira a "foto" do que o
// aluno já conhece, para os avisos de "novos" valerem só daqui em diante.
function aoMostrarLista(perfilMudou){
  const A = al();
  if(perfilMudou || !Object.keys(A.est.conhecidos || {}).length){
    A.est = R().conhecer(perfilMudou ? { ...A.est, conhecidos: Object.fromEntries(Object.keys(A.est.acompanhando).map(id => [id, (A.est.conhecidos || {})[id]]).filter(x => x[1])) } : A.est, listaAlerta());
    gravarDadosAlerta();
  }
}
function tagSituacao(c){
  const d = R().diasAteInscricao(c, hojeISO());
  const extra = c.situacao === 'aberto' && c.inscricoesAte ? ` · inscrições até ${brData(c.inscricoesAte)}${d != null && d <= 7 ? ` (${d === 0 ? 'hoje' : d === 1 ? 'amanhã' : d + ' dias'})` : ''}`
    : c.situacao === 'autorizado' ? ` · Diário Oficial de ${brData(c.fonte.data)}`
    : c.situacao === 'andamento' ? ' · edital publicado'
    : c.situacao === 'previsto' ? ` · notícia de ${brData(c.fonte.data)}` : '';
  return `<span class="tag ac-sit ac-${c.situacao}">${escHtml(R().ROTULO_SITUACAO[c.situacao].toUpperCase())}${escHtml(extra)}</span>`;
}
function dadosLinha(c){
  return [c.banca ? 'Banca ' + c.banca : (c.situacao === 'autorizado' ? 'Banca a definir' : ''),
    (c.uf || []).includes('BR') ? 'Nacional' : (c.uf || []).join(', '),
    c.esfera === 'federal' && !(c.uf || []).length ? 'Federal' : '',
    salarioTexto(c), c.vagas ? c.vagas + ' vagas' : '',
    niveisTexto(c)].filter(Boolean).map(escHtml).join(' · ');
}
// v1.20: faixa de salário e níveis lidos do edital (vários cargos).
function salarioTexto(c){
  if(c.salarioMin > 0 && c.salarioMax > c.salarioMin) return R().reais(c.salarioMin) + ' a ' + R().reais(c.salarioMax);
  return c.salario > 0 ? R().reais(c.salario) : '';
}
const NOME_NIVEL = { fundamental: 'fundamental', medio: 'médio', tecnico: 'técnico', superior: 'superior' };
function niveisTexto(c){
  const n = (c.niveis && c.niveis.length ? c.niveis : c.escolaridade ? [c.escolaridade] : []).map(x => NOME_NIVEL[x]).filter(Boolean);
  return n.length ? 'Nível ' + (n.length > 1 ? n.slice(0, -1).join(', ') + ' e ' + n.at(-1) : n[0]) : '';
}
const reaisInteiro = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
function blocoCargosEdital(c){
  const linhas = c.cargosEdital.map(x => `<tr><th scope="row">${escHtml(x.nome)}${x.requisito ? `<span class="dim">${escHtml(x.requisito)}</span>` : ''}</th>
    <td>${x.escolaridade ? escHtml(NOME_NIVEL[x.escolaridade] || x.escolaridade) : '<span class="dim">veja no edital</span>'}</td>
    <td>${x.salario > 0 ? reaisInteiro(x.salario) : '<span class="dim">não informado</span>'}</td>
    <td>${x.vagas === 0 ? 'cadastro de reserva' : x.vagas > 0 ? x.vagas : '<span class="dim">veja no edital</span>'}</td></tr>`).join('');
  return `<section class="bloco ac-bloco-cargos"><h3>Cargos no edital (${c.cargosEdital.length})</h3>
    <div class="ac-tab-rolagem" tabindex="0" role="region" aria-label="Tabela de cargos do edital"><table class="ac-tab-cargos"><thead><tr><th scope="col">Cargo</th><th scope="col">Escolaridade</th><th scope="col">Salário inicial</th><th scope="col">Vagas</th></tr></thead><tbody>${linhas}</tbody></table></div>
    <p class="dim ac-ia-aviso">${ico('info')}<span>Lido do edital com ajuda de IA${c.edital && c.edital.lidoEm ? ' em ' + brData(c.edital.lidoEm) : ''}. Só entra o que está escrito no edital; o que não deu para confirmar fica "veja no edital". Confira sempre no ${c.edital && c.edital.url ? `<a href="${escHtml(c.edital.url)}" target="_blank" rel="noopener">edital oficial (PDF)</a>` : 'edital oficial'}.</span></p></section>`;
}
const acompanha = id => !!(al().est.acompanhando || {})[id];
function botaoAcompanhar(c, classe = 'sec'){
  const on = acompanha(c.id);
  return `<button class="btn ${on ? 'ok' : classe} ac-acomp" aria-pressed="${on}" onclick="alternarAcompanharAlerta('${escHtml(c.id)}')">${ico(on ? 'check' : 'sino')}${on ? 'Acompanhando' : 'Acompanhar'}</button>`;
}
function cartaoAlerta({ c, a }){
  const motivos = a.motivos.slice(0, 3).map(m => `<li>${ico('check', 'ok-txt')}${escHtml(m)}</li>`).join('');
  // No cartão, o que falta de escolaridade fica só no detalhe (pedido do Victor, 12/12/2026).
  const r1 = a.ressalvas.find(r => !/^Escolaridade/.test(r));
  const ressalva = r1 ? `<li class="ac-ressalva">${ico('alert')}${escHtml(r1)}</li>` : '';
  return `<article class="ac-card ac-borda-${c.situacao}">
    <div class="ac-card-topo">${tagSituacao(c)}${a.nivel === 'muito' ? '<span class="tag est">Combina muito</span>' : ''}</div>
    <h3><button class="ac-abrir" onclick="abrirDetalheAlerta('${escHtml(c.id)}')">${escHtml(c.orgao)}</button></h3>
    <p class="ac-cargo">${escHtml(c.cargo)}${c.tipo && /tempor/i.test(c.tipo) ? ' · <span class="dim">contratação temporária</span>' : ''}</p>
    ${dadosLinha(c) ? `<p class="dim ac-dados">${dadosLinha(c)}</p>` : ''}
    <ul class="ac-motivos" aria-label="Por que combina">${motivos}${ressalva}</ul>
    <div class="ac-card-pe"><span class="dim ac-fonte">Fonte: ${escHtml(c.fonte.nome.split(' · ')[0])}, ${brData(c.fonte.data)}</span>
      <span class="ac-card-acoes"><button class="btn link" onclick="abrirDetalheAlerta('${escHtml(c.id)}')">Ver detalhes</button>${botaoAcompanhar(c)}</span></div>
  </article>`;
}
function blocoAvisosAlerta(){
  const lista = avisosAlerta(); if(!lista.length) return '';
  const porId = Object.fromEntries(ALERTA_CAT.concursos.map(c => [c.id, c]));
  const itens = lista.map((x, i) => {
    let txt = '', ir = '';
    if(x.tipo === 'novos'){ txt = x.ids.length === 1 ? `Concurso novo combina com você: ${porId[x.ids[0]].orgao}.` : `${x.ids.length} concursos novos combinam com você.`; ir = x.ids.length === 1 ? `abrirDetalheAlerta('${escHtml(x.ids[0])}')` : `al().filtro='novos';al().novosIds=${escHtml(JSON.stringify(x.ids))};render(true)`; }
    if(x.tipo === 'mudou'){ txt = `${porId[x.id].orgao} mudou: de ${R().ROTULO_SITUACAO[x.de] || x.de} para ${R().ROTULO_SITUACAO[x.para] || x.para}.`; ir = `abrirDetalheAlerta('${escHtml(x.id)}')`; }
    if(x.tipo === 'prazo'){ txt = `Inscrições de ${porId[x.id].orgao} acabam ${x.dias === 0 ? 'hoje' : x.dias === 1 ? 'amanhã' : `em ${x.dias} dias`} (${brData(porId[x.id].inscricoesAte)}).`; ir = `abrirDetalheAlerta('${escHtml(x.id)}')`; }
    const icone = x.tipo === 'novos' ? 'spark' : x.tipo === 'prazo' ? 'datas' : 'sino';
    return `<li>${ico(icone)}<span>${escHtml(txt)}</span><span class="ac-aviso-acoes"><button class="btn link" onclick="${ir}">Ver</button><button class="btn link" onclick="marcarAvisoVisto(${i})">Marcar como visto</button></span></li>`;
  }).join('');
  return `<section class="ac-avisos" aria-label="Avisos" aria-live="polite"><h2>Avisos</h2><ul>${itens}</ul></section>`;
}
function marcarAvisoVisto(i){
  const x = avisosAlerta()[i]; if(!x) return;
  al().est = R().marcarVisto(al().est, x, ALERTA_CAT.concursos);
  if(al().filtro === 'novos') al().filtro = 'todos';
  render(true); gravarDadosAlerta();
}
function alternarAcompanharAlerta(id){
  const c = ALERTA_CAT.concursos.find(x => x.id === id); if(!c) return;
  al().est = R().alternarAcompanhar(al().est, c);
  ev(acompanha(id) ? 'alerta-acompanhar' : 'alerta-deixar', c.orgao);
  render(true); gravarDadosAlerta();
  avisar(acompanha(id) ? 'Pronto: você vai ver aqui quando este concurso mudar.' : 'Você deixou de acompanhar este concurso.');
}
function vistaLista(){
  const A = al(), base = listaAlerta(), todos = R().filtrarLista(base, { area: A.fArea, uf: A.fUf, busca: A.busca }), n = R().contar(todos);
  const abas = [['todos', 'Todos', todos.length], ['aberto', 'Abertos', n.aberto], ['andamento', 'Em andamento', n.andamento], ['autorizado', 'Autorizados', n.autorizado], ['previsto', 'Previstos', n.previsto], ['acomp', 'Acompanhando', todos.filter(x => acompanha(x.c.id)).length]]
    .filter(([k, , q]) => q > 0 || k === 'todos' || k === A.filtro);
  let lista = A.filtro === 'todos' ? todos : A.filtro === 'acomp' ? todos.filter(x => acompanha(x.c.id))
    : A.filtro === 'novos' ? todos.filter(x => (A.novosIds || []).includes(x.c.id)) : todos.filter(x => x.c.situacao === A.filtro);
  const antiga = ALERTA_CAT.geradoEm && (Date.parse(hojeISO()) - Date.parse(ALERTA_CAT.geradoEm)) / 864e5 > 15;
  const filtrando = !!(A.fArea || A.fUf || (A.busca || '').trim());
  const vazio = !base.length ? (() => {
    const sug = R().afrouxar(A.perfil, ALERTA_CAT.concursos, hojeISO());
    return `<div class="vazio ac-vazio"><p><b>Nenhum concurso combina com tudo o que você marcou.</b><br>Isso muda quando a lista é atualizada. Enquanto isso, dá para ampliar a busca:</p>
      <div class="qtd" style="justify-content:center">${sug.map(s => `<button class="chip" onclick="afrouxarAlerta('${s.campo}')">${escHtml(s.rotulo)} (${s.n})</button>`).join('')}</div>
      <button class="btn sec" style="margin-top:14px" onclick="editarPerfilAlerta()">Editar perfil</button></div>`; })() : '';
  return `<div class="ac-resumo"><div><h2 id="acTit" tabindex="-1">${filtrando ? `${todos.length} de ${base.length} concursos` : todos.length ? `${todos.length} ${todos.length === 1 ? 'concurso' : 'concursos'} para você` : 'Seus concursos'}</h2>
      <p class="dim">${escHtml(R().resumoPerfil(A.perfil))}${A.perfil.cargo ? ' · cargo: ' + escHtml(A.perfil.cargo) : ''}</p></div>
      <button class="btn sec" onclick="editarPerfilAlerta()">${ico('caneta')}Editar perfil</button></div>
    <p class="dim ac-atual">Lista atualizada em ${brData(ALERTA_CAT.geradoEm)} · fontes: Ministério da Gestão e FGV · <button class="mini" onclick="irVistaAlerta('como')">Como funciona</button></p>
    ${antiga ? `<div class="aviso" style="margin-bottom:12px">A lista foi atualizada há mais de 15 dias. Confira a data na fonte oficial antes de se inscrever.</div>` : ''}
    ${S.visitante ? `<div class="aviso" style="margin-bottom:12px">Sem conta, o que você marcar fica só neste aparelho.</div>` : ''}
    ${blocoAvisosAlerta()}
    ${base.length > 4 ? barraFiltrosAlerta(base) : ''}
    ${filtrando && !todos.length ? `<div class="vazio"><p>Nenhum concurso com esses filtros.</p><button class="btn sec" onclick="limparFiltrosAlerta()">Limpar filtros</button></div>` : ''}
    ${todos.length ? `<div class="ac-abas" role="tablist" aria-label="Filtrar por situação">${abas.map(([k, r, q]) => `<button role="tab" class="chip ${A.filtro === k ? 'on' : ''}" aria-selected="${A.filtro === k}" onclick="filtrarAlerta('${k}')">${r} <span class="num">${q}</span></button>`).join('')}
      ${A.filtro === 'novos' ? `<button role="tab" class="chip on" aria-selected="true">Novos <span class="num">${lista.length}</span></button>` : ''}</div>` : ''}
    ${vazio}
    ${todos.length && !lista.length ? `<p class="vazio">${A.filtro === 'acomp' ? 'Você ainda não acompanha nenhum concurso. Toque em Acompanhar num cartão para receber os avisos dele aqui.' : 'Nenhum concurso nesta situação agora.'}</p>` : ''}
    <div class="ac-lista">${lista.slice(0, A.mostrar).map(cartaoAlerta).join('')}</div>
    ${lista.length > A.mostrar ? `<div style="text-align:center;margin-top:14px"><button class="btn sec" onclick="al().mostrar+=${AL_POR_PAGINA};render(true)">Mostrar mais ${Math.min(AL_POR_PAGINA, lista.length - A.mostrar)} de ${lista.length - A.mostrar}</button></div>` : ''}`;
}
function barraFiltrosAlerta(base){
  const A = al(), op = R().opcoesFiltro(base, A.perfil);
  const grupo = (rot, campo, itens) => itens.length > 1 ? `<div class="ac-fgrupo" role="group" aria-label="${rot}"><span class="ac-frot">${rot}</span>
    <button class="chip ${!A[campo] ? 'on' : ''}" aria-pressed="${!A[campo]}" onclick="filtroAlerta('${campo}','')">Todas</button>
    ${itens.map(([k, r, q]) => `<button class="chip ${A[campo] === k ? 'on' : ''}" aria-pressed="${A[campo] === k}" onclick="filtroAlerta('${campo}','${escHtml(k)}')">${escHtml(r)} <span class="num">${q}</span></button>`).join('')}</div>` : '';
  const filtrando = !!(A.fArea || A.fUf || (A.busca || '').trim());
  return `<div class="ac-filtros">
    <div class="ac-busca">${ico('search')}<label class="sr" for="acBusca">Buscar por órgão ou cargo</label>
      <input type="search" id="acBusca" placeholder="Buscar órgão ou cargo (ex.: tribunal, analista)" value="${escHtml(A.busca || '')}" oninput="buscaAlerta(this.value)" autocomplete="off" maxlength="60"></div>
    ${grupo('Área', 'fArea', op.area).replace('>Todas<', '>Todas as áreas<')}
    ${grupo('Estado', 'fUf', A.ufsTodas || op.uf.length <= 7 ? op.uf : op.uf.filter((x, i) => i < 6 || x[0] === A.fUf)).replace('>Todas<', '>Todos os estados<').replace(/<\/div>$/, op.uf.length > 7 ? `<button class="btn link" aria-expanded="${!!A.ufsTodas}" onclick="al().ufsTodas=!al().ufsTodas;render(true)">${A.ufsTodas ? 'Menos estados' : `Mais ${op.uf.length - 6} estados`}</button></div>` : '</div>')}
    ${filtrando ? '<button class="btn link ac-limpar" onclick="limparFiltrosAlerta()">Limpar filtros</button>' : ''}
  </div>`;
}
function filtroAlerta(campo, v){ al()[campo] = v; al().mostrar = AL_POR_PAGINA; ev('alerta-filtro', campo + ':' + v); render(true); }
let alBuscaT = null;
function buscaAlerta(v){
  al().busca = v; clearTimeout(alBuscaT);
  alBuscaT = setTimeout(() => { al().mostrar = AL_POR_PAGINA; render(true);
    const i = document.getElementById('acBusca'); if(i){ i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250);
}
function limparFiltrosAlerta(){ Object.assign(al(), { fArea: '', fUf: '', busca: '', mostrar: AL_POR_PAGINA }); render(true); }
function filtrarAlerta(k){ al().filtro = k; al().mostrar = AL_POR_PAGINA; render(true); }
function editarPerfilAlerta(){ al().rasc = JSON.parse(JSON.stringify(al().perfil)); irVistaAlerta('perfil1'); }
function afrouxarAlerta(campo){
  const p = { ...al().perfil };
  if(campo === 'ufs'){ p.ufs = []; p.mudaEstado = true; }
  if(campo === 'salario') p.salarioMin = 0;
  if(campo === 'areas') p.areas = R().AREAS.map(a => a[0]).filter(a => a !== 'militar' || (p.regimes || []).includes('militar'));
  al().perfil = p; ev('alerta-afrouxar', campo); aoMostrarLista(true); render(true); gravarDadosAlerta();
  avisar('Busca ampliada. Você pode voltar ao que era em Editar perfil.');
}

/* ---------- detalhe ---------- */
function abrirDetalheAlerta(id){ ev('alerta-detalhe', id); irVistaAlerta('detalhe', { id }); }
function linhaDoTempo(c){
  const etapas = [['previsto', 'Previsto em notícia oficial'], ['autorizado', 'Autorizado no Diário Oficial'], ['andamento', 'Edital publicado'], ['aberto', 'Inscrições abertas']];
  const ordem = ['previsto', 'autorizado', 'andamento', 'aberto'], atual = ordem.indexOf(c.situacao);
  const hist = Object.fromEntries((c.historico || []).map(h => [h.situacao, h]));
  const itens = etapas.filter(([k], i) => i >= ordem.indexOf((c.historico && c.historico[0] && c.historico[0].situacao) || c.situacao) || hist[k])
    .map(([k, r]) => { const i = ordem.indexOf(k), feito = i <= atual;
      return `<li class="${feito ? 'feito' : ''}"><b>${r}</b><span class="dim">${hist[k] ? brData(hist[k].data) + (k === c.situacao && c.situacao === 'andamento' ? ' (data em que conferimos a lista da banca)' : '') : feito ? '' : c.situacao === 'andamento' && k === 'aberto' ? 'confira na página da banca' : 'aguardando'}</span></li>`; });
  if(c.dataProva) itens.push(`<li><b>Prova</b><span class="dim">${brData(c.dataProva)}</span></li>`);
  else itens.push(`<li><b>Prova</b><span class="dim">${c.situacao === 'andamento' ? 'veja no edital' : 'aguardando'}</span></li>`);
  return `<ol class="ac-tempo">${itens.join('')}</ol>`;
}
function vistaDetalhe(){
  const c = ALERTA_CAT.concursos.find(x => x.id === al().id);
  if(!c) return `<p class="vazio" id="acTit" tabindex="-1">Este concurso saiu da lista (encerrou ou a fonte tirou). <button class="btn sec" onclick="irVistaAlerta('lista')">Voltar à lista</button></p>`;
  const a = R().avaliar(al().perfil, c);
  const explica = {
    andamento: 'A banca lista este concurso como em andamento: o edital já saiu, mas a lista não diz em que fase está (inscrição, prova ou resultado). Confira na página da banca antes de se inscrever.',
    autorizado: 'Autorizado ainda não é edital: a escolha da banca e o edital costumam levar alguns meses. Começar a estudar agora é a sua vantagem.',
    previsto: 'Previsto pode não acontecer: veio de notícia oficial, sem autorização publicada.',
    aberto: 'Inscrições abertas: confira as regras e as datas no edital.',
  }[c.situacao];
  return `<div class="ac-det-topo">${tagSituacao(c)}${a.nivel === 'muito' ? '<span class="tag est">Combina muito</span>' : ''}</div>
    <h2 id="acTit" tabindex="-1" class="ac-det-tit">${escHtml(c.orgao)}</h2>
    <p class="ac-cargo">${escHtml(c.cargo)}</p>
    ${dadosLinha(c) ? `<p class="dim">${dadosLinha(c)}</p>` : ''}
    <p class="ac-explica">${ico('info')}<span>${escHtml(explica)}</span></p>
    <div class="ac-det-acoes"><button class="btn" onclick="criarTrilhaDoAlerta('${escHtml(c.id)}')">Criar trilha para este concurso</button>${botaoAcompanhar(c)}</div>
    <div class="ac-det-grade">
      <section class="bloco"><h3>Por que combina com você</h3><ul class="ac-motivos">${a.motivos.map(m => `<li>${ico('check', 'ok-txt')}${escHtml(m)}</li>`).join('')}${a.ressalvas.map(m => `<li class="ac-ressalva">${ico('alert')}${escHtml(m)}</li>`).join('')}</ul>
        ${a.passa ? '' : '<p class="aviso" style="margin-top:10px">Pelo seu perfil, este concurso não apareceria na sua lista.</p>'}</section>
      <section class="bloco"><h3>Linha do tempo</h3>${linhaDoTempo(c)}</section>
      ${(c.cargosEdital || []).length ? blocoCargosEdital(c) : ''}
      ${!(c.cargosEdital || []).length && (c.cargos || []).length > 1 ? `<section class="bloco"><h3>Cargos autorizados (${c.cargos.length})</h3><ul class="ac-cargos">${c.cargos.map(x => `<li>${escHtml(x)}</li>`).join('')}</ul></section>` : ''}
      <section class="bloco"><h3>De onde veio</h3>
        <p>${escHtml(c.fonte.nome)}${c.fonte.ato ? `<br><span class="dim">${escHtml(c.fonte.ato)}</span>` : ''}<br><span class="dim">Informação de ${brData(c.fonte.data)}</span></p>
        <a class="btn sec" href="${escHtml(c.fonte.url)}" target="_blank" rel="noopener noreferrer">${ico('link')}Ver na fonte oficial<span class="sr">(abre em nova aba)</span></a>
        ${c.tipo ? `<p class="dim ac-ajuda" style="margin-top:10px">Tipo: ${escHtml(c.tipo)}.</p>` : ''}</section>
    </div>`;
}
// Abre a criação de trilha que já existe, com o que o alerta sabe preenchido.
function criarTrilhaDoAlerta(id){
  const c = ALERTA_CAT.concursos.find(x => x.id === id); if(!c) return;
  const d = R().dadosTrilha(c);
  ev('alerta-criar-trilha', c.orgao + ' · ' + c.situacao);
  al().de = 'assist';
  novaTrilha();
  S.prova.nome = d.nome;
  if(d.cargo) S.filtroCargo = d.cargo;
  if(d.banca) S.bancas = [d.banca];
  S.origemAlerta = { orgao: c.orgao, situacao: c.situacao, url: c.fonte.url, semEdital: d.semEdital, cargos: (c.cargos || []).length > 1 };
  render();
}
// Faixa no passo 1 da criação de trilha quando veio do alerta.
function faixaOrigemAlerta(){
  const o = S.origemAlerta; if(!o || S.tela !== 'assist' || S.passo !== 1) return '';
  const como = o.semEdital
    ? 'O edital ainda não saiu. Anexe o edital do último concurso deste órgão (é o que mais se parece) ou uma planilha com as matérias; quando o edital novo sair, você troca.'
    : `Baixe o edital na <a href="${escHtml(o.url)}" target="_blank" rel="noopener noreferrer">página da banca<span class="sr"> (abre em nova aba)</span></a> e anexe aqui.`;
  return `<div class="ac-origem">${ico('sino')}<div><b>Vindo do Alerta de concursos: ${escHtml(o.orgao)}</b><br>${como}${o.cargos ? ' Escreva o cargo que você quer dentre os autorizados.' : ''}</div>
    <button class="mini" onclick="S.origemAlerta=null;render(true)" aria-label="Fechar este aviso">${ico('x')}</button></div>`;
}

/* ---------- como funciona ---------- */
function vistaComo(){
  return `<h2 id="acTit" tabindex="-1">Como funciona o alerta</h2>
    <div class="secao"><h3>De onde vêm os concursos</h3>
      <p>Só de fontes oficiais e públicas: a planilha de autorizações de concurso federal do Ministério da Gestão (com o link do Diário Oficial) e a lista de concursos em andamento da FGV. Cada cartão mostra a fonte e a data. Não copiamos sites de notícia nem agregadores.</p>
      <p>Algumas bancas pedem para robôs não lerem seus sites (FCC, IBFC) e outras ainda não conseguimos ler (Vunesp, Cesgranrio, Cebraspe). Elas vão entrar pelo Diário Oficial nas próximas versões.</p></div>
    <div class="secao"><h3>O que cada situação quer dizer</h3>
      <table><tbody>
        <tr><td>${tagSituacao({ situacao: 'aberto', fonte: {} })}</td><td>Inscrições abertas, com data.</td></tr>
        <tr><td>${tagSituacao({ situacao: 'andamento', fonte: {} })}</td><td>O edital saiu; a fase (inscrição, prova, resultado) está na página da banca.</td></tr>
        <tr><td><span class="tag ac-sit ac-autorizado">AUTORIZADO</span></td><td>O governo autorizou o concurso no Diário Oficial. O edital ainda não saiu.</td></tr>
        <tr><td><span class="tag ac-sit ac-previsto">PREVISTO</span></td><td>Notícia oficial de que deve acontecer. Pode não acontecer.</td></tr>
      </tbody></table></div>
    <div class="secao"><h3>Como escolhemos os concursos para você</h3>
      <p>Tiramos da lista o que exige escolaridade maior que a sua, fica em estado que você não marcou (se não aceita mudar), paga menos que o seu mínimo (quando o salário está na fonte), é militar sem você pedir, ou é de outra área (a não ser que o cargo seja o que você escreveu). O cartão mostra os motivos.</p>
      <p>Não mostramos "chance de passar": só faremos isso quando houver aprovações reais conferidas.</p></div>
    <div class="secao"><h3>Seus dados</h3>
      <p>Guardamos só o que você marcou (áreas, escolaridade, curso e cargo se escrever, estados, salário mínimo) e os concursos que acompanha, ${S.usuario ? 'na sua conta' : 'neste aparelho'}. A combinação é calculada aqui no seu aparelho; nada vai para a inteligência artificial nem para outras empresas. Para apagar: Editar perfil › Apagar meu perfil do alerta.</p></div>
    <button class="btn sec" onclick="alertaVoltar()">Voltar</button>`;
}

/* ---------- tela ---------- */
function telaAlerta(){
  const A = al();
  let corpo = '';
  if(A.vista === 'carregando') corpo = `<div class="ac-esqueleto" aria-busy="true"><p class="dim" id="acTit" tabindex="-1">Buscando concursos…</p>${'<div class="ac-card ac-fantasma"></div>'.repeat(3)}</div>`;
  else if(A.vista === 'erro') corpo = `<div class="erro" id="acTit" tabindex="-1"><b>${escHtml(A.erro)}</b></div><div class="fim-estudo"><button class="btn" onclick="abrirAlerta()">Tentar de novo</button></div>`;
  else if(A.vista === 'perfil1') corpo = vistaPerfil1();
  else if(A.vista === 'perfil2') corpo = vistaPerfil2();
  else if(A.vista === 'detalhe') corpo = vistaDetalhe();
  else if(A.vista === 'como') corpo = vistaComo();
  else corpo = vistaLista();
  return `<div class="app alerta">
    <div class="topo"><div class="ac-topo"><button class="btn link ac-voltar" onclick="alertaVoltar()" aria-label="Voltar">${ico('back')}Voltar</button>
      <div><h1>Alerta de concursos</h1><div class="sub">Concursos que combinam com você, de fontes oficiais, e avisos quando algo muda.</div></div></div>
      <div class="contagem">${chaveTeste()}</div></div>
    <section class="tela ac-corpo" key="${A.vista}">${corpo}</section>
  </div>`;
}

// Selo do menu: número de avisos não vistos. Carrega em segundo plano na
// primeira vez que o menu aparece (só com perfil feito há avisos).
function seloAlerta(){
  if(!al()._carga && window.SIPC && SIPC.radar){ carregarAlerta().then(() => { if(avisosAlerta().length) render(true); }); return ''; }
  const n = avisosAlerta().length;
  return n ? `<span class="menu-selo num" title="${n} ${n === 1 ? 'aviso' : 'avisos'}">${n}</span>` : '';
}
