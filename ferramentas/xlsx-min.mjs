// Leitor mínimo de .xlsx (zip + XML) só com o Node, sem dependência externa.
// Serve para a coleta do alerta de concursos (ferramentas/coletar-concursos.mjs).
// Lê a primeira aba (ou a de nome indicado) e devolve as linhas como arrays de texto.
import { inflateRawSync } from 'node:zlib';

function arquivosDoZip(buf) {
  let fim = buf.length - 22;
  while (fim >= 0 && buf.readUInt32LE(fim) !== 0x06054b50) fim--;
  if (fim < 0) throw new Error('Arquivo não é um .xlsx válido (zip sem diretório central).');
  const total = buf.readUInt16LE(fim + 10);
  let p = buf.readUInt32LE(fim + 16);
  const saida = {};
  for (let i = 0; i < total; i++) {
    const metodo = buf.readUInt16LE(p + 10), tam = buf.readUInt32LE(p + 20);
    const nLen = buf.readUInt16LE(p + 28), xLen = buf.readUInt16LE(p + 30), cLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42), nome = buf.toString('utf8', p + 46, p + 46 + nLen);
    const ini = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const dados = buf.subarray(ini, ini + tam);
    saida[nome] = () => (metodo === 0 ? dados : inflateRawSync(dados)).toString('utf8');
    p += 46 + nLen + xLen + cLen;
  }
  return saida;
}

const ent = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
const textoDe = xml => ent((xml.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || []).map(t => t.replace(/<[^>]+>/g, '')).join(''));
const colunaNum = ref => [...ref.replace(/\d+/g, '')].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

export function lerXlsx(buf, aba) {
  const z = arquivosDoZip(buf);
  const compart = z['xl/sharedStrings.xml'] ? (z['xl/sharedStrings.xml']().match(/<si>[\s\S]*?<\/si>/g) || []).map(textoDe) : [];
  const livro = z['xl/workbook.xml']();
  const abas = [...livro.matchAll(/<sheet [^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g)].map(m => ({ nome: ent(m[1]), rid: m[2] }));
  const rels = z['xl/_rels/workbook.xml.rels']();
  const escolhida = (aba && abas.find(a => a.nome === aba)) || abas[0];
  const alvo = rels.match(new RegExp(`Id="${escolhida.rid}"[^>]*Target="([^"]+)"|Target="([^"]+)"[^>]*Id="${escolhida.rid}"`));
  const caminho = 'xl/' + (alvo[1] || alvo[2]).replace(/^\/?xl\//, '');
  const linhas = [];
  for (const [, attrs, corpo] of z[caminho]().matchAll(/<row([^>]*)>([\s\S]*?)<\/row>/g)) {
    const linha = [];
    for (const m of corpo.matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = (m[1].match(/r="([A-Z]+\d+)"/) || [])[1], tipo = (m[1].match(/t="(\w+)"/) || [])[1], dentro = m[2] || '';
      const v = (dentro.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
      let val = '';
      if (tipo === 's') val = compart[+v] ?? '';
      else if (tipo === 'inlineStr') val = textoDe(dentro);
      else if (v != null) val = ent(v);
      if (ref) linha[colunaNum(ref)] = val;
    }
    linhas.push(Array.from(linha, x => x ?? ''));
  }
  return { abas: abas.map(a => a.nome), linhas };
}
