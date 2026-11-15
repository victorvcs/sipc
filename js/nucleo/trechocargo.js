// Edital grande (dezenas de cargos) passa do que cabe numa chamada de IA.
// Até a v1.10 o app mandava só os últimos 150 mil caracteres, e o conteúdo do
// cargo do aluno podia ficar de fora: a IA respondia "cargo não encontrado"
// (reporte do Anderson, 15/11/2026). Aqui o corte é feito em volta do cargo.
//
// Regras:
// - Texto que cabe no limite vai inteiro.
// - Achou o cargo (sem acento, sem diferença de maiúsculas): janelas em volta
//   de cada ocorrência (mais texto depois do nome, onde ficam as matérias),
//   juntas quando se encostam; o que sobrar do limite vai para o fim do texto
//   (matérias comuns costumam estar no último anexo).
// - Não achou: começo do texto (quadro de cargos e vagas, para a IA poder
//   listar os cargos que existem) + o fim, como antes.

const MARCA = /[̀-ͯ]/g;
// Um caractere por posição, para os índices baterem com o texto original.
const normal = s => s.split('').map(c => (c.normalize('NFD').replace(MARCA, '')[0] || c).toLowerCase()[0] || c).join('');

export const ANTES = 3000, DEPOIS = 45000, COMECO = 20000;

export function trechoDoCargo(texto, cargo, limite = 150000) {
  const t = String(texto || '');
  if (t.length <= limite) return { texto: t, cortado: false, achou: null, ocorrencias: 0 };
  const alvo = normal(String(cargo || '').replace(/\s+/g, ' ').trim());
  const base = normal(t);
  const pos = [];
  if (alvo.length >= 3) {
    // Qualquer quantidade de espaço ou quebra de linha entre as palavras (PDF quebra linhas no meio do nome).
    const re = new RegExp(alvo.split(' ').map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'g');
    for (let m = re.exec(base); m && pos.length < 200; m = re.exec(base)) pos.push(m.index);
  }

  if (!pos.length) {
    const fim = limite - COMECO;
    return { texto: t.slice(0, COMECO) + '\n\n[…]\n\n' + t.slice(-fim), cortado: true, achou: false, ocorrencias: 0 };
  }

  // Janelas em volta de cada ocorrência, juntas quando se encostam.
  const jan = [];
  for (const p of pos) {
    const a = Math.max(0, p - ANTES), b = Math.min(t.length, p + DEPOIS);
    const ult = jan[jan.length - 1];
    if (ult && a <= ult[1]) ult[1] = Math.max(ult[1], b); else jan.push([a, b]);
  }
  // Cabe o que der, na ordem do texto; a última janela pode ser cortada.
  const usadas = []; let resta = limite;
  for (const [a, b] of jan) {
    if (resta <= 0) break;
    const fim = Math.min(b, a + resta);
    usadas.push([a, fim]); resta -= fim - a;
  }
  // O que sobrar vai para o fim do texto, sem repetir o que já entrou.
  const ultimoFim = usadas[usadas.length - 1][1];
  if (resta > 0 && ultimoFim < t.length) usadas.push([Math.max(ultimoFim, t.length - resta), t.length]);
  const partes = usadas.map(([a, b]) => t.slice(a, b));
  return { texto: partes.join('\n\n[…]\n\n'), cortado: true, achou: true, ocorrencias: pos.length };
}

// Lista de cargos que a IA viu no texto quando não achou o do aluno. Só textos
// curtos, sem repetir, no máximo 30: vira botão na tela.
export function listaDeCargos(v) {
  const vistos = new Set();
  return (Array.isArray(v) ? v : []).map(x => String(x ?? '').replace(/\s+/g, ' ').trim())
    .filter(x => x.length >= 3 && x.length <= 120)
    .filter(x => { const k = normal(x); if (vistos.has(k)) return false; vistos.add(k); return true; })
    .slice(0, 30);
}
