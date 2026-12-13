# Alerta de concursos — requisitos e jornada (versão inicial)

Escrito em 10/12/2026 a partir do protótipo `prototipo/radar-concursos.html`, das decisões do Victor registradas no `RETOMADA.md` (sessão "Radar de concursos") e do BACKLOG item 19. Ramo: `feature/radar-concursos`.

Escopo escolhido pelo Victor em 10/12: **versão enxuta testável** (perfil por área e preferências → concursos que combinam → detalhe → acompanhar e avisos dentro do app → criar trilha). PDF do LinkedIn, currículo, ditado, e-mail e as telas ⑦–⑬ ficam para as próximas rodadas.

---

## 1. Problema e resultado

| | |
|---|---|
| **Quem** | Aluno que quer passar num concurso e ainda **não escolheu qual**, ou que já estuda para um e quer saber o que mais combina com ele. Usa mais o celular, em momentos curtos. |
| **Dor** | Descobre concurso tarde (edital já saiu), em sites de notícia cheios de anúncio, e não sabe se combina com a formação, o estado e o salário que aceita. |
| **Resultado do aluno** | Em até 2 minutos, ver uma lista curta de concursos que combinam com ele, entender **por que** cada um combina e **de onde** veio a informação, e começar a estudar para um deles. |
| **Resultado do produto** | Mais alunos criando a primeira trilha (hoje o aluno precisa chegar com o edital na mão) e voltando ao app por causa dos avisos. |
| **Restrições** | Projeto gratuito (sem Blaze, sem cron no Firebase); nada de agregadores (Lei 9.610); respeitar robots.txt (FCC, IBFC fora); IA nunca inventa: dado sem fonte não entra; nunca "chance de passar". |

**Como saber se deu certo (piloto):**
- % de alunos que abrem o alerta e concluem o perfil (meta inicial: 70%).
- % que tocam em "Criar trilha" a partir de um concurso (meta: 25%).
- % que marcam pelo menos um concurso para acompanhar (meta: 40%).
- Tempo até ver a primeira lista (meta: menos de 2 minutos).
- Reportes de "concurso errado ou desatualizado" (meta: queda a cada rodada de coleta).

Metas são hipóteses para medir no piloto, não promessas.

---

## 2. Escopo da versão inicial

**Entra**
1. **Perfil em 2 passos** (área e escolaridade; onde e como), editável a qualquer momento.
2. **Lista "Para você"** com filtros por situação: Aberto, Autorizado, Previsto.
3. **Cartão** com motivo da combinação, fonte e data da informação.
4. **Detalhe do concurso** com linha do tempo (o que já aconteceu, o que falta), fonte oficial e as ações Criar trilha e Acompanhar.
5. **Acompanhar** concursos e **avisos dentro do app** (novo concurso que combina, mudança de situação de um acompanhado, inscrição acabando em 7 e 2 dias).
6. **Criar trilha** a partir do concurso: abre a criação de trilha que já existe, com nome, cargo e banca preenchidos.
7. **Catálogo com fonte**: arquivo de concursos gerado por um script de coleta (planilha do Ministério da Gestão e lista "em andamento" da FGV), cada item com fonte, link e data. Vunesp (recusou o robô com 403 em 10/12) e Cesgranrio (lista passou a ser montada por JavaScript) ficaram para depois.

**Fica para depois** (BACKLOG 19): leitura do PDF do LinkedIn e do currículo, ditado/bagagem, coleta diária automática (Worker da Cloudflare), DOU pelo INLABS, diários de RJ e SP, busca aberta, Cebraspe, e-mail e WhatsApp, matérias que mais caíram, núcleo comum entre trilhas, simulado e caminho mais rápido.

---

## 3. Jornada

```
Onde começa                 Perfil (2 passos)            Lista "Para você"          Detalhe                 Ação
─────────────               ─────────────────            ─────────────────          ───────                 ────
Minhas trilhas (sem trilha) → Área e escolaridade   →     12 concursos, filtros  →  Linha do tempo,    →   Criar trilha (assistente
Menu › Alerta de concursos    Onde e como                 Aberto/Autor./Previsto    motivo e fonte          já preenchido)
Selo no menu (nº de avisos)     (pode pular o 2º)           Motivo + fonte no cartão                          Acompanhar → avisos
```

**Entradas**
- **Sem trilha** (aluno novo): em "Minhas trilhas" e no 1º passo da criação de trilha: *"Ainda não escolheu o concurso? Veja os que combinam com você."*
- **Com trilha**: item **Alerta de concursos** no grupo *Acompanhar* do menu, com selo numérico quando há aviso não lido.
- **Visitante sem conta**: usa tudo, mas o perfil e o que acompanha ficam só neste aparelho; o app avisa isso uma vez.

**Saídas e recuperação**
- Voltar sempre leva à tela anterior (botão da tela e o voltar do navegador/celular).
- Sair no meio do perfil guarda o que já foi preenchido.
- Nenhum concurso combina → mostrar o que afrouxar ("Nenhum em RJ acima de R$ 6 mil. Ver também Nacional?"), nunca uma tela vazia.

---

## 4. Telas, estados e textos

### 4.1 Perfil — passo 1 de 2: "O que você quer fazer?"
- **Área de interesse** (chips, várias): Administrativa, Tribunais, Fiscal, Controle, Policial e segurança, Bancária, Saúde, Educação, TI, Jurídica, Engenharia, Militar.
- **Escolaridade** (uma): Médio, Técnico, Superior (com campo opcional "Curso", ex.: Direito, Sistemas de Informação).
- **Cargo específico** (opcional, texto): ex.: "Analista judiciário".
- Botão **Continuar** só ativo com pelo menos 1 área e a escolaridade. Abaixo do botão, quando inativo: "Escolha pelo menos uma área e a escolaridade."

### 4.2 Perfil — passo 2 de 2: "Onde e como?"
- **Estados** (chips com siglas + "Nacional"), padrão: nenhum = todos.
- **Aceita mudar de estado** (sim/não).
- **Regime**: Presencial, Híbrido/teletrabalho, Militar (várias; padrão: civis).
- **Salário mínimo**: Tanto faz, R$ 3 mil, R$ 6 mil, R$ 10 mil.
- Botões **Ver concursos** e **Pular este passo** (usa "todos").
- Texto de transparência (fixo, curto): *"Usamos só estas respostas para escolher os concursos. Ficam na sua conta e você apaga quando quiser em Alerta de concursos › Editar perfil."*

### 4.3 Lista "Para você"
- Cabeçalho: *"12 concursos para você · lista atualizada em 10/12"* + **Editar perfil**.
- Abas com contagem (só as que têm concurso): **Todos · Abertos · Em andamento · Autorizados · Previstos · Acompanhando**.
- **Cartão** (ordem: situação → nome → dados → motivo → fonte):
  - Selo de situação com cor **e texto** (não só cor): `ABERTO · inscrições até 15/01`, `AUTORIZADO · Diário Oficial de 02/12`, `PREVISTO · notícia de 20/11`.
  - Órgão · cargo; banca · UF · salário · vagas (o que não houver fica de fora, sem "N/D").
  - **Combina**: até 3 motivos com ✓ ("Superior em qualquer área", "Você marcou RJ", "Acima de R$ 6 mil"); e um ⚠ quando há ressalva ("Salário não informado").
  - Rodapé: *"Fonte: Ministério da Gestão, planilha de 19/02/2026"* (link externo).
  - Ação secundária no cartão: **Acompanhar** (alterna para **Acompanhando ✓**).
- **Ordem**: abertos com inscrição mais próxima de acabar primeiro; depois autorizados (mais recente); depois previstos. Dentro de cada, quem combina mais vem antes.
- **Estados da lista**:
  - *Carregando*: esqueleto de 3 cartões + "Buscando concursos…".
  - *Erro*: "Não consegui carregar a lista de concursos. Confira a internet e tente de novo." + **Tentar de novo**.
  - *Nenhum combina*: "Nenhum concurso aberto, autorizado ou previsto combina com tudo o que você marcou." + atalhos para afrouxar o filtro mais restritivo + **Editar perfil**.
  - *Lista antiga* (coleta com mais de 15 dias): aviso discreto "A lista foi atualizada em 19/11. Confira a data no site oficial antes de se inscrever."

### 4.4 Detalhe do concurso
- Título, selo de situação e dados.
- **Linha do tempo** (só o que tem fonte; o que falta aparece como "aguardando"): Autorizado → Banca definida → Edital → Inscrições → Prova.
- **Por que combina** (todos os motivos) e **o que não combina** (ressalvas).
- **De onde veio**: nome da fonte, data, link "Ver na fonte oficial" (abre em nova aba). Para *Previsto*: "Pode não acontecer. Não é edital."
- Ações: **Criar trilha para este concurso** (principal) e **Acompanhar** (secundária).
- Para aberto com edital: a criação de trilha pede o PDF do edital (link direto para a fonte).
- Para autorizado/previsto: a trilha nasce "sem edital" com data estimada; quando o edital sair, o aviso chama para trocar de edital (já existe na v1.14).

### 4.5 Avisos (dentro do app)
- Seção **Avisos** no topo da tela do alerta, só quando houver algo novo:
  - 🆕 "2 concursos novos combinam com você."
  - 📢 "Concurso que você acompanha mudou: TRT X passou de autorizado para edital publicado."
  - ⏳ "Inscrições do TRT X acabam em 2 dias (12/12)."
- Cada aviso leva ao detalhe; **Marcar como visto** some com ele. Selo no menu com o número de avisos não vistos.
- **Preferências de aviso** (em Editar perfil): novos que combinam (liga/desliga), mudança nos acompanhados (sempre ligado), prazo de inscrição (7 e 2 dias).
- Notificação do navegador só reaproveitando a permissão já dada em Conta › Lembretes; nunca pedir permissão logo na primeira tela.

---

## 5. Heurísticas de Nielsen aplicadas

| # | Heurística | Como a versão inicial atende |
|---|---|---|
| 1 | **Visibilidade do status** | Data da última atualização da lista no topo; "passo 1 de 2" no perfil; contagem por situação nas abas; "Acompanhando ✓" muda na hora; aviso quando a lista está antiga. |
| 2 | **Correspondência com o mundo real** | Palavras do concurseiro: *aberto, autorizado, previsto, edital, banca, inscrições*. Datas em dd/mm. Salário em "R$ 6 mil". Nada de "match score". |
| 3 | **Controle e liberdade** | Perfil editável a qualquer momento; pular o passo 2; deixar de acompanhar em um toque; voltar do navegador funciona; marcar aviso como visto é reversível (continua no detalhe). |
| 4 | **Consistência e padrões** | Mesmos chips, botões, abas e cartões do app (`css/app.css`); mesmo nome em todo lugar ("Alerta de concursos"); cores de situação sempre iguais. Não confundir com o item **Concurso** (panorama da trilha aberta): o novo item fica com outro ícone e nome. |
| 5 | **Prevenção de erros** | Botão Continuar só ativo com o mínimo; nada de digitar estado ou salário (só escolher); Criar trilha já preenchido evita digitar o cargo errado; aviso "Previsto pode não acontecer" antes de criar trilha. |
| 6 | **Reconhecer em vez de lembrar** | Motivo da combinação escrito no cartão (o aluno não precisa lembrar o que marcou); resumo do perfil no topo da lista ("Tribunais, Fiscal · Superior · RJ, SP · a partir de R$ 6 mil"). |
| 7 | **Flexibilidade e eficiência** | Quem já tem perfil cai direto na lista; filtros por situação em um toque; atalho para afrouxar filtro na lista vazia; quem só quer avisos acompanha e não precisa voltar à lista. |
| 8 | **Estética e design minimalista** | Cartão com no máximo 3 motivos; dados ausentes somem em vez de "não informado"; detalhe completo só no detalhe. |
| 9 | **Reconhecer, diagnosticar e recuperar erros** | Mensagens dizem o que houve e o que fazer ("Confira a internet e tente de novo"); lista vazia explica o filtro que barrou e oferece afrouxar. |
| 10 | **Ajuda e documentação** | Um "Como funciona" curto (de onde vêm os dados, o que é cada situação, por que não damos chance de passar) e um guia na Central de ajuda. |

---

## 6. Acessibilidade (WCAG 2.2 AA como referência)

- Situação com **texto e cor** (nunca só cor); contraste mínimo 4,5:1.
- Chips são botões com `aria-pressed`; abas com `role="tablist"`; selo do menu com texto acessível ("3 avisos").
- Área de toque ≥ 44 px; tudo navegável por teclado com foco visível; foco vai para o título ao trocar de tela.
- Links externos avisam "abre em nova aba".
- Avisos novos anunciados com `aria-live="polite"`.

---

## 7. Dados, privacidade e transparência (LGPD)

**O que o aluno informa**: áreas, escolaridade, curso (opcional), cargo (opcional), estados, regime, salário mínimo, concursos acompanhados, avisos vistos. **Nada de documento, currículo ou áudio nesta versão.**

**Onde fica**: na conta do aluno no Firestore (`users/{uid}/radar/perfil`), protegido pela regra que já existe (só o dono lê e escreve; o administrador lê, como diz o aviso de privacidade). Visitante: só no aparelho (`localStorage`).

**Para que**: só para escolher e ordenar os concursos e gerar os avisos. Não é enviado à IA nem a terceiros nesta versão; a combinação é calculada no próprio aparelho.

**Como apagar**: botão **Apagar meu perfil do alerta** em Editar perfil (apaga o documento e o que acompanha). Excluir a conta apaga tudo.

**A fazer antes de publicar**: incluir o alerta em `privacidade.html` (o que guarda, para que, como apagar) e as fontes públicas usadas.

**O que nunca faz**: raspar LinkedIn; ler sites que proíbem robôs (FCC, IBFC); copiar agregadores; mostrar "chance de passar"; mostrar concurso sem fonte.

---

## 8. Catálogo de concursos

Arquivo `data/concursos.json` gerado por `ferramentas/coletar-concursos.mjs` (roda no computador do Victor por enquanto; vai para o Cron do Worker numa próxima versão). Cada item:

| Campo | Exemplo | Obrigatório |
|---|---|---|
| `id` | `mgi-2026-02-19-0042` | sim |
| `orgao`, `cargo` | "INSS", "Técnico do Seguro Social" | sim |
| `situacao` | `aberto` · `andamento` (edital publicado, fase não informada pela fonte) · `autorizado` · `previsto` | sim |
| `areas` | `["administrativa"]` | sim (inferida por regra do cargo/órgão) |
| `escolaridade` | `medio` · `tecnico` · `superior` | quando a fonte traz |
| `uf` | `["RJ"]` ou `["BR"]` (nacional) | quando a fonte traz |
| `banca`, `vagas`, `salario`, `inscricoesAte`, `dataProva` | | quando a fonte traz |
| `fonte` | `{nome, url, data}` | **sim** — sem fonte não entra |
| `historico` | `[{situacao, data, fonte}]` | para a linha do tempo |

Regras: a coleta **nunca inventa** campo ausente; inferências (área a partir do cargo) são marcadas e testadas; item que some da fonte passa a "encerrado" e sai da lista.

---

## 9. Regras de combinação (calculadas no aparelho)

- **Barra** (não aparece): escolaridade exigida acima da do aluno; UF fora dos estados marcados quando ele não aceita mudar (nacional sempre passa); salário informado abaixo do mínimo; regime militar quando ele não marcou militar.
- **Barra também**: área fora das marcadas, a não ser que o cargo digitado apareça no concurso (lista curta; a lista vazia oferece "Ver todas as áreas").
- **Conta a favor** (vira motivo): área marcada; estado marcado; salário acima do mínimo; cargo digitado aparece no cargo (ou na lista de cargos) do concurso; curso aparece no requisito.
- **Ordem dentro da mesma situação**: "Combina muito" primeiro; depois o que a fonte confirma (cargo, área, estado marcado) contra o que falta na fonte; depois a ordem da banca (mais novos primeiro).
- **Ressalva** (⚠, não barra): salário, UF ou escolaridade não informados na fonte.
- **Nível**: "Combina muito" (área + estado/nacional + salário ok) ou "Combina" (passou nos filtros). Nunca percentual.

---

## 10. Critérios de aceite

1. Aluno sem trilha chega ao alerta pela tela "Minhas trilhas" e vê a lista em até 2 passos.
2. Continuar do passo 1 só ativa com área e escolaridade; o passo 2 pode ser pulado.
3. Todo cartão mostra situação em texto, pelo menos um motivo e a fonte com data.
4. Nenhum concurso aparece se a escolaridade exigida for maior que a do aluno ou o salário informado for menor que o mínimo.
5. Lista vazia oferece afrouxar o filtro e editar o perfil.
6. Acompanhar e deixar de acompanhar refletem na hora e sobrevivem a recarregar a página.
7. Concurso acompanhado que muda de situação gera aviso; inscrição a 7 e a 2 dias do fim gera aviso; aviso visto não volta.
8. Criar trilha abre o assistente com nome, cargo e banca preenchidos.
9. Visitante usa tudo sem conta e vê o aviso de que nada é salvo na nuvem.
10. "Apagar meu perfil do alerta" apaga perfil, acompanhados e avisos.
11. Testes automáticos das regras (combinação, ordem, avisos) passam junto com os testes que já existem.

---

## 11. Perguntas em aberto

- Nome no menu: **"Alerta de concursos"** (pedido do Victor) cobre também a descoberta? Alternativa: "Concursos para você". Testar no piloto.
- Coleta: com que frequência o Victor roda o script até o Worker existir (sugestão: segunda e quinta)?
- Previsto por notícia precisa de revisão humana antes de entrar: quem revisa no piloto?

---

## 12. Situação em 10/12/2026 (ramo `feature/radar-concursos`, nada publicado)

**Feito e testado:** regras (`js/nucleo/radar.js`, 22 testes), coleta (`ferramentas/coletar-concursos.mjs` + leitor de .xlsx sem dependência, 5 testes), catálogo real em `data/concursos.json` (123 concursos: 12 autorizados do Ministério da Gestão, 111 em andamento na FGV), telas (`js/alerta.js`, `css/app.css`), entradas em Minhas trilhas, no passo 1 da criação de trilha e no menu (Acompanhar › Alerta de concursos, com selo), voltar do navegador, visitante no aparelho, conta no Firestore (`users/{uid}/alerta/atual`, coberto pela regra que já existe). Testado no navegador como visitante (perfil, lista, detalhe, acompanhar, avisos simulados, criar trilha, celular). Suíte inteira: 278 testes passando.

**Limites conhecidos:**
- A FGV chama de "em andamento" concursos que já estão em nomeação; tiramos os de ano antigo no título, mas alguns de 2025 sem ano no título continuam (ex.: TJRJ servidores). Por isso o cartão diz "edital publicado" e o detalhe manda conferir a fase na banca.
- Dois concursos do mesmo órgão aparecem com o mesmo nome (ex.: dois do TJRJ); só o detalhe e a fonte diferenciam.
- Concursos federais autorizados não têm estado nem salário na planilha: aparecem com ressalva.
- Login com conta não foi testado em localhost (o App Check do Firebase recusa, 403, como já acontecia); só o modo visitante.
- A coleta roda à mão (`node ferramentas/coletar-concursos.mjs`); o Cron do Worker fica para a próxima versão.

**Antes de publicar:** incluir o alerta em `privacidade.html`; rodar a coleta no dia; versão no rodapé e em `js/ajuda.js`; guia na Central de ajuda; ok do Victor.
