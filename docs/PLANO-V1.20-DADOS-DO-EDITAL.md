# Plano técnico da v1.20: dados reais do edital no Alerta de concursos

Escopo fechado com o Victor em 13/12/2026 (opção A). Ramo: `feature/radar-concursos` (pasta `sipc-radar/`).

## 1. Objetivo

Hoje nenhum dos 123 concursos do catálogo tem salário, e só os 12 do Ministério da Gestão têm nomes de cargo. Por isso o filtro de salário e o "combina com você" ficam no escuro.

A v1.20 faz a coleta ler o edital de cada concurso uma vez e preencher, **por cargo**: nome, escolaridade, **formação exigida** (quais cursos de graduação, especialização, experiência, registro em conselho; pedido do Victor em 13/12), salário inicial e vagas. Cada valor guarda o trecho do edital que o prova e, sem trecho, o valor fica de fora (regra que já está em `validarEdital`). O alerta passa a combinar o aluno com o **cargo**, e não com o concurso inteiro.

**Fora da v1.20:** Cron e coleta automática (opção B), DOU/INLABS, novas bancas, PDF do LinkedIn e currículo (opção C), histórico do concurso (opção D).

## 2. Como fica o fluxo

```
coletar-concursos.mjs (no PC do Victor, à mão, como hoje)
  ├─ Ministério da Gestão (.xlsx)  → autorizados, sem edital: não lê nada novo
  └─ FGV "em andamento"            → para cada concurso:
        1. abre a página do concurso e acha o link do edital (o retificado mais novo, se houver)
        2. baixa o PDF; calcula o SHA-256
        3. já lido com o mesmo hash? usa o cache e não chama a IA
        4. senão: texto por página (pdf.js) → lerEdital() → cargos com trechos
        5. grava no cache data/editais/<id>.json
  → data/concursos.json (catálogo leve: cargos sem trechos + resumo)
```

## 3. Decisões técnicas

### 3.1 Onde a IA roda na coleta

**Decidido (14/12, Victor):** chave da API do Gemini só no PC do Victor (opção 1 abaixo).

| | **1. Chave local no PC do Victor** (decidida) | 2. No Worker da Cloudflare |
|---|---|---|
| Como | `%USERPROFILE%\.sipc\gemini.json`, lida pela ferramenta; nunca no repositório | Segredo do Worker (`wrangler secret`), coleta no Cron |
| Trabalho | Pequeno: só a ferramenta Node | Grande: o Worker precisa gravar o catálogo em algum lugar (KV, Firestore ou commit no GitHub com token) |
| PDF de 100 páginas | Sem limite de processamento | O plano grátis do Worker tem limite de CPU por execução, e ler um PDF grande com pdf.js pode passar disso (a testar) |
| Automático | Não (igual a hoje) | Sim |
| Risco da chave | Fica só no PC dele | Fica na Cloudflare; quem acessa a conta acessa a chave |

**Por que a 1 agora:** o objetivo da v1.20 é o dado certo, não a automação. A função `lerEdital(paginas, gerarJSON)` já recebe a IA como parâmetro, então a mesma leitura vai para o Worker na opção B sem ser reescrita.

**Cuidados com a chave:**
- O Victor cria a chave no Google AI Studio, no projeto do Firebase. Na Google Cloud, restringe a chave à "Generative Language API".
- Nunca colar a chave no chat.
- Edital é documento público e nenhum dado de aluno vai para a IA, então usar o nível gratuito não cria problema de LGPD.

### 3.2 Texto do PDF no Node

Duas opções:
- **`pdfjs-dist` como dependência só de desenvolvimento**, na mesma versão do site (3.11.174). Reaproveita `textoDaPagina` de `js/nucleo/textopdf.js`, então coleta e app leem o PDF do mesmo jeito.
- `pdftotext`: está instalado aqui, mas o texto sai diferente do que o app lê, e não estaria no outro computador.

**Recomendado:** `pdfjs-dist`. Não vai para o site: o `package.json` continua sem dependência de produção.

### 3.3 Modelo e formato

- Modelo `gemini-3.5-flash-lite`, com reserva `gemini-3.1-flash-lite` (os mesmos do app).
- Saída estruturada (`responseSchema`), como na correção v1.19.2. Esse formato deu 2 de 2 respostas válidas nas questões.
- Pausa entre chamadas e nova tentativa com espera quando vier 429 (cota).
- Na 1ª coleta são cerca de 111 editais × até 3 chamadas. Depois, só os editais novos ou retificados.

### 3.4 Cache e retificação

- Arquivo `data/editais/<id>.json` com: URL do PDF, hash, data da leitura, modelo, cargos **com trechos** e página, e descartes.
- O hash mudou (edital retificado)? Lê de novo e registra no `historico` do concurso: `{ situacao: 'retificado', data, fonte }`.
- Esse cache também alimenta a tela de detalhe, que mostra os trechos. Assim o catálogo, carregado por todo aluno, continua leve. Hoje ele tem 84 KB; a meta é ficar abaixo de ~200 KB.

### 3.5 Catálogo (`data/concursos.json`): campos novos

```json
{
  "cargos": ["Delegado de Polícia", "Agente de Polícia Judiciária"],
  "cargosEdital": [
    { "nome": "Delegado de Polícia", "escolaridade": "superior", "requisito": "Bacharel em Direito", "salario": 26876, "vagas": 0 },
    { "nome": "Agente de Polícia Judiciária", "escolaridade": "superior", "requisito": "", "salario": 9008, "vagas": 0 }
  ],
  "salarioMin": 9008, "salarioMax": 26876, "niveis": ["superior"],
  "edital": { "url": "https://…pdf", "lidoEm": "2026-12-14", "porIA": true }
}
```

`itemValido` continua exigindo fonte. `cargosEdital` só entra se o arquivo de cache existir com os trechos.

### 3.5.1 Formação exigida por cargo (pedido do Victor, 13/12)

Hoje `requisito` é um texto curto (até 120 caracteres). Ele passa a ser um bloco estruturado. Cada parte tem o próprio trecho do edital no cache, e o que não tiver trecho cai:

```json
"formacao": {
  "graduacao": ["Ciência da Computação", "Sistemas de Informação", "Análise e Desenvolvimento de Sistemas"],
  "qualquerGraduacao": false,
  "textoEdital": "diploma de curso superior em Ciência da Computação, Sistemas de Informação ou Análise e Desenvolvimento de Sistemas",
  "especializacao": "",
  "experiencia": "2 anos de experiência na área",
  "registro": "",
  "outros": ["CNH categoria B"]
}
```

- **`textoEdital` sempre aparece na tela**, porque edital escreve "ou área correlata", "qualquer curso da área de TI", "reconhecido pelo MEC". A lista `graduacao` ajuda no filtro, mas quem decide é o texto.
- "Qualquer curso superior" vira `qualquerGraduacao: true`.
- Registro em conselho (OAB, CRC, CREA, CRM…), experiência mínima, especialização ou pós, CNH, idade e altura (carreiras policiais) ficam em campos próprios.
- O pedido à IA (`pedidoEdital`) ganha esses campos. O limite de tokens sobe se as listas de curso forem longas: medir na etapa 3.

### 3.6 Combinação por cargo (`js/nucleo/radar.js`)

Hoje `avaliar(p, c)` olha o concurso inteiro. Quando houver `cargosEdital`, cada cargo é avaliado (escolaridade, salário mínimo, cargo procurado):

- O concurso passa se **algum cargo** passa. O cartão diz "2 cargos para o seu perfil" e mostra o melhor.
- Um concurso com delegado (superior) e agente (médio) não some para quem tem ensino médio.
- O salário do cargo vale mais que o do concurso. Sem salário no edital, aparece a ressalva "Salário não informado no edital", sem tirar o concurso da lista (como hoje).
- **Curso do aluno** (campo `curso`, que já existe no perfil):
  - se bate com a lista do cargo, ou se o cargo aceita qualquer graduação, vira motivo: "Aceita formação em Direito";
  - se não bate, vira **ressalva, não exclusão**: "Pede formação em Ciência da Computação ou Sistemas de Informação; confira se o seu curso vale". Motivo: nomes de curso variam e o edital aceita "área correlata", e esconder um concurso que o aluno poderia fazer é pior do que mostrar com aviso.
  - O mesmo vale para registro em conselho e experiência: aparecem como "Exige registro na OAB", sem tirar o concurso da lista.
- Sem `cargosEdital` (autorizados e editais que não deu para ler), a regra é a de hoje.
- Continua valendo: **nunca** "chance de passar", nunca percentual.

### 3.7 Telas (`js/alerta.js`)

- **Cartão:** faixa de salário ("R$ 9 mil a R$ 26,9 mil") e níveis exigidos.
- **Detalhe:** tabela de cargos (nome, escolaridade, salário, vagas ou "cadastro de reserva"). Cada cargo abre um bloco **"Quem pode se inscrever"** com: graduação aceita (texto do edital), especialização, experiência, registro em conselho e outros requisitos. Quando o aluno informou o curso, o bloco mostra "Seu curso: Direito — aparece na lista" ou "não aparece na lista; confira no edital". Cada valor tem "Ver no edital", que abre o trecho e a página. Aviso fixo: "Lido do edital com ajuda de IA. Confira sempre no edital oficial." com link para o PDF.
- **Filtro de salário:** passa a funcionar de verdade com as faixas e o valor digitado que já estão no ramo.
- Estados: edital não lido, lido sem salário, e lido com descartes (mostra só o que tem prova).

### 3.8 Privacidade e transparência

Em `privacidade.html`, na seção "Alerta de concursos", acrescentar:
- cargos, salário e vagas são lidos dos editais públicos por IA (Google Gemini);
- nenhum dado do aluno vai para essa leitura;
- cada número tem o trecho do edital como prova;
- erros podem ser avisados pelo Reportar.

Atualizar também o guia "Alerta de concursos" em `js/ajuda.js` e as Novidades.

## 4. Etapas (cada uma com testes antes de seguir)

| # | Etapa | Arquivos | Pronto quando |
|---|---|---|---|
| 1 | Achar o link do edital na página da FGV (o retificado mais novo) | `coletar-concursos.mjs` + fixture HTML | Teste com as páginas de DPE-RJ, Dataprev, TJPB, PC-PR e Macaé (sem edital) |
| 2 | PDF → páginas no Node com `pdfjs-dist` + `textoDaPagina` | `ferramentas/pdf-node.mjs` | Mesmo texto que o app lê, na fixture de Italva |
| 3 | Cliente do Gemini para Node (chave local, `responseSchema`, reserva, 429) | `ferramentas/gemini-node.mjs` | Teste com IA falsa; erro claro se faltar a chave |
| 4 | Cache por hash + histórico de retificação | coleta + `data/editais/` | 2ª coleta não chama a IA; hash novo relê |
| 5 | Catálogo com `cargosEdital` e resumo | coleta | Tamanho medido; `itemValido` aprova |
| 5b | Formação exigida no pedido à IA e na validação (cursos, especialização, experiência, registro, outros) | `editalconcurso.js` + testes | Nos 4 editais de teste, os cursos batem com o PDF; nada sem trecho |
| 6 | Combinação por cargo e por curso | `radar.js` + testes | Casos: concurso misto médio e superior, salário abaixo do mínimo num cargo só, curso fora da lista (ressalva), "qualquer graduação", sem edital |
| 7 | Telas: cartão, detalhe com trechos, filtro | `alerta.js`, CSS | Conferido no navegador, desktop e celular, com teclado |
| 8 | Privacidade, ajuda, Novidades, EVOLUCOES, `node ferramentas/versao.mjs 1.20` | docs | `npm test` passando |
| 9 | **Conferência humana:** o Victor confere 10 editais sorteados contra o PDF | relatório da coleta | Erros anotados; publica só com o ok dele |

**Medida de qualidade** (relatório da coleta):
- quantos editais foram lidos;
- quantos cargos têm salário, escolaridade e vagas;
- quantos valores foram descartados por falta de trecho;
- na amostra conferida, quantos valores estavam errados. **Meta: zero.** Um dado faltando é aceitável; um dado errado não.

## 5. O que depende do Victor

1. **Criar a chave da API do Gemini** e guardar em `%USERPROFILE%\.sipc\gemini.json`, no formato `{ "chave": "…" }`. Ele faz isso sozinho, sem colar no chat.
2. **Revogar o token de depuração do App Check** cadastrado em 13/12 para os testes.
3. **Publicar antes a v1.19.2** (questões), que está no ramo `fix/v1.19.2-questoes`. A v1.20 sai depois, a partir da `main` atualizada, para as duas não se sobreporem.
4. Conferir a amostra da etapa 9 e dar o ok para publicar.

## 6. Riscos

- **IA lendo errado:** a prova por trecho já descarta o que não está no texto. Ainda pode errar o cargo de um valor numa tabela; a conferência da etapa 9 serve para pegar isso.
- **PDF escaneado (imagem):** sem texto não há leitura. O concurso fica sem `cargosEdital` e mostra "Veja o edital".
- **FGV muda o HTML:** o teste com fixture quebra e a coleta mantém o cache anterior.
- **Dado envelhecendo:** enquanto não houver Cron (opção B), o dado só é tão novo quanto a última coleta à mão. A tela mostra a data da leitura.
