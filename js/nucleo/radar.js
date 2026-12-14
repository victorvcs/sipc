// Alerta de concursos (versão inicial): regras puras, sem rede nem tela.
// Combina o perfil do aluno com o catálogo de concursos (data/concursos.json),
// ordena, explica o motivo e gera os avisos. Requisitos e jornada em
// docs/ALERTA-CONCURSOS-REQUISITOS.md. Nunca devolve percentual de chance.

// aberto = inscrição aberta com data; andamento = edital publicado, fase não
// informada pela fonte; autorizado = autorização oficial, sem edital; previsto
// = notícia oficial, pode não acontecer.
export const SITUACOES = ['aberto', 'andamento', 'autorizado', 'previsto'];
export const ROTULO_SITUACAO = { aberto: 'Aberto', andamento: 'Em andamento', autorizado: 'Autorizado', previsto: 'Previsto' };

export const AREAS = [
  ['administrativa', 'Administrativa'], ['tribunais', 'Tribunais'], ['fiscal', 'Fiscal'],
  ['controle', 'Controle'], ['policial', 'Policial e segurança'], ['bancaria', 'Bancária'],
  ['saude', 'Saúde'], ['educacao', 'Educação'], ['ti', 'TI'], ['juridica', 'Jurídica'],
  ['engenharia', 'Engenharia'], ['militar', 'Militar'],
];
export const ESCOLARIDADES = [['medio', 'Médio'], ['tecnico', 'Técnico'], ['superior', 'Superior']];
const NIVEL_ESC = { medio: 1, tecnico: 2, superior: 3 };
export const UFS = ['AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO'];
export const SALARIOS = [[0, 'Tanto faz'], [3000, 'R$ 3 mil'], [6000, 'R$ 6 mil'], [10000, 'R$ 10 mil'], [15000, 'R$ 15 mil'], [20000, 'R$ 20 mil']];
export const SALARIO_LIMITES = [1000, 100000];
// Salário digitado pelo aluno ("12500", "12.500", "R$ 12.500,00", "12,5 mil",
// "12k"). Devolve reais inteiros ou null fora de R$ 1 mil a R$ 100 mil.
export function lerSalario(txt) {
  let t = norm(txt).replace(/r\$|\s/g, '');
  if (!t) return null;
  const mil = /(mil|k)$/.test(t); t = t.replace(/(mil|k)$/, '');
  if (!/^[\d.,]+$/.test(t)) return null;
  if (mil) t = t.replace(/\./g, '').replace(',', '.');
  else if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(/,\d{1,2}$/, '');
  else t = t.replace(/[.,]/g, '');
  let v = Number(t); if (!Number.isFinite(v)) return null;
  if (mil) v *= 1000;
  v = Math.round(v);
  return v >= SALARIO_LIMITES[0] && v <= SALARIO_LIMITES[1] ? v : null;
}
export const REGIMES = [['presencial', 'Presencial'], ['remoto', 'Híbrido ou teletrabalho'], ['militar', 'Militar']];

export function perfilVazio() {
  return { areas: [], escolaridade: '', curso: '', cargo: '', ufs: [], mudaEstado: false, regimes: [], salarioMin: 0,
    avisos: { novos: true, prazo: true } };
}
export const perfilCompleto = p => !!(p && Array.isArray(p.areas) && p.areas.length && NIVEL_ESC[p.escolaridade]);

// Sem acento, minúsculo: para comparar cargo e curso com o texto da fonte.
export const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Área a partir do órgão e do cargo, quando a fonte não diz. Ordem importa:
// a primeira regra que casa é a principal, mas um concurso pode ter várias.
const REGRAS_AREA = [
  ['ti', /\b(ti|tecnologia da informacao|informatica|sistemas|desenvolv|dados|analista de suporte|programador|ciencia de dados|seguranca da informacao)\b/],
  ['tribunais', /\b(tribunal|trt|tre|trf|tjd?[a-z]{0,2}|stj|stf|tst|stm|justica|judiciari)/],
  ['fiscal', /\b(receita|fazenda|sefaz|fiscal|auditor[a-z]* fiscal|tributari|tributos)/],
  ['controle', /\b(tribunal de contas|tc[a-z]{1,2}\b|tcu|cgu|controladoria|controle externo|controle interno)/],
  ['policial', /\b(policia|policial|pf\b|prf\b|delegad|agente penitenci|penal|guarda municipal|bombeiro|perito)/],
  ['militar', /\b(exercito|marinha|aeronautica|militar|sargento|soldado|cadete|fuzileiro|oficial (do|da|de) (exercito|marinha|aeronautica)|forcas armadas)/],
  ['bancaria', /\b(banco|bancari|caixa economica|bndes|banrisul|banestes|bnb|basa|escriturario)/],
  ['saude', /\b(saude|hospital|enferm|medic[oa]|farmac|odontolog|fisioterap|nutricion|psicolog|ebserh|sus\b|anvisa)/],
  ['educacao', /\b(educacao|professor|docente|pedagog|escola|universidade|instituto federal|magisterio|ensino)/],
  ['juridica', /\b(procurador|advogad|defensor|promotor|juiz|magistrad|agu\b|pgfn|ministerio publico|direito)/],
  ['engenharia', /\b(engenheir|engenharia|arquitet|geolog|agronom)/],
];
export function inferirAreas(orgao, cargo) {
  const t = norm(`${orgao} ${cargo}`), achadas = REGRAS_AREA.filter(([, re]) => re.test(t)).map(([a]) => a);
  return achadas.length ? achadas : ['administrativa'];
}

// Escolaridade que a lei exige para o próprio cargo, quando o nome do
// concurso diz o cargo (juiz, promotor, defensor, delegado…). Só superior e
// só cargos de carreira jurídica ou policial de nível superior: nada além disso
// é deduzido. "Defensoria" ou "Tribunal" sozinhos não bastam (contratam médio).
const CARGO_SUPERIOR = /\b(juiz|juiza|magistratura|defensor publico|defensora publica|promotor|ingresso na (classe inicial da )?carreira do ministerio publico|procurador d[aoe]|delegad[oa] de policia|auditor fiscal|auditor-fiscal|perito criminal|medico|odontolog\w* \(cargo\))\b/;
export function escolaridadePeloCargo(c) {
  if (c.escolaridade) return '';
  return CARGO_SUPERIOR.test(norm(`${c.orgao} ${c.cargo} ${(c.cargos || []).join(' ')}`)) ? 'superior' : '';
}

// Um item do catálogo só entra com o mínimo e com fonte (a IA não inventa).
export function itemValido(c) {
  return !!(c && typeof c.id === 'string' && c.id && c.orgao && c.cargo && SITUACOES.concat('encerrado').includes(c.situacao)
    && c.fonte && /^https:\/\//.test(c.fonte.url || '') && /^\d{4}-\d{2}-\d{2}$/.test(c.fonte.data || ''));
}

const diasAte = (iso, hoje) => Math.round((Date.parse(iso + 'T00:00:00Z') - Date.parse(hoje + 'T00:00:00Z')) / 86400000);
export const reais = v => 'R$ ' + (v >= 1000 ? (Math.round(v / 100) / 10).toString().replace('.', ',') + ' mil' : String(v));

// Avalia um concurso para o perfil: barreiras tiram da lista; motivos e
// ressalvas aparecem no cartão. Nível em palavras, nunca percentual.
export function avaliar(p, c) {
  const barreiras = [], motivos = [], ressalvas = [];
  const areas = c.areas && c.areas.length ? c.areas : inferirAreas(c.orgao, c.cargo);
  const ufs = c.uf || [], nacional = ufs.includes('BR'), militar = areas.includes('militar') || c.regime === 'militar';

  const peloCargo = escolaridadePeloCargo(c), esc = c.escolaridade || peloCargo;
  if (esc && NIVEL_ESC[esc] > (NIVEL_ESC[p.escolaridade] || 0))
    barreiras.push('escolaridade');
  else if (esc) motivos.push(esc === 'superior' && p.curso && c.requisito && norm(c.requisito).includes(norm(p.curso))
    ? `Pede formação em ${p.curso}` : `Exige nível ${rotuloEsc(esc)}${peloCargo ? ' (pelo cargo)' : ''}`);
  else ressalvas.push('Escolaridade não informada na fonte');

  const areaComum = areas.filter(a => (p.areas || []).includes(a));
  if (areaComum.length) motivos.unshift(`Área ${rotuloArea(areaComum[0])}`);
  const cargoAchado = acharCargo(p, c);
  if (cargoAchado) motivos.unshift(`Cargo de ${cargoAchado}`);

  const marcadas = p.ufs || [];
  if (nacional) motivos.push('Vagas em todo o país');
  else if (!ufs.length) ressalvas.push('Estado não informado na fonte');
  else if (marcadas.length && !ufs.some(u => marcadas.includes(u))) { if (!p.mudaEstado) barreiras.push('estado'); else ressalvas.push(`Fica em ${ufs.join(', ')}`); }
  else if (marcadas.length) motivos.push(`Você marcou ${ufs.filter(u => marcadas.includes(u)).join(', ')}`);

  if (militar && !(p.regimes || []).includes('militar') && !(p.areas || []).includes('militar')) barreiras.push('militar');
  if (p.salarioMin > 0) {
    if (c.salario > 0 && c.salario < p.salarioMin) barreiras.push('salario');
    else if (c.salario > 0) motivos.push(`Acima de ${reais(p.salarioMin)}`);
    else ressalvas.push('Salário não informado na fonte');
  }
  if (!areaComum.length && !cargoAchado) barreiras.push('area');

  const local = nacional || (marcadas.length ? ufs.some(u => marcadas.includes(u)) : true);
  const nivel = barreiras.length ? null : (areaComum.length && local && !(p.salarioMin > 0 && !(c.salario > 0)) ? 'muito' : 'combina');
  // Força para ordenar dentro do mesmo nível: o que a fonte confirma (estado
  // marcado, cargo, área) pesa a favor; o que falta na fonte pesa contra.
  const forca = (cargoAchado ? 3 : 0) + (areaComum.length ? 2 : 0) + (marcadas.length && ufs.some(u => marcadas.includes(u)) ? 2 : nacional ? 1 : 0) - ressalvas.length;
  return { passa: !barreiras.length, barreiras, motivos, ressalvas, nivel, areas, forca };
}
function acharCargo(p, c) {
  if (!p.cargo || !norm(p.cargo)) return '';
  return [c.cargo, ...(c.cargos || [])].find(x => norm(x).includes(norm(p.cargo))) || '';
}
const rotuloArea = a => (AREAS.find(x => x[0] === a) || [, a])[1];
const rotuloEsc = e => String((ESCOLARIDADES.find(x => x[0] === e) || [, e])[1]).toLowerCase();

// Filtros da lista (área, estado, busca por órgão ou cargo), por cima do
// perfil. Estado: concurso nacional entra em qualquer estado.
export function filtrarLista(lista, f = {}) {
  const b = norm(f.busca || '');
  return lista.filter(({ c, a }) => (!f.area || a.areas.includes(f.area))
    && (!f.uf || (c.uf || []).includes(f.uf) || (c.uf || []).includes('BR'))
    && (!b || norm(`${c.orgao} ${c.cargo} ${(c.cargos || []).join(' ')}`).includes(b)));
}
// Opções de filtro que existem na lista (com quantos tem cada uma).
export function opcoesFiltro(lista, p) {
  const area = (p.areas || []).map(k => [k, rotuloArea(k), lista.filter(x => x.a.areas.includes(k)).length]).filter(x => x[2]);
  // Estados presentes na lista (quem aceita mudar vê outros): os marcados primeiro.
  const presentes = [...new Set(lista.flatMap(x => x.c.uf || []))].filter(u => u !== 'BR');
  const marcadas = p.ufs || [];
  const uf = presentes.map(u => [u, u, lista.filter(x => (x.c.uf || []).includes(u) || (x.c.uf || []).includes('BR')).length])
    .sort((x, y) => (marcadas.includes(y[0]) - marcadas.includes(x[0])) || y[2] - x[2] || x[0].localeCompare(y[0]));
  return { area, uf };
}

// Ainda vale mostrar? Encerrado sai; aberto com inscrição vencida sai.
export function vigente(c, hoje) {
  if (c.situacao === 'encerrado' || !SITUACOES.includes(c.situacao)) return false;
  if (c.situacao === 'aberto' && c.inscricoesAte && c.inscricoesAte < hoje) return false;
  return true;
}

// Lista para o aluno: só os que passam, na ordem da jornada (aberto com
// inscrição mais perto de acabar; autorizado mais recente; previsto), e
// dentro de cada situação quem combina mais antes.
export function listar(p, catalogo, hoje) {
  const ordemSit = { aberto: 0, andamento: 1, autorizado: 2, previsto: 3 };
  return (catalogo || []).filter(c => itemValido(c) && vigente(c, hoje))
    .map(c => ({ c, a: avaliar(p, c) })).filter(x => x.a.passa)
    .sort((x, y) => ordemSit[x.c.situacao] - ordemSit[y.c.situacao]
      || (x.a.nivel === 'muito' ? 0 : 1) - (y.a.nivel === 'muito' ? 0 : 1)
      || y.a.forca - x.a.forca
      || (x.c.situacao === 'aberto' ? String(x.c.inscricoesAte || '9999').localeCompare(String(y.c.inscricoesAte || '9999'))
        : String(y.c.fonte.data).localeCompare(String(x.c.fonte.data)))
      || (x.c.ordem ?? 1e9) - (y.c.ordem ?? 1e9)
      || x.c.orgao.localeCompare(y.c.orgao));
}
export const contar = lista => lista.reduce((n, x) => (n[x.c.situacao]++, n), { aberto: 0, andamento: 0, autorizado: 0, previsto: 0 });

// Lista vazia: qual filtro, afrouxado sozinho, traz mais concursos.
export function afrouxar(p, catalogo, hoje) {
  const tentativas = [
    ['ufs', 'Ver também outros estados', { ...p, ufs: [], mudaEstado: true }],
    ['salario', 'Tirar o salário mínimo', { ...p, salarioMin: 0 }],
    ['areas', 'Ver todas as áreas', { ...p, areas: AREAS.map(a => a[0]).filter(a => a !== 'militar' || (p.regimes || []).includes('militar')) }],
  ].filter(([k]) => (k === 'ufs' && (p.ufs || []).length) || (k === 'salario' && p.salarioMin > 0) || k === 'areas');
  return tentativas.map(([campo, rotulo, q]) => ({ campo, rotulo, n: listar(q, catalogo, hoje).length }))
    .filter(x => x.n > 0).sort((a, b) => b.n - a.n);
}

export function resumoPerfil(p) {
  const partes = [(p.areas || []).map(rotuloArea).join(', '), (ESCOLARIDADES.find(x => x[0] === p.escolaridade) || [, ''])[1]];
  partes.push((p.ufs || []).length ? p.ufs.join(', ') + (p.mudaEstado ? ' (aceita mudar)' : '') : 'Todo o país');
  if (p.salarioMin > 0) partes.push('a partir de ' + reais(p.salarioMin));
  return partes.filter(Boolean).join(' · ');
}

/* ---------- acompanhar e avisos ----------
   estado = { acompanhando:{id:true}, conhecidos:{id:situacao}, vistos:{chave:true} }
   "conhecidos" é a foto do que o aluno já viu na lista; o primeiro acesso só
   tira a foto (não faz sentido avisar "12 novos" para quem acabou de chegar). */
export function estadoVazio() { return { acompanhando: {}, conhecidos: {}, vistos: {} }; }

export function avisos(p, est, catalogo, hoje) {
  const E = { ...estadoVazio(), ...(est || {}) }, saida = [];
  const porId = Object.fromEntries((catalogo || []).filter(itemValido).map(c => [c.id, c]));
  if (Object.keys(E.conhecidos).length && (!p.avisos || p.avisos.novos !== false)) {
    const novos = listar(p, catalogo, hoje).filter(x => !(x.c.id in E.conhecidos)).map(x => x.c.id);
    if (novos.length) saida.push({ tipo: 'novos', ids: novos, chave: 'novos:' + novos.slice().sort().join(',') });
  }
  for (const id of Object.keys(E.acompanhando)) {
    const c = porId[id]; if (!c) continue;
    const antes = E.conhecidos[id];
    if (antes && antes !== c.situacao) saida.push({ tipo: 'mudou', id, de: antes, para: c.situacao, chave: `mudou:${id}:${c.situacao}` });
    if ((!p.avisos || p.avisos.prazo !== false) && c.situacao === 'aberto' && c.inscricoesAte) {
      const d = diasAte(c.inscricoesAte, hoje);
      if (d >= 0 && d <= 7) saida.push({ tipo: 'prazo', id, dias: d, chave: `prazo:${id}:${d <= 2 ? 2 : 7}` });
    }
  }
  return saida.filter(a => !E.vistos[a.chave]);
}

// Marcar como visto: guarda a chave e atualiza a foto do que mudou.
export function marcarVisto(est, aviso, catalogo) {
  const E = { ...estadoVazio(), ...(est || {}) };
  const porId = Object.fromEntries((catalogo || []).map(c => [c.id, c]));
  const vistos = { ...E.vistos, [aviso.chave]: true }, conhecidos = { ...E.conhecidos };
  for (const id of aviso.ids || [aviso.id]) if (porId[id]) conhecidos[id] = porId[id].situacao;
  return { ...E, vistos, conhecidos };
}

// Foto do que está na lista agora (primeiro acesso, ou depois de ver os novos).
export function conhecer(est, lista) {
  const E = { ...estadoVazio(), ...(est || {}) }, conhecidos = { ...E.conhecidos };
  for (const { c } of lista) if (!(c.id in conhecidos)) conhecidos[c.id] = c.situacao;
  return { ...E, conhecidos };
}

export function alternarAcompanhar(est, c) {
  const E = { ...estadoVazio(), ...(est || {}) }, acompanhando = { ...E.acompanhando };
  if (acompanhando[c.id]) delete acompanhando[c.id]; else acompanhando[c.id] = true;
  return { ...E, acompanhando, conhecidos: { ...E.conhecidos, [c.id]: E.conhecidos[c.id] || c.situacao } };
}

// Poda: vistos de concursos que sumiram do catálogo não precisam ficar.
export function podar(est, catalogo) {
  const E = { ...estadoVazio(), ...(est || {}) }, ids = new Set((catalogo || []).map(c => c.id));
  const manter = o => Object.fromEntries(Object.entries(o).filter(([k]) => ids.has(k)));
  const vistos = Object.fromEntries(Object.entries(E.vistos).filter(([k]) => k.startsWith('novos:') ? k.slice(6).split(',').every(i => ids.has(i)) : ids.has(k.split(':')[1])));
  return { acompanhando: manter(E.acompanhando), conhecidos: manter(E.conhecidos), vistos };
}

// Dados para abrir a criação de trilha já preenchida.
export function dadosTrilha(c) {
  const generico = /^v[aá]rios cargos/i.test(c.cargo) || (c.cargos || []).length > 1;
  return { nome: (generico ? c.orgao : `${c.orgao} · ${c.cargo}`).slice(0, 120), cargo: generico ? '' : c.cargo, banca: c.banca || '', dataProva: c.dataProva || '',
    semEdital: !['aberto', 'andamento'].includes(c.situacao), editalUrl: c.editalUrl || (['aberto', 'andamento'].includes(c.situacao) ? c.fonte.url : '') };
}

export const diasAteInscricao = (c, hoje) => (c.inscricoesAte ? diasAte(c.inscricoesAte, hoje) : null);
