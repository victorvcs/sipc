// Monta o texto de um PDF a partir dos pedaços que o pdf.js devolve.
// Até a v1.11 os pedaços eram juntados sempre com espaço, o que quebrava
// palavras no meio ("Cont abilidade", "ASSI STENTE SOCIAL") e às vezes o nome
// do cargo, e o cabeçalho e o rodapé de cada página (endereço, CNPJ da banca)
// se repetiam dezenas de vezes, gastando o limite de texto da IA.
// Edital de Italva (Instituto Ação, 72 páginas), 15/11/2026.
//
// Cada item: { str, x, y, w, h, eol } — posição em pontos da página.

const linhaNormal = s => s.replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().toLowerCase();

// Uma página: junta pedaços da mesma linha sem espaço quando estão colados
// (a distância é menor que uma fração da altura da letra) e quebra a linha
// quando o y muda.
export function textoDaPagina(itens) {
  let out = '', ant = null;
  for (const it of itens || []) {
    const s = String(it.str ?? '');
    if (!s) { if (it.eol && out && !out.endsWith('\n')) out += '\n'; continue; }
    if (ant) {
      const h = Math.max(ant.h || 0, it.h || 0) || 10;
      const mesmaLinha = Math.abs((it.y ?? 0) - ant.y) < h * 0.5;
      if (!mesmaLinha) { if (!out.endsWith('\n')) out += '\n'; }
      else if (!out.endsWith('\n')) {
        const vao = (it.x ?? 0) - (ant.x + (ant.w || 0));
        if (vao > h * 0.12 && !/\s$/.test(out) && !/^\s/.test(s)) out += ' ';
      }
    }
    out += s;
    ant = { x: it.x ?? 0, y: it.y ?? 0, w: it.w || 0, h: it.h || 0 };
    if (it.eol && !out.endsWith('\n')) out += '\n';
  }
  return out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

// Tira as linhas que se repetem em pelo menos 60% das páginas (cabeçalho e
// rodapé), ignorando números (página, data). Só com 4 páginas ou mais.
export function semCabecalhos(paginas) {
  if (paginas.length < 4) return paginas;
  const conta = new Map();
  for (const p of paginas) for (const l of new Set(p.split('\n').map(linhaNormal).filter(x => x.length >= 6))) conta.set(l, (conta.get(l) || 0) + 1);
  const repetidas = new Set([...conta].filter(([, n]) => n >= Math.max(3, paginas.length * 0.6)).map(([l]) => l));
  if (!repetidas.size) return paginas;
  return paginas.map(p => p.split('\n').filter(l => !repetidas.has(linhaNormal(l))).join('\n'));
}

export function textoDoPdf(paginasDeItens) {
  return semCabecalhos(paginasDeItens.map(textoDaPagina)).join('\n\n');
}
