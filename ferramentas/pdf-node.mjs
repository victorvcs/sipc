// Texto de um PDF, página por página, no Node, do mesmo jeito que o app lê
// (pdf.js 3.11.174 + textoDaPagina + semCabecalhos).
//
// O pdf.js fica FORA do Google Drive (node_modules no Drive dá erro e enche a
// sincronização). Instalação, uma vez por computador:
//   cd %USERPROFILE%\.sipc\ferramentas
//   npm i pdfjs-dist@3.11.174
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { textoDaPagina, semCabecalhos } from '../js/nucleo/textopdf.js';

export const PASTA_FERRAMENTAS = process.env.SIPC_FERRAMENTAS || join(homedir(), '.sipc', 'ferramentas');

let pdfjs = null;
function carregarPdfjs() {
  if (pdfjs) return pdfjs;
  // Ao carregar, o pdf.js avisa que falta o "canvas" (só serve para desenhar a
  // página; para tirar o texto não faz falta). Silencia só esse aviso.
  const log = console.log;
  console.log = (...a) => { if (!/Cannot polyfill/.test(String(a[0]))) log(...a); };
  try {
    pdfjs = createRequire(join(PASTA_FERRAMENTAS, 'package.json'))('pdfjs-dist/legacy/build/pdf.js');
  } catch {
    throw new Error(`pdf.js não encontrado em ${PASTA_FERRAMENTAS}. Instale com: cd "${PASTA_FERRAMENTAS}" && npm i pdfjs-dist@3.11.174`);
  } finally { console.log = log; }
  return pdfjs;
}

// itens do pdf.js -> formato que textoDaPagina espera (igual ao app)
export const itensDoPdfjs = items => items.map(it => ({ str: it.str, eol: it.hasEOL, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height }));

export async function paginasDoPdf(buffer) {
  const lib = carregarPdfjs();
  const pdf = await lib.getDocument({ data: new Uint8Array(buffer), isEvalSupported: false, useSystemFonts: false, verbosity: 0 }).promise;
  const itens = [];
  for (let i = 1; i <= pdf.numPages; i++) itens.push(itensDoPdfjs((await (await pdf.getPage(i)).getTextContent()).items));
  await pdf.destroy();
  return semCabecalhos(itens.map(textoDaPagina));
}
