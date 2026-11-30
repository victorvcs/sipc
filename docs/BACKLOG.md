# SIPC — Backlog de funcionalidades

Pedidos do Victor ainda não implementados. O que já foi feito está em `docs/EVOLUCOES.md`, e as dívidas técnicas em `DEBITO_TECNICO.md`.

Atualizado em 29/11/2026 (item 15 novo; item 14 publicado na v1.9). Os itens 4, 8, 9 e 10 e a parte sem servidor do item 2 entraram na v1.8 (ver `docs/EVOLUCOES.md`).

## Priorização (RICE, 29/11/2026)

Nota = alcance × impacto × confiança ÷ esforço. Alcance é a fração dos alunos do piloto que usa o item, impacto vai de 0,25 a 3 e esforço é contado em semanas. A análise está no histórico da conversa de 29/11.

| Ordem | Item | A | I | C | E | Nota |
|---|---|---|---|---|---|---|
| 1 | 7. Visão geral do concurso (1ª etapa: só edital, com fonte) | 1,0 | 2 | 70% | 1,5 | 0,93 |
| 2 | 5. Juntar "Trilha" e "Minhas trilhas" | 1,0 | 1 | 80% | 1 | 0,80 |
| 3 | 15. Provas anteriores e material de apoio | 0,4 | 2 | 80% | 2 | 0,32 |
| 4 | 16. Ouvir o conteúdo (voz do aparelho) | 0,5 | 1 | 60% | 1 | 0,30 |
| 5 | 3. Trocar edital ou cargo e retificação mudar a data | 0,2 | 2 | 90% | 2 | 0,18 |
| 6 | 13. Simulado (depois do 15) | 0,6 | 2 | 50% | 3 | 0,20 |
| 7 | 1. Outras bancas (parte resolvida pelo 15) | 0,6 | 1 | 70% | 3 | 0,14 |
| 8 | 6. Mapa visual animado | 0,5 | 0,5 | 50% | 2 | 0,06 |
| 9 | 11. Central de ajuda com prints e "Me guiar" | 0,3 | 0,5 | 60% | 2 | 0,05 |
| — | 2. Avisos com o site fechado | 1,0 | 1 | 60% | 1,5 | bloqueado pelo plano pago |

O item 3 fica acima do 13 apesar da nota menor, por recomendação do Claude ainda a confirmar com o Victor. Ele corrige um problema que já acontece (Rodolfo, Anderson) e evita trilha errada. Já o 13 depende do 15 para as questões serem boas.

## 1. Estrutura de outras bancas

**Pedido.** Identificar o que cada banca pede a partir de provas discursivas corrigidas.

**Limite.** A busca na internet da IA não existe no plano gratuito. O caminho é reunir o material de cada banca e guardar no app, como foi feito na FGV.

## 2. Avisos com o site fechado

E-mail ou push automático exigem envio agendado fora do navegador, e o Firebase só oferece isso no plano pago. Hoje quem avisa é a agenda do Google do aluno.

Pedido do Victor em 31/10/2026, na aba Datas: dar mais opções de aviso para cada data, como notificação no navegador, Google Agenda, Outlook e e-mail. WhatsApp ele mesmo considerou improvável, e e-mail já bastaria. **Feito na v1.8:** botão do Outlook e arquivo de calendário (.ics) para qualquer agenda, com alarme. **Continua pendente:** e-mail e push com o site fechado, que dependem do plano pago.

## 3. Editar a trilha depois de criada (completo na v1.14)

Mudar a carga horária e o edital sem recriar a trilha (reporte do Rodolfo). A retificação ainda não altera a data da prova usada no plano.

**Feito na v1.11:** nome, data da prova, horas, dias e questões por tópico (Editar trilha). **Continua pendente:** trocar o edital ou o cargo de uma trilha existente sem perder o progresso, e a retificação mudar a data da prova.

## 5. Rever "Trilha" e "Minhas trilhas" (feito na v1.15, opção C)

Pedido do Victor em 31/10/2026, ao ver as duas telas na v1.7: a trilha de cada concurso (Minhas trilhas) e a trilha da semana (item Trilha do menu) usam o mesmo nome e se confundem. Elas precisam virar uma coisa só, e falta decidir se a visão dos próximos dias faz sentido como tela própria. É uma revisão de usabilidade, com a decisão ainda em aberto.

## 6. Mapa visual mais rico

Pedido do Victor em 31/10/2026, ao ver o Mapa visual de um tópico: o mapa só com caixas de texto está pobre. A ideia é usar imagens, ilustrações ou outras representações gráficas, vindas de algum recurso ou API.

**Limite.** O projeto segue no plano gratuito, então a fonte precisa ser gratuita, ter licença de uso clara e não inventar conteúdo.

**Ideia do Victor em 29/11/2026:** animações, como "gifzinhos", no mapa. Caminho gratuito: animar o próprio mapa (caixas que aparecem em sequência, setas que se desenham, com CSS e SVG) e ícones animados com licença livre (LottieFiles). Gerar imagens por IA é pago no Firebase.

## 7. Visão geral do concurso (1ª etapa na v1.13)

Pedido do Victor em 31/10/2026, ao anexar um edital: depois da leitura, mostrar um resumo do concurso e do cargo. Salário e benefícios saem do próprio edital. Candidatos por vaga, com referência no concurso anterior, editais passados e progressão na carreira, com o salário em cada nível, entram só quando forem públicos.

**Limite.** O que vem do edital já está ao alcance da leitura atual. O resto depende de fonte externa, e a busca na internet da IA não existe no plano gratuito. A IA não pode inventar: dado sem fonte citada fica de fora, e simulação aparece como estimativa.

**Ampliado em 29/11/2026.** Um panorama visual para o aluno decidir se vale a pena fazer aquele concurso: uma linha do tempo da carreira no cargo (entra ganhando X, mais benefícios; níveis e progressão; fim de carreira e aposentadoria), carga horária, regime jurídico, regime de previdência, se tem home office e em que áreas pode trabalhar.

**Rascunho 2 (29/11/2026, `prototipo/panorama-rascunho.html`), pedidos do Victor:**
- Sem a informação no edital, buscar dados públicos: site oficial do órgão, editais anteriores, publicações oficiais. Cada dado leva um selo de origem: **Edital** (azul), **Site oficial do órgão + data** (verde, "confira no órgão") ou **Publicação antiga + ano** (âmbar, "estimativa").
- A carreira do início ao fim (níveis, quando muda, salário em cada um), com destaque visual e a fonte.
- Requisito detalhado por cargo (bacharelado em quê, registro no conselho).
- A referência continua visível (item 2.3, Anexo I). "Conferir no edital" abre o PDF que o aluno anexou em tela cheia, na página certa, com o trecho destacado; fechar volta ao panorama. Motivo: o aluno confere na fonte, e o SIPC não induz ao erro.

**Decisões técnicas pendentes:**
- **Busca na internet:** nos modelos Gemini 3.x a busca do Google **não existe no plano gratuito** (página oficial de preços, 29/11/2026). No pago: 5 mil buscas grátis por mês, depois US$ 14 por mil. O Gemini 2.5 Flash e Flash-Lite teriam até 500 por dia no gratuito, número que veio de um resumo e ainda precisa ser conferido. Em qualquer caso: uma busca por concurso e cargo, guardada para todos os alunos, e a tela mostra as sugestões de busca do Google, como os termos exigem.
- **Testado no projeto `sipc-estudos` em 29/11/2026, pelo site publicado:** Gemini 2.5 Flash e Flash-Lite deram 404 ("no longer available to new users"). Gemini 3.5 Flash-Lite com a busca deu 429 (cota) e, sem a busca, respondeu normalmente. **Conclusão: a busca na internet só funciona no plano pago.** Sem o pago, a carreira completa vem da lei de cargos ou da tabela salarial anexada pelo aluno, ou de um cadastro feito pelo Victor por concurso.
- **Botão "Montar meu plano de estudo"** fixo embaixo, no computador e no celular (pedido do Victor), para o aluno não se perder numa página longa.
- **Decidido pelo Victor (29/11/2026): começar grátis, varrendo as fontes públicas sem API paga.** Desenho proposto:
  - **Proxy próprio e gratuito** (Cloudflare Workers, plano grátis), porque o navegador não pode ler outros sites (CORS). Ele só busca em domínios públicos (`.gov.br`, `.jus.br`, `.leg.br`, `.mp.br`, `.def.br` e o site citado no edital), respeita o robots.txt, tem limite de páginas e guarda o resultado.
  - **Varredura:** o site do órgão tirado do edital (páginas de concursos, servidor, transparência, legislação, links com "vencimento", "plano de cargos", "tabela", "teletrabalho") e os PDFs encontrados. Para prefeituras, o diário oficial pelo Querido Diário (base pública e gratuita). O texto vai para a IA gratuita, sem busca, que devolve cada dado com o trecho, o link e a data. Trecho que não for encontrado no texto baixado fica de fora.
  - **Sem raspar o Google:** os termos de uso proíbem, e ele bloqueia robôs. Entra com a busca paga, depois.
  - **Selo:** "Dados públicos do site do órgão", sempre com o link e a data, para o aluno conferir.
  - **Precisa do Victor:** criar a conta grátis no Cloudflare e fazer o login na hora de publicar o proxy.
- **Limite achado no teste real (29/11/2026, edital de Italva):** sites montados por JavaScript (comum em prefeituras) devolvem a mesma "casca" em qualquer endereço, e o intermediário não roda JavaScript. A v1.13.1 detecta isso, não gasta a IA e avisa o aluno. Para ler esses sites: um navegador no servidor (Cloudflare Browser Rendering; conferir se cabe no plano grátis) ou o diário oficial pelo Querido Diário.
- **PDF para conferir:** o Storage é pago, então o PDF fica só no aparelho do aluno (IndexedDB). Em outro aparelho, o modal mostra o trecho e pede para anexar o edital de novo. Edital em Word ou colado: o modal mostra o texto com o trecho destacado.

**Cuidado.** O edital costuma trazer salário inicial, benefícios, carga horária e atribuições. A progressão, o salário no fim da carreira, o home office e a lotação estão na lei de cargos do órgão, e não no edital. Aposentadoria é estimativa: depende do regime, da previdência complementar e das regras para quem entra depois da reforma de 2019. Cada número mostra a fonte, e o que não tiver fonte aparece como "não informado no edital". A fonte externa (lei de cargos do órgão, enviada pelo aluno, ou busca da IA com fonte, se o plano gratuito permitir) fica para a 2ª etapa.

## 11. Central de ajuda com prints e guias

Pedido do Victor em 31/10/2026, na Central de ajuda: hoje cada assunto é só uma lista de passos. Cada seção e funcionalidade deve ter prints do sistema e a opção "Me guiar", que mostra na tela como funciona.

**Prints sempre atuais.** Quando o sistema mudar, os prints precisam ser atualizados automaticamente. O caminho a avaliar é um script com dados de exemplo que refaz as imagens antes de cada publicação.

## 15. Provas anteriores e material de apoio para as questões (feito na v1.16)

Pedido do Victor em 29/11/2026. Depois de anexar o edital, uma etapa **opcional** pergunta: "Quer adicionar provas anteriores, exercícios ou conteúdos para entendermos como a banca trabalha?". O aluno pode mandar vários arquivos, e eles servem de base para gerar as questões. Se já existirem questões reais da banca, elas são a base. Se não existirem, valem o material anexado e uma busca na internet.

**Onde entra.** O edital entra na criação da trilha, não na criação da conta. A etapa fica logo depois do edital, com um "Pular" visível. Também precisa ficar disponível em Editar trilha, para quem já tem trilha.

**Limites, a decidir com o Victor:**
- **Busca na internet:** a IA não busca na internet no plano gratuito (o mesmo limite dos itens 1 e 7). Sem isso, valem o material anexado e o estilo de banca já guardado no app.
- **Onde ficam os arquivos:** o Cloud Storage do Firebase exige o plano pago. Proposta: ler os arquivos no navegador, como já é feito com o edital, e guardar só um "perfil da banca" (estrutura dos enunciados, comandos, tipo de pegadinha). O arquivo e o texto inteiro nunca são guardados.
- **Direito autoral:** apostila e questão de cursinho ou de agregador têm dono. Elas servem só para entender o estilo, e nada pode ser copiado para as questões geradas. Questão real exibida ao aluno continua só de prova oficial, com a fonte (decisão de 31/10).
- **Compartilhar entre alunos — decidido (29/11/2026): o perfil vale só para a trilha do aluno**, montado na criação da trilha. As questões geradas com esse perfil não podem cair no cache comum (hoje guardado por banca, matéria e tópico, que serve a todos). Abrir o perfil para todos, com revisão do Victor, fica para uma versão futura e daria a base do item 1.
- **Cota da IA:** vários arquivos aumentam o risco de erro 429. Ler o material uma vez só, gerar o perfil e reaproveitá-lo.
- **Transparência:** um texto simples na etapa explica o que é lido, o que fica guardado, o que nunca é guardado e como apagar.

## 16. Ouvir o conteúdo (feito na v1.13, voz do aparelho)

Pedido do Victor em 29/11/2026. Um botão "Ouvir" lê o conteúdo do tópico com voz feminina brasileira, natural (ele pensou numa voz carioca). O aluno muda a velocidade e o jeito da leitura. Serve para quem tem deficiência visual e para quem quer estudar no ônibus. Referência citada por ele: a leitura em voz alta do Notion (a conferir com ele).

**O que o player precisa ter.** Ouvir e pausar, velocidade de 0,75× a 2×, escolha da voz, destaque do trecho que está sendo lido, pular seção e continuar de onde parou. Nas questões, ler o enunciado e as alternativas, nunca o gabarito antes da resposta.

**Dois caminhos, a decidir com o Victor:**
- **Voz do próprio aparelho (gratuito).** A leitura de texto do navegador é grátis, funciona sem internet e não manda o texto a ninguém. As vozes dependem do aparelho: no Edge e no Android, as vozes em português do Brasil são boas, mas não dá para escolher o sotaque carioca. No iPhone, a leitura pode parar com a tela bloqueada.
- **Voz gerada por IA (mais natural).** O áudio fica mais natural e toca com a tela bloqueada. Em troca, exige conta com cobrança no Google Cloud, porque guardar o áudio de cada tópico usa o Storage, que é pago. Se existe cota gratuita de voz por IA no Firebase, ainda falta confirmar.

**Escolha do Victor (29/11/2026): voz por IA.** Pesquisado no mesmo dia, falta conferir nas páginas oficiais antes de implementar:
- O Firebase AI Logic, que o SIPC já usa, gera fala com o modelo `gemini-3.1-flash-tts-preview`, que ainda é prévia. O áudio sai cru (PCM 24 kHz) e o app precisa tocar. A cota gratuita desse modelo não foi encontrada.
- O Google Cloud Text-to-Speech tem vozes Chirp 3 HD com 1 milhão de caracteres grátis por mês. Depois disso, as páginas mostram US$ 30 ou US$ 160 por milhão (preços divergentes). Exige conta com cobrança.
- **Conta:** um tópico tem até cerca de 6 mil caracteres. Gerando uma vez por tópico e guardando para todos, 1 milhão de caracteres dá uns 160 tópicos novos por mês. Gerando a cada vez que alguém ouve, a cota acaba rápido.

**Caminho gratuito (Gemini API / AI Studio, perguntado em 29/11/2026).** O SIPC já fica na cota gratuita do Gemini pelo Firebase AI Logic, no plano Spark. Os limites:
- **Cota:** a cota é do projeto inteiro, não de cada aluno. Para os modelos de voz em prévia, o Google não publica o limite, e um relato de desenvolvedor fala em cerca de 10 pedidos por dia. Um vídeo feito por uma pessoa cabe nisso; um app com alunos, não.
- **Chave:** a chave do AI Studio nunca vai no código do site.
- **Guardar o áudio sem Storage:** salvar em pedaços comprimidos no Firestore (cota grátis de 1 GiB) ou no aparelho do aluno. Os dois ainda precisam de teste.
- **Conferido no AI Studio em 29/11/2026 (nível gratuito):** Gemini 3.8 Flash TTS e 3.8 Flash Lite TTS com **3 pedidos por minuto, 10 mil tokens por minuto e 10 pedidos por dia**, por projeto. O projeto `sipc-estudos` não aparece no AI Studio, mas os limites do nível gratuito valem para todos os projetos. **Conclusão:** a voz por IA gratuita não serve para o app; ela pede o plano pago.

**Decidido (29/11/2026): começar pela voz do aparelho**, com o player preparado para trocar pela voz por IA quando o plano pago for ativado.

**Proposta:** voz por IA gerada uma vez por tópico e guardada (como o conteúdo já é), com a voz do aparelho como reserva quando a cota acabar ou não houver internet. Guardar o áudio exige o Storage, ou seja, o plano Blaze, o que mexe na decisão de 31/10 ("projeto gratuito"). O Blaze tem cota gratuita, mas não tem teto automático: precisa de alerta de orçamento, e um limite por aluno por dia nas regras. Entra no custo de IA dividido 60/40 com o Kauê.

**Acessibilidade de verdade.** Quem tem deficiência visual costuma usar o leitor de tela do aparelho (TalkBack, VoiceOver, NVDA). O botão "Ouvir" ajuda, mas não substitui um app que funcione com o leitor de tela: botões com nome, ordem de leitura, foco visível e contraste. Junto com o áudio, fazer uma revisão de acessibilidade com o leitor de tela.

## 17. Reduzir o custo da IA nas questões (depois do piloto)

Estimativa de 29/11/2026, com os preços oficiais: no plano pago, a IA de texto custa uns US$ 0,60 a 0,90 por aluno ativo por mês. As questões, geradas para cada aluno, são uns 60% disso. Duas mudanças:
- **Banco de questões por tópico:** umas 20 por tópico e banca, que rodam entre os alunos.
- **Limite de raciocínio da IA:** os tokens de raciocínio são cobrados como saída.

Meta: US$ 0,25 a 0,35 por aluno. **Decidido pelo Victor (29/11/2026): fazer depois do piloto**, com os números reais de uso no Admin.

## 18. Evoluções do site de venda e da página de creators

Primeira versão publicada em 29/11/2026 (`site/index.html` e `site/creators.html`, commit `c2005b8`). Detalhes em `site/LEIA-ME.md`. Pedidos e pendências:
- **Prints novos:** os de `site/telas/` são de 01/11 e não mostram panorama, Ouvir, Trilhas da v1.15 nem material de apoio da v1.16. Refazer com `?demo=panorama` no localhost.
- **Aba Creators no Admin:** listar os contatos de `contatosCreators`, mudar status (novo, conversando, parceiro, descartado) e apagar a pedido. Hoje só pelo Console do Firebase.
- **Limite contra spam:** o formulário cria sem login. Se aparecer lixo, limite por IP no intermediário da Cloudflare (`worker/`) ou exigir App Check no Firestore.
- **Aviso por e-mail** quando chegar um contato novo de creator.
- **Endereço definitivo:** landing na raiz e app em `/app/`, junto com a migração para o Firebase Hosting e o nome novo da marca.
- **Depoimentos e números reais** depois do piloto (nada inventado antes disso).
- **Confirmar com o Victor:** Vestibular, Faculdade e Certificações como "Em beta" e o prazo de 12 meses dos contatos no aviso de privacidade.
- **Módulo para creators** em si (trilhas com conteúdo autoral, link de convite, painel da turma, marca do creator): desenhar com os primeiros parceiros.

## 14. Reportar 2.0 (feito na v1.9)

Pedido do Victor em 12/11/2026: trazer para o SIPC as melhorias do padrão de reporte que virou base de todos os projetos. São elas: impacto perguntado ao aluno; versão, rastro e erros presos ao reporte; dados pessoais fora do print; status completo e ajuste da prioridade no Admin; "Meus reportes" com aviso de resolvido; prazo para o print; e limite de envios. **Publicado na v1.9** (12/11/2026); detalhes em `docs/EVOLUCOES.md`.

## 13. Seção de simulado

Pedido do Victor em 31/10/2026: o SIPC também precisa ter uma seção de simulado. O pedido chegou incompleto, então formato, duração e resultado ainda serão definidos com ele.
