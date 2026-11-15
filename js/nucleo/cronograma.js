// Datas do concurso (sem tela, por isso têm teste). Cada item é
// {evento, inicio, fim, manual}: fim só em período, manual para o que o aluno
// escreveu e a retificação não pode apagar.

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const dataValida = d => DATA.test(d || '') && !isNaN(new Date(d + 'T12:00:00').getTime());

// A IA às vezes devolve a data como está no edital (12/11/2026) em vez de 2026-11-12.
export function normalizarData(d) {
  const s = String(d ?? '').trim();
  const br = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  return br ? `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}` : s;
}

const fimDe = i => i.fim || i.inicio;
const ordem = (a, b) => a.inicio.localeCompare(b.inicio) || a.evento.localeCompare(b.evento);

export function validarCronograma(lista) {
  const vistos = new Set();
  return (Array.isArray(lista) ? lista : []).map(i => {
    const inicio = normalizarData(i?.inicio), fim = normalizarData(i?.fim);
    return {
      evento: String(i?.evento ?? '').trim().slice(0, 160),
      inicio,
      fim: dataValida(fim) && fim > inicio ? fim : '',
      manual: !!i?.manual,
    };
  }).filter(i => i.evento && dataValida(i.inicio)).filter(i => {
    const k = i.evento.toLowerCase() + i.inicio;
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  }).sort(ordem);
}

// Data da prova objetiva a partir do cronograma (v1.11.1). A leitura geral às
// vezes não traz a data (edital de Italva: o cronograma ficava fora do trecho
// enviado), e o app ficava com o padrão de 120 dias sem avisar. Eventos que
// só citam a prova (local, gabarito, resultado, recurso, títulos, TAF) não valem.
const EVENTO_PROVA = /\b(prova\s+(objetiva|escrita|de\s+conhecimentos)|aplica[cç][aã]o\s+d[ao]s?\s+provas?|realiza[cç][aã]o\s+d[ao]s?\s+provas?|data\s+da\s+prova|provas?\s+objetivas?)\b/i;
const NAO_E_A_PROVA = /local|consulta|gabarito|resultado|recurso|t[ií]tulos|aptid[aã]o|taf|vista|cart[aã]o|confirma[cç][aã]o|convoca|divulga|publica|inscri/i;
export function dataDaProva(cronograma) {
  const c = validarCronograma(cronograma).filter(i => !i.manual && EVENTO_PROVA.test(i.evento) && !NAO_E_A_PROVA.test(i.evento));
  return c.length ? c[0].inicio : '';
}

// Retificação: as datas novas da IA substituem as antigas; as do aluno ficam.
export const atualizarCronograma = (atual, novas) =>
  validarCronograma([...validarCronograma(novas).map(i => ({ ...i, manual: false })), ...(atual || []).filter(i => i.manual)]);

const DATA_NO_TEXTO = /\b\d{1,2}[/.]\d{1,2}(?:[/.]\d{2,4})?\b|\b\d{1,2}º? de (?:janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/gi;

// Edital longo não cabe inteiro na IA: fica só o começo, que costuma dizer o ano,
// e a vizinhança de cada data. Um edital sem nenhuma data devolve ''.
export function trechoDeDatas(texto, max = 40000, vizinhanca = 140) {
  const t = String(texto ?? ''), faixas = [];
  for (const m of t.matchAll(DATA_NO_TEXTO)) {
    const de = Math.max(0, m.index - vizinhanca), ate = Math.min(t.length, m.index + m[0].length + vizinhanca);
    const ultima = faixas.at(-1);
    if (ultima && de <= ultima[1]) ultima[1] = ate; else faixas.push([de, ate]);
  }
  if (!faixas.length) return '';
  return (t.slice(0, 600) + '\n…\n' + faixas.map(([a, b]) => t.slice(a, b)).join('\n…\n')).slice(0, max);
}

// Edital, cronograma e retificação em arquivos separados: cada um ganha sua parte
// do espaço, com o próprio começo (que costuma dizer o ano), numa chamada só.
export function juntarTrechos(textos, max = 40000) {
  const lista = (textos || []).map(t => String(t ?? '')).filter(t => t.trim());
  if (!lista.length) return '';
  const cada = Math.floor(max / lista.length);
  return lista.map(t => trechoDeDatas(t, cada)).filter(Boolean)
    .map((t, k) => `=== ARQUIVO ${k + 1} ===\n${t}`).join('\n\n').slice(0, max);
}

export const proximasDatas =(lista, hoje) => (lista || []).filter(i => fimDe(i) >= hoje);

const diasAte = (de, ate) => Math.round((new Date(ate + 'T12:00:00') - new Date(de + 'T12:00:00')) / 86400000);

// Quanto falta para o aluno agir: período aberto conta até o último dia.
export function faltam(item, hoje) {
  if (item.inicio > hoje) return diasAte(hoje, item.inicio);
  return item.fim && item.fim >= hoje ? diasAte(hoje, item.fim) : diasAte(hoje, item.inicio);
}

export const datasUrgentes = (lista, hoje, janela = 7) =>
  proximasDatas(lista, hoje).filter(i => faltam(i, hoje) <= janela);

// A agenda do Google trata o fim de evento de dia inteiro como exclusivo.
const diaSeguinte = d => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + 1); return x.toISOString().slice(0, 10); };

export function linkAgenda(item, prova = '') {
  const so = d => d.replace(/-/g, '');
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: prova ? `${item.evento} · ${prova}` : item.evento,
    dates: `${so(item.inicio)}/${so(diaSeguinte(fimDe(item)))}`,
    details: detalhe(item),
  });
  return 'https://calendar.google.com/calendar/render?' + p.toString();
}

const DETALHE_EDITAL = 'Data prevista no edital, identificada pelo SIPC. A data que vale é a do edital e das retificações oficiais: confira sempre.';
const DETALHE_ALUNO = 'Data que você adicionou no SIPC.';
const detalhe = i => i.manual ? DETALHE_ALUNO : DETALHE_EDITAL;
const titulo =(item, prova) => prova ? `${item.evento} · ${prova}` : item.evento;

// Outlook (conta pessoal): o fim de dia inteiro também é exclusivo.
export function linkOutlook(item, prova = '') {
  const p = new URLSearchParams({
    path: '/calendar/action/compose', rru: 'addevent', allday: 'true',
    subject: titulo(item, prova), startdt: item.inicio, enddt: diaSeguinte(fimDe(item)), body: detalhe(item),
  });
  return 'https://outlook.live.com/calendar/0/deeplink/compose?' + p.toString();
}

// Retificação: dois dias antes de uma data do edital, conferir se o edital mudou.
// As datas que o próprio aluno escreveu não vêm do edital, então ficam de fora.
export const DIAS_RETIFICACAO = 2;
export const conferirRetificacao = (lista, hoje) =>
  (lista || []).filter(i => !i.manual && i.inicio > hoje && diasAte(hoje, i.inicio) <= DIAS_RETIFICACAO);

// Arquivo de calendário (.ics) para qualquer agenda: Outlook, Apple, celular.
// Cada data leva um alarme no dia anterior e, nas do edital, outro dois dias antes
// para conferir a retificação. A agenda do aluno avisa mesmo com o SIPC fechado.
const escIcs = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// Linha de no máximo 75 bytes; as seguintes começam com espaço (acentos ocupam 2 bytes).
const bytesDe = c => new TextEncoder().encode(c).length;
function dobrar(l) {
  const partes = []; let atual = '', n = 0;
  for (const c of l) {
    const b = bytesDe(c);
    if (n + b > 75) { partes.push(atual); atual = ' '; n = 1; }
    atual += c; n += b;
  }
  partes.push(atual);
  return partes.join('\r\n');
}
const alarme = (gatilho, texto) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:' + gatilho, 'DESCRIPTION:' + escIcs(texto), 'END:VALARM'];

export function gerarIcs(lista, prova = '', agora = new Date()) {
  const so = d => d.replace(/-/g, '');
  const carimbo = agora.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SIPC//Cronograma//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const i of validarCronograma(lista)) {
    const t = titulo(i, prova);
    linhas.push('BEGIN:VEVENT',
      'UID:' + so(i.inicio) + '-' + escIcs(i.evento.toLowerCase().replace(/[^a-z0-9]+/g, '-')).slice(0, 60) + '@sipc',
      'DTSTAMP:' + carimbo, 'DTSTART;VALUE=DATE:' + so(i.inicio), 'DTEND;VALUE=DATE:' + so(diaSeguinte(fimDe(i))),
      'SUMMARY:' + escIcs(t), 'DESCRIPTION:' + escIcs(detalhe(i)),
      ...alarme('-PT15H', t + ' é amanhã.'),
      ...(i.manual ? [] : alarme('-P1DT15H', 'Confira se saiu retificação do edital antes de: ' + t)),
      'END:VEVENT');
  }
  linhas.push('END:VCALENDAR');
  return linhas.map(dobrar).join('\r\n') + '\r\n';
}
