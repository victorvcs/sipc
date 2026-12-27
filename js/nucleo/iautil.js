// Partes da IA que não dependem do Firebase (e por isso têm teste).

export const slug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 60);

// O mesmo tópico na mesma banca vira o mesmo documento: quem estuda depois
// lê o que já foi gerado em vez de gastar cota da IA de novo.
export const idConteudo = (banca, materia, topico) => `${slug(banca) || 'geral'}__${slug(materia)}__${slug(topico)}`;

// Gemini: o raciocínio interno sai do mesmo orçamento de maxOutputTokens e
// consome ~2x o tamanho da resposta; pedir o tamanho "nu" corta a resposta.
export const orcamento = maxTokens => Math.max(8000, (maxTokens || 2000) * 4);

// A camada gratuita responde 503 sem capacidade e 429 ao estourar a cota do
// minuto. Queda de rede e erro 5xx também passam sozinhos. Nada disso é erro
// de código, e repetir resolve.
export const erroTemporario = e => /\b(500|502|503|504|429)\b|overloaded|unavailable|resource.?exhausted|quota|deadline|failed to fetch|load failed|networkerror/i.test(String(e?.message));

// App Check recusou o navegador (reCAPTCHA): 403 "App attestation failed" e,
// depois dele, "throttled" por 24 h. Repetir ou recarregar não resolve, porque
// cada carga da página refaz a verificação e leva outro 403.
export function erroAppCheck(e) {
  const m = String((e?.causa || e)?.message ?? e ?? '');
  return /app.?check|attestation|throttl/i.test(m) || (/\b403\b/.test(m) && !/\b429\b/.test(m));
}

// Trava da página depois do bloqueio do App Check. O SDK guarda o bloqueio de
// 24 h na memória da página (ReCaptchaEnterpriseProvider._throttleData, conferido
// no firebase-app-check 12.17.1): cada nova chamada falharia na hora com
// "throttled" e entraria de novo no registro (v1.20.1: o Rodolfo teve 5 em 21 s).
// Com a trava, só o primeiro bloqueio é registrado; os seguintes devolvem o mesmo
// erro, marcado como já registrado, sem chamar a IA. Como o bloqueio fica só na
// memória, recarregar a página libera uma nova tentativa (contada na sessão).
export function criarTravaAppCheck({ aoBloquear = () => {} } = {}) {
  let primeiro = null;
  return {
    get travada() { return !!primeiro; },
    async rodar(tarefa) {
      if (primeiro) {
        const e = new Error(String((primeiro.causa || primeiro).message ?? primeiro));
        e.causa = primeiro.causa || primeiro; e.jaRegistrado = true; e.travaAppCheck = true;
        throw e;
      }
      try { return await tarefa(); }
      catch (e) { if (erroAppCheck(e)) { primeiro = e; aoBloquear(e); } throw e; }
    },
  };
}

// Bloqueios do App Check nesta aba (sessionStorage): no 1º, recarregar a página
// costuma resolver; do 2º em diante o problema é o navegador (VPN, bloqueador…).
const CHAVE_BLOQUEIOS = 'sipc::appcheck-bloqueios';
export function contarBloqueio(armazem) {
  let n = 0;
  try { n = (+armazem.getItem(CHAVE_BLOQUEIOS) || 0) + 1; armazem.setItem(CHAVE_BLOQUEIOS, String(n)); } catch (e) { n = 1; }
  return n;
}
export function bloqueiosNaSessao(armazem) {
  try { return +armazem.getItem(CHAVE_BLOQUEIOS) || 0; } catch (e) { return 0; }
}

// Para o Admin: o detalhe técnico do bloqueio em português curto.
// "[403] … Attempts allowed again after 23h:32m:09s (appCheck/throttled)" →
// "repetição bloqueada após um 403; libera em 23h32".
export function resumoBloqueio(d) {
  const s = String(d || '');
  const libera = s.match(/after\s+(?:(\d+)d:)?(\d+)h:(\d+)m/i);
  const quando = libera ? ` · libera em ${libera[1] ? libera[1] + 'd ' : ''}${libera[2]}h${libera[3]}` : '';
  if (/token is invalid/i.test(s)) return 'a IA recusou o token do App Check (o reCAPTCHA reprovou o navegador ao abrir a página)';
  if (/throttled due to previous|appCheck\/throttled/i.test(s)) return 'nova tentativa barrada pelo bloqueio anterior' + quando;
  if (/initial-throttle|\b403\b|attestation/i.test(s)) return 'o reCAPTCHA reprovou o navegador (403)' + quando;
  return s;
}

export const erroDeCota =e => e?.customErrorData?.status === 429 || /\b429\b|resource.?exhausted|quota/i.test(String(e?.message));

// Camada gratuita: limite de 5 chamadas para o projeto inteiro, numa janela
// curta (medido em 31/10/2026; ver DEBITO_TECNICO, item 1). Repetir em segundos só gasta a cota: espera o que a API pediu ou
// a janela de 1 minuto. Prazo maior que isso é o limite do dia: não adianta esperar.
const ESPERA_MAX_COTA = 90000;
export function esperaAntesDeRepetir(e, tentativa) {
  if (!erroDeCota(e)) return 1500 * tentativa;
  const detalhe = e?.customErrorData?.errorDetails?.find?.(d => d?.retryDelay)?.retryDelay;
  const m = String(detalhe || '').match(/([\d.]+)s/) || String(e?.message).match(/retry in ([\d.]+)\s*s/i);
  const espera = m ? Math.round(Number(m[1]) * 1000) + 1000 : 61000;
  return espera > ESPERA_MAX_COTA ? null : espera;
}

// O que vai para o registro de uso: o SDK põe a URL antes do status, e o corte
// por tamanho escondia justamente a causa.
export function resumoErro(e) {
  const c = e?.causa || e;
  const bruto = String(c?.message ?? c);
  const status = c?.customErrorData?.status || bruto.match(/\[(\d{3})\b/)?.[1];
  const msg = bruto.replace(/^AI:\s*/, '').replace(/Error fetching from \S+\s*(\[[^\]]*\]\s*)?/, '').split('\n')[0].trim();
  return ((status ? `[${status}] ` : '') + (c?.code ? c.code + ': ' : '') + msg).slice(0, 150);
}

// Repete o que passa sozinho. Cada modelo tem a própria cota gratuita: se um
// estourou, o próximo responde na hora; a espera só vem quando acabaram todos.
export async function comTentativas({ modelos, chamar, tentativas = 4, dormir = ms => new Promise(r => setTimeout(r, ms)) }) {
  let i = 0, ultimo = null, esperas = 0;
  for (let t = 1; t <= tentativas; t++) {
    try {
      return await chamar(modelos[i]);
    } catch (e) {
      const invalida = !!e.respostaInvalida;
      if (!erroTemporario(e) && !invalida) throw e;
      ultimo = new Error(invalida ? 'a IA devolveu uma resposta incompleta; tente de novo' : 'o serviço de IA está ocupado; tente de novo em instantes');
      ultimo.causa = e;
      if (t === tentativas) break;
      if (erroDeCota(e) && i < modelos.length - 1) { i++; continue; }
      const espera = esperaAntesDeRepetir(e, ++esperas);
      if (espera === null) break;
      await dormir(espera);
      if (erroDeCota(e)) i = 0;
    }
  }
  throw ultimo;
}

// Roda uma tarefa por vez: sem isto, abrir um tópico dispara conteúdo e
// questões juntos e o próprio aluno estoura a cota do minuto.
export function criarFila() {
  let ultima = Promise.resolve();
  return tarefa => {
    const vez = ultima.then(tarefa, tarefa);
    ultima = vez.catch(() => {});
    return vez;
  };
}

// Forma das questões para a saída estruturada do Gemini (responseSchema).
// O número de alternativas e de itens continua conferido em validarQuestoes.
const TXT = { type: 'string' };
const objeto = (props, opcionais = []) => ({ type: 'object', properties: props, required: Object.keys(props).filter(k => !opcionais.includes(k)) });
export function esquemaQuestoes(formato) {
  if (formato === 'certoErrado') {
    const item = objeto({ afirmacao: TXT, certo: { type: 'boolean' }, justificativa: TXT });
    return objeto({ blocos: { type: 'array', items: objeto({ base: TXT, comando: TXT, itens: { type: 'array', items: item } }) } });
  }
  return objeto({ questoes: { type: 'array', items: objeto({ enunciado: TXT, alternativas: { type: 'array', items: TXT }, correta: { type: 'integer' }, justificativa: TXT }) } });
}

// Aceita JSON puro ou cercado por texto/markdown. A resposta pode ser um objeto
// ou uma lista: a regra antiga pegava do primeiro "{" ao último "}" e, numa
// lista solta ([{...},{...}]), juntava os objetos num texto inválido (v1.19.2).
export function extrairJSON(txt) {
  const s = String(txt ?? '').replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
  try { return JSON.parse(s); } catch (e) { /* segue: tem texto em volta */ }
  const ini = s.search(/[{[]/);
  if (ini < 0) throw new Error('a IA respondeu sem JSON');
  // Fecha o primeiro objeto/lista no ponto certo, ignorando chaves dentro de textos.
  let nivel = 0, str = false, esc = false;
  for (let k = ini; k < s.length; k++) {
    const ch = s[k];
    if (str) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') str = false; continue; }
    if (ch === '"') str = true;
    else if (ch === '{' || ch === '[') nivel++;
    else if ((ch === '}' || ch === ']') && --nivel === 0) return JSON.parse(s.slice(ini, k + 1));
  }
  return JSON.parse(s.slice(ini)); // cortada no meio: o erro do JSON.parse diz onde
}

// O modelo "equilibra" o gabarito do jeito mais literal possível (A,B,C,D,E,A…).
// Embaralhar aqui tira o padrão sem depender do prompt. Recebe a questão já
// normalizada ({alts, c}); Certo/Errado não se embaralha.
export function embaralhar(q, aleatorio = Math.random) {
  if (q.ce) return q;
  const itens = q.alts.map((t, i) => ({ t, i, certa: i === q.c }));
  for (let i = itens.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [itens[i], itens[j]] = [itens[j], itens[i]];
  }
  // A IA cita letras na justificativa mesmo quando o prompt proíbe: troca
  // "alternativa B" pela letra que essa alternativa ganhou depois do embaralho.
  const L = 'ABCDE', novo = q.alts.map((_, i) => itens.findIndex(x => x.i === i));
  const just = String(q.just || '').replace(/\b(alternativas?|letras?|op[cç](?:ão|ões))\s+([A-E])\b|\(([A-E])\)/g, (m, pal, a, b) => {
    const l = a || b, n = novo[L.indexOf(l)];
    if (n === undefined || n < 0) return m;
    return pal ? `${pal} ${L[n]}` : `(${L[n]})`;
  });
  return { ...q, alts: itens.map(x => x.t), c: itens.findIndex(x => x.certa), just };
}
