// Material de apoio (v1.16): provas anteriores, exercícios e apostilas que o
// aluno anexa viram um "perfil da banca" (como ela pergunta), usado só nas
// questões da trilha dele. Regras puras, testadas em tests/apoio.test.js.
//
// Nunca se guarda o material: só o perfil, curto, sem frases copiadas.

export const LIMITES = { arquivos: 5, mbPorArquivo: 20, charsParaIA: 60000, perfil: 1500 };

const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Do material, os trechos com cara de questão primeiro (enunciado, alternativas,
// "julgue", "assinale"), até o limite que vai para a IA.
const MARCA_QUESTAO = /\b(quest[aã]o|assinale|julgue|alternativa|item|certo|errado|gabarito|[a-e]\))/i;
export function trechosDoMaterial(textos, max = LIMITES.charsParaIA) {
  const blocos = (textos || []).flatMap(t => String(t || '').split(/\n{2,}/)).map(b => b.trim()).filter(b => b.length > 30);
  const comMarca = blocos.filter(b => MARCA_QUESTAO.test(b)), resto = blocos.filter(b => !MARCA_QUESTAO.test(b));
  let total = 0; const saida = [];
  for (const b of [...comMarca, ...resto]) { if (total + b.length > max) continue; saida.push(b); total += b.length; }
  return saida.join('\n\n');
}

// Tira do perfil qualquer frase longa copiada do material (o perfil descreve o
// estilo; não pode carregar trecho de questão de prova nem de apostila).
export function semCopia(texto, material) {
  const m = norm(material);
  return String(texto || '').split(/(?<=[.!?;])\s+/).filter(f => { const n = norm(f); return n.length < 60 || !m.includes(n); }).join(' ').trim();
}

const FORMATOS = ['multipla5', 'multipla4', 'certoErrado'];
const lista = (v, max, tam) => (Array.isArray(v) ? v : []).map(x => String(x || '').replace(/\s+/g, ' ').trim().slice(0, tam)).filter(Boolean).slice(0, max);

// Resposta da IA → perfil seguro. Sem descrição do estilo, não há perfil.
export function validarPerfil(o, material, arquivos = 0) {
  const limpar = (s, max) => semCopia(String(s || '').replace(/\s+/g, ' ').trim(), material).slice(0, max);
  const p = {
    enunciados: limpar(o && o.enunciados, 400),
    comandos: lista(o && o.comandos, 8, 90).filter(c => c.length < 60 || !norm(material).includes(norm(c))),
    pegadinhas: lista(o && o.pegadinhas, 6, 160).map(x => limpar(x, 160)).filter(Boolean),
    temas: lista(o && o.temas, 10, 60),
    formato: FORMATOS.includes(o && o.formato) ? o.formato : '',
    questoesVistas: Math.max(0, Math.min(999, parseInt(o && o.questoesVistas, 10) || 0)),
    arquivos, criadoEm: new Date().toISOString().slice(0, 10),
  };
  if (!p.enunciados && !p.comandos.length && !p.pegadinhas.length) return null;
  return p;
}

// Perfil → texto para a IA que cria as questões (curto).
export function perfilEmTexto(p) {
  if (!p) return '';
  const partes = [
    p.enunciados && 'Enunciados: ' + p.enunciados,
    p.comandos && p.comandos.length && 'Comandos típicos: ' + p.comandos.map(c => '"' + c + '"').join(', '),
    p.pegadinhas && p.pegadinhas.length && 'Como as erradas enganam: ' + p.pegadinhas.join('; '),
    p.temas && p.temas.length && 'Temas que mais caem: ' + p.temas.join(', '),
  ].filter(Boolean);
  return partes.join('. ').slice(0, LIMITES.perfil);
}

// Arquivos aceitos (o mesmo leitor do edital).
export function conferirArquivos(arqs) {
  if (!arqs || !arqs.length) return 'Escolha um ou mais arquivos.';
  if (arqs.length > LIMITES.arquivos) return 'Envie até ' + LIMITES.arquivos + ' arquivos de cada vez.';
  const grande = arqs.find(a => a.size > LIMITES.mbPorArquivo * 1e6);
  if (grande) return 'O arquivo ' + grande.name + ' passa de ' + LIMITES.mbPorArquivo + ' MB.';
  const ruim = arqs.find(a => !/\.(pdf|docx|txt)$/i.test(a.name || ''));
  if (ruim) return 'Use PDF, Word (.docx) ou TXT: ' + ruim.name + ' não dá para ler.';
  return null;
}
