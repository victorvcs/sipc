// Regras puras do intermediário do panorama (testadas em tests/worker.test.js).

// Só sites públicos: órgãos, tribunais, legislativo, MP, defensoria, forças,
// universidades, conselhos e bancas organizadoras.
const SUFIXOS = ['.gov.br', '.jus.br', '.leg.br', '.mp.br', '.def.br', '.mil.br', '.edu.br', '.org.br'];
const BANCAS = ['fgv.br', 'conhecimento.fgv.br', 'vunesp.com.br', 'fcc.org.br', 'ibfc.org.br', 'cesgranrio.org.br', 'cebraspe.org.br', 'idecan.org.br', 'institutoaocp.org.br', 'consulplan.net', 'fundatec.org.br', 'quadrix.org.br'];

export const ORIGENS = ['https://victorvcs.github.io', 'https://sipc-estudos.web.app', 'https://sipc-estudos.firebaseapp.com'];
export const origemPermitida = o => !!o && (ORIGENS.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o));

export function urlPermitida(bruta) {
  let u;
  try { u = new URL(bruta); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null;
  if (u.port && !['80', '443'].includes(u.port)) return null;
  const host = u.hostname.toLowerCase();
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(':')) return null; // IP direto, nunca
  const ok = SUFIXOS.some(s => host.endsWith(s)) || BANCAS.some(b => host === b || host.endsWith('.' + b));
  return ok ? u : null;
}

// robots.txt simplificado: grupos "User-agent: *" (ou o nosso) e Disallow/Allow
// pelo prefixo mais longo, como o Google faz.
export function robotsPermite(robots, caminho, agente = 'sipc-panorama') {
  if (!robots) return true;
  const grupos = []; let atual = null, ultimaFoiAgente = false;
  for (const linhaBruta of String(robots).split(/\r?\n/)) {
    const linha = linhaBruta.replace(/#.*/, '').trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(linha); if (!m) continue;
    const chave = m[1].toLowerCase(), valor = m[2].trim();
    if (chave === 'user-agent') {
      if (!ultimaFoiAgente) { atual = { agentes: [], regras: [] }; grupos.push(atual); }
      atual.agentes.push(valor.toLowerCase()); ultimaFoiAgente = true;
    } else {
      ultimaFoiAgente = false;
      if (atual && (chave === 'disallow' || chave === 'allow')) atual.regras.push({ permite: chave === 'allow', prefixo: valor });
    }
  }
  const nosso = grupos.find(g => g.agentes.some(a => a && agente.toLowerCase().includes(a) && a !== '*'));
  const grupo = nosso || grupos.find(g => g.agentes.includes('*'));
  if (!grupo) return true;
  let melhor = null;
  for (const r of grupo.regras) {
    if (!r.prefixo) continue; // "Disallow:" vazio libera tudo
    if (caminho.startsWith(r.prefixo) && (!melhor || r.prefixo.length > melhor.prefixo.length || (r.prefixo.length === melhor.prefixo.length && r.permite))) melhor = r;
  }
  return !melhor || melhor.permite;
}

export const LIMITES = { html: 2 * 1024 * 1024, xml: 3 * 1024 * 1024, pdf: 15 * 1024 * 1024, tempoMs: 12000 };
// xml: o mapa do site (sitemap.xml), que lista as páginas sem precisar navegar.
export const tipoAceito = ct => /text\/html|application\/xhtml|text\/plain/.test(ct || '') ? 'html' : /application\/pdf/.test(ct || '') ? 'pdf' : /(application|text)\/xml/.test(ct || '') ? 'xml' : null;
