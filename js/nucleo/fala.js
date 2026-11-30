// Ouvir o conteúdo (v1.13): transforma a teoria, as questões e a revisão em
// trechos curtos para a voz do aparelho (Web Speech API). Sem navegador aqui,
// para dar para testar: quem toca é js/audio.js.
//
// Trechos curtos porque o Chrome corta falas longas (cerca de 15 s) e porque
// "pausar" é parar e voltar do trecho atual, o que funciona em todo aparelho.

export const VELOCIDADES = [0.75, 1, 1.25, 1.5, 1.75, 2];
export const MAX_TRECHO = 220;

const ENTIDADES = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'" };

// Siglas e abreviações comuns em concurso, ditas por extenso.
const POR_EXTENSO = [
  [/\bCF\/88\b/g, 'Constituição Federal de 1988'],
  [/\bCRFB\/88\b/g, 'Constituição Federal de 1988'],
  [/\barts?\.\s*(?=\d)/gi, m => /s\./i.test(m) ? 'artigos ' : 'artigo '],
  [/§§\s*/g, 'parágrafos '],
  [/§\s*/g, 'parágrafo '],
  [/\binc\.\s*/gi, 'inciso '],
  [/\bal\.\s*/gi, 'alínea '],
  [/\bn[ºo°]\s*(?=\d)/gi, 'número '],
  [/\bp\.\s*ex\./gi, 'por exemplo'],
  [/\bex\.:?\s*/gi, 'exemplo: '],
  [/\bobs\.:?\s*/gi, 'observação: '],
  [/\betc\./gi, 'etcétera'],
  [/(\d)º\b/g, '$1º'],
];

export function porExtenso(texto) {
  return POR_EXTENSO.reduce((t, [re, por]) => t.replace(re, por), String(texto || ''));
}

// HTML do conteúdo (resumo de 5 minutos, história) vira texto falado: cada
// bloco termina em pausa, e a tabela é lida linha a linha ("coluna: valor").
export function htmlParaTexto(html) {
  let s = String(html || '');
  s = s.replace(/<table[\s\S]*?<\/table>/gi, tabelaParaTexto);
  s = s.replace(/<(br|\/p|\/h[1-6]|\/li|\/div|\/tr|\/dt|\/dd|\/blockquote)\b[^>]*>/gi, '. ');
  s = s.replace(/<[^>]+>/g, ' ');
  s = s.replace(/&[a-z#0-9]+;/gi, e => ENTIDADES[e.toLowerCase()] ?? ' ');
  return arrumar(s);
}

function celulas(linha) {
  return [...linha.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(m => arrumar(m[1].replace(/<[^>]+>/g, ' ')));
}
function tabelaParaTexto(tabela) {
  const linhas = [...tabela.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(m => celulas(m[1])).filter(l => l.length);
  if (!linhas.length) return ' ';
  const [cab, ...resto] = linhas;
  if (!resto.length) return '. ' + cab.join(', ') + '. ';
  return '. Tabela. ' + resto.map(l => l.map((c, i) => cab[i] && cab[i] !== c ? `${cab[i]}: ${c}` : c).join('; ')).join('. ') + '. ';
}

function arrumar(s) {
  return String(s)
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/([.!?:;])(\s*\.)+/g, '$1')
    .replace(/^[\s.]+/, '')
    .trim();
}

// Divide em frases e, se ainda ficar longo, em pedaços pelas vírgulas e depois
// pelas palavras, sem passar de `max` caracteres.
export function frases(texto, max = MAX_TRECHO) {
  // "1. Elementos" é título numerado, não fim de frase.
  const limpo = arrumar(porExtenso(texto)).replace(/(^|[\s.:])(\d{1,2})\.\s+(?=\p{Lu})/gu, '$1$2, ');
  if (!limpo) return [];
  // Fim de frase só com espaço depois: "8.112" e "R$ 1.234,56" ficam inteiros.
  const partes = limpo.split(/(?<=[.!?…]["”')\]]*)\s+/);
  const saida = [];
  for (const p of partes.map(x => x.trim()).filter(Boolean)) {
    if (p.length <= max) { saida.push(p); continue; }
    let atual = '';
    for (const pedaco of p.split(/(?<=[,;:])\s+/)) {
      for (const palavra of pedaco.length > max ? pedaco.split(' ') : [pedaco]) {
        const junto = atual ? atual + ' ' + palavra : palavra;
        if (junto.length > max && atual) { saida.push(atual); atual = palavra; }
        else atual = junto;
      }
    }
    if (atual) saida.push(atual);
  }
  return saida.filter(f => /[\p{L}\p{N}]/u.test(f));
}

// Cada trecho: { secao, texto }. `secao` é o título da parte da tela, para o
// player mostrar onde está e para pular de seção.
function juntar(secoes) {
  const trechos = [];
  for (const { titulo, textos } of secoes) {
    const corpo = textos.flatMap(t => frases(t));
    if (!corpo.length) continue;
    trechos.push({ secao: titulo, texto: titulo + '.' });
    for (const texto of corpo) trechos.push({ secao: titulo, texto });
  }
  return trechos;
}

export function roteiroTeoria(C) {
  if (!C) return [];
  const resumo1 = (C.resumo1 || []).map(([t, itens]) => `${t}: ${(Array.isArray(itens) ? itens : [itens]).join(', ')}.`);
  return juntar([
    { titulo: 'Pergunta do tópico', textos: [C.pergunta || ''] },
    { titulo: 'Storytelling', textos: [htmlParaTexto(C.historia)] },
    { titulo: 'Resumo em 1 minuto', textos: resumo1 },
    { titulo: 'Resumo em 5 minutos', textos: [htmlParaTexto(C.resumo5)] },
    { titulo: 'Analogias', textos: (C.analogias || []).map(htmlParaTexto) },
  ]);
}

// Questões: enunciado e alternativas. O gabarito e o comentário só entram
// depois da correção, para o áudio nunca entregar a resposta.
export function roteiroQuestoes(L, corrigido = false) {
  const letras = 'ABCDE';
  return juntar((L || []).map((q, k) => {
    const textos = [];
    if (q.ce && q.base && (k === 0 || L[k - 1].base !== q.base)) textos.push('Texto-base: ' + q.base, q.comando || 'Julgue os itens a seguir.');
    textos.push(String(q.enun || '').replace(/^>\s?/gm, ''));
    if (q.ce) textos.push('Certo ou errado?');
    else (q.alts || []).forEach((a, j) => textos.push(`Alternativa ${letras[j]}: ${a}`));
    if (corrigido && q.c != null) {
      textos.push(q.ce ? `Gabarito: ${q.alts?.[q.c] || ''}.` : `Gabarito: letra ${letras[q.c]}.`);
      if (q.just) textos.push(q.just);
    }
    return { titulo: `Questão ${k + 1}`, textos };
  }));
}

// Revisão: o checklist e as perguntas dos flashcards (as respostas ficam para
// o aluno virar o cartão).
export function roteiroRevisao(C) {
  if (!C) return [];
  return juntar([
    { titulo: 'Checklist', textos: C.checklist || [] },
    { titulo: 'Flashcards: responda de cabeça', textos: (C.flashcards || []).map(([q]) => q) },
  ]);
}

// Índice do primeiro trecho da seção seguinte ou anterior.
export function inicioDaSecao(trechos, i, direcao) {
  const atual = trechos[i]?.secao;
  if (direcao > 0) {
    for (let j = i + 1; j < trechos.length; j++) if (trechos[j].secao !== atual) return j;
    return trechos.length;
  }
  let j = i;
  while (j > 0 && trechos[j - 1].secao === atual) j--;
  if (j < i - 1 || j === 0) return j; // já no meio da seção: volta ao começo dela
  const anterior = trechos[j - 1].secao;
  while (j > 0 && trechos[j - 1].secao === anterior) j--;
  return j;
}

// Vozes em português do Brasil: a qualidade vem antes do gênero. As antigas do
// Windows (Maria, Daniel) soam robotizadas; as "Natural" do Edge, a do Google
// no Chrome e as aprimoradas do iPhone e do Android soam como gente.
const FEMININAS = /francisca|thalita|luciana|maria|vit[óo]ria|leila|yara|brenda|giovanna|let[íi]cia|manuela|elza|fernanda|camila|raquel|joana|google portugu[êe]s|female|feminina/i;
const NEURAIS = /natural|neural|online/i;
const BOAS = /google|premium|enhanced|aprimorad|siri/i;

export function qualidadeDaVoz(v) {
  const nome = v?.name || '';
  if (NEURAIS.test(nome)) return 3;
  if (BOAS.test(nome)) return 2;
  if (/^microsoft /i.test(nome)) return 0; // vozes antigas do Windows
  return 1;
}
export const vozRobotizada = v => !!v && qualidadeDaVoz(v) === 0;

export function vozesPtBr(vozes) {
  const br = (vozes || []).filter(v => /^pt[-_]br$/i.test(v.lang || ''));
  const nota = v => qualidadeDaVoz(v) * 10 + (FEMININAS.test(v.name) ? 1 : 0);
  return br.map((v, i) => ({ v, i, n: nota(v) })).sort((a, b) => b.n - a.n || a.i - b.i).map(x => x.v);
}

// Matéria de idioma (inglês, espanhol): a voz multilíngue lê as frases na
// outra língua com a pronúncia certa, sem trocar de voz no meio.
export const materiaDeIdioma = mat => /ingl[eê]s|inglesa|english|espanhol|espanhola|spanish|franc[eê]s|francesa|l[íi]ngua estrangeira/i.test(String(mat || ''));
export const vozMultilingue = v => /multil[íi]ngue|multilingual/i.test(v?.name || '');

export function escolherVoz(vozes, nomeSalvo, { idioma = false } = {}) {
  const lista = vozesPtBr(vozes);
  const salva = lista.find(v => v.name === nomeSalvo);
  if (salva) return salva;
  if (idioma) { const multi = lista.find(vozMultilingue); if (multi) return multi; }
  return lista[0] || (vozes || []).find(v => /^pt/i.test(v.lang || '')) || null;
}

// A melhor voz grátis no computador são as "Natural" do Edge: fora dele, vale avisar.
export const vozNatural = v => qualidadeDaVoz(v) === 3;

// Nome curto para o seletor ("Microsoft Francisca Online (Natural) - Portuguese (Brazil)" → "Francisca").
export function nomeDaVoz(v) {
  const nome = String(v?.name || '')
    .replace(/\s*[-–(].*$/, '')
    .replace(/^(Microsoft|Google|Apple)\s+/i, '')
    .replace(/\s+Online$/i, '')
    .trim();
  if (!nome || /portugu/i.test(nome)) return /google/i.test(v?.name || '') ? 'Google' : 'Voz do aparelho';
  return nome;
}

export function proximaVelocidade(atual) {
  const i = VELOCIDADES.indexOf(atual);
  return VELOCIDADES[(i + 1) % VELOCIDADES.length] ?? 1;
}
export const velocidadeTxt = v => String(v).replace('.', ',') + '×';
