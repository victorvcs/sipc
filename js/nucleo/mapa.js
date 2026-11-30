// Mapa visual animado (v1.18): cada ramo ganha uma cor e um ícone que diz o
// papel dele no tópico (conceito, regra, prazo, exceção...). Tudo gratuito e
// local: ícones desenhados aqui, no estilo Lucide (licença ISC), sem chamar
// nenhum serviço. Regras puras, testadas em tests/mapa.test.js.

// Ícones de traço, 24x24. Cada um é uma lista de caminhos SVG.
export const ICONES = {
  conceito:   ['M9 18h6', 'M10 22h4', 'M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z'],
  regra:      ['M12 3v18', 'M5 21h14', 'M3 7h18', 'M6 7l-3 7a3 3 0 0 0 6 0z', 'M18 7l-3 7a3 3 0 0 0 6 0z'],
  prazo:      ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
  excecao:    ['M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', 'M12 9v4', 'M12 17h.01'],
  tipos:      ['M12 2 2 7l10 5 10-5z', 'M2 17l10 5 10-5', 'M2 12l10 5 10-5'],
  requisitos: ['M9 11l3 3L22 4', 'M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'],
  quem:       ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M22 21v-2a4 4 0 0 0-3-3.9', 'M16 3.1a4 4 0 0 1 0 7.8'],
  etapas:     ['M3 17h4v4H3z', 'M10 10h4v11h-4z', 'M17 3h4v18h-4z'],
  efeitos:    ['M5 12h14', 'M12 5l7 7-7 7'],
  calculo:    ['M4 2h16v20H4z', 'M8 6h8', 'M8 11h.01', 'M12 11h.01', 'M16 11h.01', 'M8 15h.01', 'M12 15h.01', 'M16 15h.01', 'M8 19h8'],
  exemplo:    ['M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z'],
  dica:       ['M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.9.7 3 3 0 0 1-2-4 3 3 0 0 1 .3-5.2 2.5 2.5 0 0 1 1.3-4.6A2.5 2.5 0 0 1 9.5 2z', 'M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.9.7 3 3 0 0 0 2-4 3 3 0 0 0-.3-5.2 2.5 2.5 0 0 0-1.3-4.6A2.5 2.5 0 0 0 14.5 2z'],
  ponto:      ['M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
};

const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Palavras do rótulo do ramo → ícone. A primeira regra que bate vence, então
// as mais específicas (exceção, prazo) vêm antes das genéricas (tipos).
const REGRAS = [
  ['excecao',    /\b(excec|ressalv|pegadinha|cuidado|atencao|nao confund|vedac|proib|nulidade|nulo|invalid)/],
  ['prazo',      /\b(prazo|tempo|data|quando|periodo|vigencia|prescri|decadenc|dias?\b|anos?\b|cronolog)/],
  ['calculo',    /\b(calcul|formula|conta|porcentag|percentu|juros|taxa|indice|razao|proporc)/],
  ['requisitos', /\b(requisit|condic|pressupost|criterio|elementos?|exigenc|checklist)/],
  ['quem',       /\b(quem|sujeit|competen|autoridad|orgao|agente|partes?\b|titular|legitim)/],
  ['etapas',     /\b(etapa|fase|procedimento|processo|passo|ordem|fluxo|rito|tramit)/],
  ['efeitos',    /\b(efeito|consequenc|resultado|impacto|sancao|penalidad|responsabilid)/],
  ['regra',      /\b(regra|lei|norma|principio|fundamento|base legal|artigo|dispositivo|previsao)/],
  ['tipos',      /\b(tipo|especie|classific|modalidad|categori|formas?\b|espec)/],
  ['exemplo',    /\b(exemplo|caso|aplicac|na pratica|situac|jurisprud|sumula)/],
  ['dica',       /\b(dica|memoriz|macete|mnemon|resumo|lembr|cola)/],
  ['conceito',   /\b(conceito|atribut|definic|o que e|nocao|ideia|caracteristic|natureza|significado)/],
];
export function iconeDoRamo(rotulo) {
  const t = norm(rotulo);
  for (const [ic, re] of REGRAS) if (re.test(t)) return ic;
  return 'ponto';
}

// Seis cores com contraste para texto branco (4,5:1 ou mais); repetem depois do sexto ramo.
export const CORES = ['#0058b0', '#1a7a48', '#7a3fc2', '#b0480c', '#a8285f', '#0d7078'];
export const corDoRamo = k => CORES[((k % CORES.length) + CORES.length) % CORES.length];

// O SVG do ícone, já posicionado (x, y = canto superior esquerdo; tam = lado).
export function svgIcone(nome, x, y, tam = 18, classe = 'm-ico') {
  const caminhos = ICONES[nome] || ICONES.ponto, e = tam / 24;
  return `<g class="${classe}" transform="translate(${x} ${y}) scale(${e})">${caminhos.map(d => `<path d="${d}" pathLength="1"/>`).join('')}</g>`;
}

// Roteiro do "apresentar ramo a ramo": quanto tempo cada ramo fica em destaque
// (mais folhas, mais tempo) e o texto que a voz lê, se ligada.
export function roteiroDoMapa(mapa) {
  const ramos = Array.isArray(mapa) ? mapa[1] : [];
  return (ramos || []).map(([rot, folhas], k) => {
    const fs = (Array.isArray(folhas) ? folhas : []).map(String);
    const palavras = (rot + ' ' + fs.join(' ')).split(/\s+/).filter(Boolean).length;
    return {
      k, rotulo: String(rot), icone: iconeDoRamo(rot), cor: corDoRamo(k),
      ms: Math.min(12000, Math.max(3500, 1800 + palavras * 330)),
      fala: [String(rot) + '.', ...fs.map(f => f.replace(/[.;:]+$/, '') + '.')].join(' '),
    };
  });
}
