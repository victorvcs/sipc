// Leitura dos editais na coleta (v1.20, etapas 1, 4 e 5 do plano em
// docs/PLANO-V1.20-DADOS-DO-EDITAL.md).
//
// Para cada concurso da FGV: abre a página, acha o link do edital, baixa o PDF
// e lê com a IA (lerEdital) UMA vez. O resultado completo, com os trechos que
// provam cada dado, fica em data/editais/<id>.json; o catálogo recebe só o
// resumo leve. Coleta seguinte: mesmo link de edital = usa o cache, sem IA.
import { createHash } from 'node:crypto';
import { lerEdital, NIVEIS } from '../js/nucleo/editalconcurso.js';

const limpar = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

// Link do edital na página do concurso da FGV. Textos vistos em 14/12/2026:
//   "Edital", "Edital (retificado em 04/11/2026)", "Edital (07/12/2026)",
//   "Edital (retificação em 13/01/2025)", "Edital nº 01/2026 (compilado até…)",
//   "Edital do XXXIX Concurso para Ingresso…".
// Não servem: "Edital de convocação…", "Edital nº 291/2026 Resultado…".
// Havendo mais de um, fica o de data mais recente.
const NAO_E_ABERTURA = /convoca|resultado|homologa|sub judice|classifica|recurso|reserva de vaga|divulga/i;
export function editalFgv(html, base) {
  const achados = [];
  for (const m of String(html).matchAll(/<a\s[^>]*href="([^"]+\.pdf)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const texto = limpar(m[2]);
    if (NAO_E_ABERTURA.test(texto)) continue;
    const ok = /^edital\s*(\(.*\))?$/i.test(texto)
      || /^edital\s+n[º°o.]*\s*\d+\/\d{4}\s*(\(.*\))?$/i.test(texto)
      || /^edital\s+d[oa]\s.*concurso/i.test(texto);
    if (!ok) continue;
    const datas = [...texto.matchAll(/(\d{2})[./](\d{2})[./](\d{4})/g)].map(d => `${d[3]}-${d[2]}-${d[1]}`).sort();
    achados.push({ url: new URL(m[1], base).href, data: datas.at(-1) || '' });
  }
  achados.sort((a, b) => b.data.localeCompare(a.data));
  return achados[0]?.url || '';
}

// Resumo leve para o catálogo. escolaridade/salario continuam valendo para a
// regra de hoje (avaliar): escolaridade = a menor exigida, só se todo cargo
// tiver a sua; salario = o maior (o concurso serve se algum cargo serve).
export function resumoParaCatalogo(leitura) {
  const cargosEdital = leitura.cargos.map(c => ({ nome: c.nome, escolaridade: c.escolaridade, requisito: c.requisito, salario: c.salario, vagas: c.vagas }));
  const out = { cargos: cargosEdital.map(c => c.nome), cargosEdital, niveis: leitura.resumo.niveis };
  if (leitura.resumo.salarioMax) Object.assign(out, { salario: leitura.resumo.salarioMax, salarioMin: leitura.resumo.salarioMin, salarioMax: leitura.resumo.salarioMax });
  if (cargosEdital.length && cargosEdital.every(c => NIVEIS.includes(c.escolaridade)))
    out.escolaridade = cargosEdital.map(c => c.escolaridade).sort((a, b) => NIVEIS.indexOf(a) - NIVEIS.indexOf(b))[0];
  return out;
}

export const hashDe = buf => createHash('sha256').update(buf).digest('hex');

// itens: concursos da coleta (muda os da FGV no lugar).
// dep: { baixar(url, binario), paginasDoPdf(buf), gerarJSON, cache: { ler(id), gravar(id, obj) }, hoje, limite, log, pausa }
// limite: quantos editais NOVOS ler com a IA nesta rodada (cota grátis).
export async function lerEditais(itens, dep) {
  const { baixar, paginasDoPdf, gerarJSON, cache, hoje, limite = 15, log = () => {}, pausa = () => new Promise(r => setTimeout(r, 1500)) } = dep;
  const rel = { concursos: 0, semEdital: 0, doCache: 0, lidos: 0, adiados: 0, falhas: [], cargos: 0, comSalario: 0, comEscolaridade: 0, comVagas: 0, descartes: 0 };
  for (const c of itens) {
    if (c.banca !== 'FGV' || !c.fonte?.url) continue;
    rel.concursos++;
    try {
      await pausa();
      const url = editalFgv(await baixar(c.fonte.url), c.fonte.url);
      if (!url) { rel.semEdital++; continue; }
      let lido = cache.ler(c.id);
      if (!lido || lido.url !== url) {
        if (rel.lidos >= limite) { rel.adiados++; if (lido) aplicar(c, lido); continue; }
        const pdf = await baixar(url, true), hash = hashDe(pdf);
        const anterior = lido;
        if (anterior && anterior.hash === hash) { lido = { ...anterior, url }; cache.gravar(c.id, lido); }
        else {
          log(`  lendo o edital: ${c.orgao.slice(0, 60)}`);
          const r = await lerEdital(await paginasDoPdf(pdf), gerarJSON);
          lido = { url, hash, lidoEm: hoje, porIA: true, partes: r.partes, cargos: r.cargos, descartes: r.descartes, resumo: r.resumo };
          cache.gravar(c.id, lido); rel.lidos++;
          if (anterior) c.historico = [...(c.historico || []), { situacao: 'retificado', data: hoje, fonte: url }];
        }
      } else rel.doCache++;
      aplicar(c, lido);
      rel.cargos += lido.cargos.length; rel.descartes += lido.descartes.length;
      rel.comSalario += lido.cargos.filter(x => x.salario).length;
      rel.comEscolaridade += lido.cargos.filter(x => x.escolaridade).length;
      rel.comVagas += lido.cargos.filter(x => x.vagas != null).length;
    } catch (e) { rel.falhas.push(`${c.orgao.slice(0, 50)}: ${e.message.slice(0, 120)}`); }
  }
  return rel;
}

function aplicar(c, lido) {
  if (!lido.cargos.length) return; // PDF sem texto ou sem cargos: fica como estava ("Vários cargos")
  Object.assign(c, resumoParaCatalogo(lido), { edital: { url: lido.url, lidoEm: lido.lidoEm, porIA: true } });
  c.cargo = lido.cargos.length === 1 ? lido.cargos[0].nome : `${lido.cargos.length} cargos`;
}
