/* ------------------------- ouvir o conteúdo (v1.13) -------------------------
   Lê em voz alta a teoria, as questões e a revisão com as vozes do navegador
   (Web Speech API): grátis e sem limite. As vozes do aparelho rodam nele; as
   melhores (Google no Chrome, "Natural" no Edge) são do serviço de voz do
   navegador, que recebe o texto lido. Só o conteúdo do tópico é lido, nunca
   dado pessoal do aluno.
   O texto falado sai de js/nucleo/fala.js (SIPC.fala).

   A barra fica fora do #app, como o cronômetro de foco, para o render não
   apagar o player. "Pausar" é parar e voltar do trecho atual: o pause() do
   navegador falha em vários celulares.

   Fica guardado só neste aparelho (localStorage): velocidade, voz escolhida e
   onde parou em cada parte de cada tópico. Nada vai para o banco.

   Para trocar pela voz por IA no futuro: só falar() muda (tocar um áudio
   gerado em vez do SpeechSynthesisUtterance); o roteiro e a barra continuam.
   Script comum, carregado depois do app.js. */
const OUVIR_PREF = 'sipc::ouvir', OUVIR_POS = 'sipc::ouvir::pos', OUVIR_MAX_POS = 40;
let OUV = null;          // { chave, parte, trechos, i, tocando, secaoMarcada }
let ouvirToken = 0;      // troca a cada fala: callbacks de falas antigas são ignorados
let ouvirVozes = [];

const ouvirSuportado = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
const lerJSON = (k, padrao) => { try{ return JSON.parse(localStorage.getItem(k)) || padrao; }catch(e){ return padrao; } };
const gravarJSON = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
const ouvirPref = () => ({ vel: 1, voz: null, ...lerJSON(OUVIR_PREF, {}) });
const ouvirChave = () => S.estudo ? S.estudo.chave + '#' + S.estudo.parte : null;

function carregarVozes(){ if(ouvirSuportado()) ouvirVozes = speechSynthesis.getVoices() || []; }
if(ouvirSuportado()){
  carregarVozes();
  // No Chrome as vozes chegam depois do carregamento da página.
  speechSynthesis.addEventListener ? speechSynthesis.addEventListener('voiceschanged', () => { carregarVozes(); desenharOuvir(); })
                                   : (speechSynthesis.onvoiceschanged = () => { carregarVozes(); desenharOuvir(); });
}

// Roteiro da parte aberta. Mapa visual não tem leitura (é a parte de olhar).
function roteiroDaParte(){
  const E = S.estudo; if(!E) return [];
  const C = (conteudoDe(E) || {}).C;
  if(E.parte === 'teoria') return SIPC.fala.roteiroTeoria(C);
  if(E.parte === 'questoes') return E.questoes ? SIPC.fala.roteiroQuestoes(E.questoes, E.corrigido) : [];
  if(E.parte === 'revisao') return SIPC.fala.roteiroRevisao(C);
  return [];
}

// Botão no cabeçalho do tópico (vistaEstudo chama).
function botaoOuvir(){
  if(!S.estudo || S.estudo.parte === 'mapa') return '';
  if(!ouvirSuportado()) return `<p class="dim ouvir-sem">Este navegador não lê o texto em voz alta. No Chrome, no Edge ou no Safari atualizados, aparece o botão Ouvir.</p>`;
  if(!roteiroDaParte().length) return '';
  const aqui = OUV && OUV.chave === ouvirChave();
  return `<button class="btn sec ouvir-btn ${aqui && OUV.tocando ? 'on' : ''}" onclick="${aqui ? 'alternarOuvir()' : 'ouvirIniciar()'}" aria-pressed="${!!(aqui && OUV.tocando)}">
    ${aqui && OUV.tocando ? ICO_OUV.pausa + ' Pausar a leitura' : ICO_OUV.som + (aqui ? ' Continuar ouvindo' : ' Ouvir')}</button>`;
}

function ouvirIniciar(){
  const trechos = roteiroDaParte(); if(!trechos.length) return;
  const chave = ouvirChave(), pos = lerJSON(OUVIR_POS, {})[chave];
  OUV = { chave, parte: S.estudo.parte, trechos, i: pos > 0 && pos < trechos.length ? pos : 0, tocando: false, secaoMarcada: null };
  ev('ouvir', NOME_PARTE[S.estudo.parte] + (OUV.i ? ' · continuou' : ''));
  falar(OUV.i);
}

function falar(i){
  if(!OUV) return;
  speechSynthesis.cancel();
  const token = ++ouvirToken;
  if(i >= OUV.trechos.length){ OUV.i = 0; OUV.tocando = false; guardarPosOuvir(0); ev('ouvir-fim', NOME_PARTE[OUV.parte]); desenharOuvir(); return; }
  OUV.i = Math.max(0, i); OUV.tocando = true;
  const pref = ouvirPref(), u = new SpeechSynthesisUtterance(OUV.trechos[OUV.i].texto);
  const voz = vozDoTopico(pref);
  if(voz) u.voice = voz;
  u.lang = voz ? voz.lang : 'pt-BR';
  u.rate = pref.vel;
  u.onend = () => { if(token === ouvirToken && OUV && OUV.tocando){ guardarPosOuvir(OUV.i + 1); falar(OUV.i + 1); } };
  u.onerror = e => {
    if(token !== ouvirToken || /interrupted|canceled/.test(e.error)) return;
    OUV.tocando = false; desenharOuvir();
    avisar(e.error === 'not-allowed' ? 'O navegador bloqueou a leitura em voz alta. Toque em Continuar para liberar.' : 'A leitura em voz alta parou (' + e.error + '). Toque em Continuar.');
  };
  speechSynthesis.speak(u);
  desenharOuvir();
}

// Em matéria de idioma, a voz multilíngue (Thalita, no Edge) lê o inglês certo.
const vozDoTopico = pref => SIPC.fala.escolherVoz(ouvirVozes, pref.voz, { idioma: !!(S.estudo && SIPC.fala.materiaDeIdioma(S.estudo.mat)) });
const noCelular = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 900);

function guardarPosOuvir(i){
  if(!OUV) return;
  const p = lerJSON(OUVIR_POS, {});
  delete p[OUV.chave];
  if(i > 0 && i < OUV.trechos.length) p[OUV.chave] = i;
  const ch = Object.keys(p); if(ch.length > OUVIR_MAX_POS) ch.slice(0, ch.length - OUVIR_MAX_POS).forEach(k => delete p[k]);
  gravarJSON(OUVIR_POS, p);
}

function alternarOuvir(){
  if(!OUV) return ouvirIniciar();
  if(OUV.tocando){ OUV.tocando = false; ouvirToken++; speechSynthesis.cancel(); guardarPosOuvir(OUV.i); desenharOuvir(); }
  else falar(OUV.i);
}
function pularSecaoOuvir(direcao){
  if(!OUV) return;
  const j = SIPC.fala.inicioDaSecao(OUV.trechos, OUV.i, direcao);
  if(j >= OUV.trechos.length) return falar(j);
  if(OUV.tocando) falar(j); else { OUV.i = j; guardarPosOuvir(j); desenharOuvir(); }
}
function velocidadeOuvir(){
  const p = ouvirPref(); p.vel = SIPC.fala.proximaVelocidade(p.vel); gravarJSON(OUVIR_PREF, p);
  if(OUV && OUV.tocando) falar(OUV.i); else desenharOuvir();
}
function vozOuvir(nome){
  const p = ouvirPref(); p.voz = nome; gravarJSON(OUVIR_PREF, p);
  if(OUV && OUV.tocando) falar(OUV.i); else desenharOuvir();
}
function pararOuvir(){
  if(!OUV) return;
  ouvirToken++; speechSynthesis.cancel(); guardarPosOuvir(OUV.i);
  OUV = null; marcarSecaoOuvida(); desenharOuvir();
}
// Atualiza só o botão do cabeçalho: um render inteiro a cada frase
// reiniciaria o vídeo aberto e mexeria na rolagem.
function atualizarBotaoOuvir(){
  const b = document.querySelector('#app .ouvir-btn');
  if(b) b.outerHTML = botaoOuvir();
}

const ICO_OUV = {
  som: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  play: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/></svg>',
  pausa: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5v14M15.5 5v14"/></svg>',
  ant: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M18 6l-9 6 9 6z"/></svg>',
  prox: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M6 6l9 6-9 6z"/></svg>',
  x: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

function desenharOuvir(){
  const el = document.getElementById('ouvirBarra'); if(!el) return;
  el.hidden = !OUV;
  document.body.classList.toggle('com-ouvir', !!OUV);
  atualizarBotaoOuvir();
  if(!OUV) { el.innerHTML = ''; return; }
  const p = ouvirPref(), t = OUV.trechos[Math.min(OUV.i, OUV.trechos.length - 1)];
  const vozes = SIPC.fala.vozesPtBr(ouvirVozes), atual = vozDoTopico(p);
  const pct = Math.round(OUV.i / OUV.trechos.length * 100);
  el.innerHTML = `<div class="ouvir-topo">
      <span class="ouvir-onde" role="status">${OUV.tocando ? 'Lendo' : 'Pausado em'} <b>${escHtml(t.secao)}</b></span>
      <span class="ouvir-pct num dim">${pct}%</span>
      <button class="ouvir-b fraco" onclick="pararOuvir()" aria-label="Fechar a leitura">${ICO_OUV.x}</button>
    </div>
    <div class="ouvir-trilho" aria-hidden="true"><i style="width:${pct}%"></i></div>
    <div class="ouvir-ctrl">
      <button class="ouvir-b" onclick="pularSecaoOuvir(-1)" aria-label="Voltar uma seção">${ICO_OUV.ant}</button>
      <button class="ouvir-b principal" onclick="alternarOuvir()" aria-label="${OUV.tocando ? 'Pausar' : 'Continuar'}">${OUV.tocando ? ICO_OUV.pausa : ICO_OUV.play}</button>
      <button class="ouvir-b" onclick="pularSecaoOuvir(1)" aria-label="Pular para a próxima seção">${ICO_OUV.prox}</button>
      <button class="ouvir-b vel num" onclick="velocidadeOuvir()" aria-label="Velocidade ${SIPC.fala.velocidadeTxt(p.vel)}. Tocar para mudar">${SIPC.fala.velocidadeTxt(p.vel)}</button>
      ${vozes.length > 1 ? `<label class="ouvir-voz"><select onchange="vozOuvir(this.value)" aria-label="Voz da leitura">${vozes.map(v => `<option value="${escHtml(v.name)}" ${atual && v.name === atual.name ? 'selected' : ''}>${escHtml(SIPC.fala.nomeDaVoz(v))}${SIPC.fala.vozRobotizada(v) ? ' (robotizada)' : ''}</option>`).join('')}</select></label>` : ''}
    </div>
    ${dicaVoz(atual, vozes)}`;
  marcarSecaoOuvida();
}

// As vozes mais naturais e gratuitas no computador são as "Natural" do
// Microsoft Edge (Francisca, Thalita, Antônio). No celular a voz do aparelho
// já é boa, então a dica só aparece no computador.
function dicaVoz(atual, vozes){
  if(SIPC.fala.vozNatural(atual)) return '';
  if(SIPC.fala.vozRobotizada(atual) && vozes.some(v => !SIPC.fala.vozRobotizada(v))) return '<p class="ouvir-dica">Esta voz soa robotizada. Troque por outra na lista acima.</p>';
  if(noCelular()) return SIPC.fala.vozRobotizada(atual) ? '<p class="ouvir-dica">Este navegador só tem vozes robotizadas. Experimente abrir o SIPC no navegador padrão do celular.</p>' : '';
  return '<p class="ouvir-dica">Quer uma voz mais natural? Abra o SIPC no <b>Microsoft Edge</b>: as vozes Francisca e Thalita soam como gente.</p>';
}

// Destaca na tela a seção que está sendo lida e rola até ela quando muda.
function marcarSecaoOuvida(){
  document.querySelectorAll('.ouvindo').forEach(x => x.classList.remove('ouvindo'));
  if(!OUV || !S.estudo || OUV.chave !== ouvirChave()) return;
  const secao = OUV.trechos[Math.min(OUV.i, OUV.trechos.length - 1)].secao;
  let alvo = null;
  const q = /^Questão (\d+)$/.exec(secao);
  if(q) alvo = document.querySelectorAll('#app .q-item')[q[1] - 1];
  else if(secao === 'Pergunta do tópico') alvo = document.querySelector('#app .leitor .lead');
  else alvo = [...document.querySelectorAll('#app .secao')].find(s => { const h = s.querySelector('h2'); return h && h.textContent.trim().startsWith(secao.split(':')[0]); });
  if(!alvo) return;
  alvo.classList.add('ouvindo');
  if(OUV.secaoMarcada !== secao){
    OUV.secaoMarcada = secao;
    if(OUV.tocando) alvo.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}

// O render chama: saiu do tópico ou trocou de parte, a leitura para; as
// questões corrigidas mudam o roteiro (entra o gabarito), então ele é refeito.
function ouvirAoRenderizar(){
  if(!OUV) return;
  if(!S.estudo || S.tela !== 'app' || OUV.chave !== ouvirChave()){ pararOuvir(); return; }
  if(OUV.parte === 'questoes'){
    const novo = roteiroDaParte();
    if(novo.length !== OUV.trechos.length) OUV.trechos = novo;
  }
  marcarSecaoOuvida();
}
