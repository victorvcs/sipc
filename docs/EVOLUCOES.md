# SIPC — Evoluções do projeto

Cada funcionalidade nova entra aqui com o que faz, o objetivo, o racional e as regras de negócio. O que o aluno lê fica em `js/ajuda.js` (Novidades e Central de ajuda). Pendências ficam em `docs/BACKLOG.md`, e dívidas técnicas em `DEBITO_TECNICO.md`.

## Como versionamos

- **`main` é o que está no ar.** Todo push na `main` publica no GitHub Pages em cerca de 1 minuto.
- **Funcionalidade nova nasce numa branch** (`feature/nome`). Nada vai para a `main` sem o ok do Victor. Desde 31/10/2026 ele testa em produção o que depende de login e do banco.
- **Número da versão:** `1.X` para funcionalidade nova e `1.X.Y` para correção. Fica no rodapé do `index.html`, com a data, e no topo de `NOVIDADES` em `js/ajuda.js`. Desde a v1.19.1, também no endereço de cada arquivo: rodar `node ferramentas/versao.mjs 1.X` (o teste `tests/versao.test.js` confere).
- **Tag por versão publicada** (`v1.3`), para voltar a qualquer ponto.
- **Voltar uma publicação:** `git revert <commit>` na `main` e `git push origin main`.

| Versão | Situação | Commit | O que trouxe |
|---|---|---|---|
| 1.0 | publicada | `38ce071` | Primeira versão com alunos |
| 1.1 | publicada | `a350eab` | IA gratuita e estável; versão no rodapé |
| 1.2 | publicada | `6c09c43` | Cargo obrigatório no edital |
| 1.3 | publicada | `bfaae37` | Foco, evolução, cronograma, novidades e ajuda |
| 1.4 | publicada | `7d65903` | Discursiva e raciocínio lógico |
| 1.5 | publicada | `702a4f8` | Escrita e rascunho à mão, inclusive no iPad |
| 1.5.1 | publicada | tag `v1.5.1` | Ajustes de experiência na discursiva e na folha |
| 1.6 | publicada | tag `v1.6` | Histórico de correções, evolução e relatório mais claro |
| 1.7 | publicada | tag `v1.7` | Menu em grupos, seletor de trilha e painel de domínio |
| 1.7.1 | publicada | tag `v1.7.1` | Vídeos sempre dentro da plataforma |
| 1.8 | publicada | tag `v1.8` | Datas em qualquer agenda, retificação, vários arquivos, evolução na 1ª redação, correções |
| 1.8.1 | publicada | tag `v1.8.1` | Aviso claro e registro do bloqueio do App Check |
| 1.9 | publicada | tag `v1.9` | Reportar 2.0: impacto, contexto, status, Meus reportes |
| 1.10 | publicada | tag `v1.10` | Admin › Desenvolvimento: horas, tokens e custo de construir o SIPC |
| 1.11 | publicada | tag `v1.11` | Editar trilha, Reportar em uma pergunta e sem perda, cargo em edital grande, datas previstas no edital |
| 1.11.1 | publicada | tag `v1.11.1` | Leitura de PDF sem palavras quebradas e sem cabeçalhos; data da prova pelo cronograma |
| 1.20.1 | publicada | tag `v1.20.1` | Correção: token normal do App Check na IA e trava depois do bloqueio (um registro por página, pede para recarregar); Admin resume o bloqueio e agrupa repetições |
| 1.20 | publicada | tag `v1.20` | Alerta: cargos, escolaridade, salário e vagas lidos do edital pela IA, com trecho como prova; salário digitado; filtros |
| 1.19.3 | publicada | tag `v1.19.3` | Correções: abertura no celular (vigia por etapa, aceite sem reler o perfil) e erro do cronômetro ao abrir |
| 1.19.2 | publicada | tag `v1.19.2` | Questões voltam a carregar: o app aceita as variações de formato da IA e aproveita as questões boas |
| 1.19.1 | publicada | tag `v1.19.1` | Versão no endereço de cada arquivo: o navegador não mistura arquivos antigos e novos |
| 1.19 | publicada | tag `v1.19` | Alerta de concursos: perfil, concursos que combinam com fonte, acompanhar, avisos no app e criar trilha |
| 1.16 | publicada, em uso | tag `v1.16` | Material de apoio: perfil da banca a partir de provas anteriores e exercícios |
| 1.15 | publicada | tag `v1.15` | "Trilhas" são os concursos; os próximos dias foram para o fim do Hoje |
| 1.14 | publicada | tag `v1.14` | Trocar o edital ou o cargo sem perder o progresso; retificação com data nova da prova |
| 1.13.1 | publicada | tag `v1.13.1` | Varredura: endereços de costume, subdomínios do órgão e aviso para site montado por JavaScript |
| 1.13 | publicada | tag `v1.13` | Panorama do concurso, ouvir o conteúdo, foco no topo, vídeos coerentes, barra única no celular |
| 1.12 | publicada, em uso | tag `v1.12` | Admin › Desenvolvimento sempre preenchido: envio automático do PC com chave só de gravação; tela no formato da Área da D2 Loop |

---

## v1.1 — IA gratuita e estável

**O que faz.** Usa os modelos Flash-Lite, com um modelo reserva, uma chamada por vez em cada navegador e nova tentativa em falhas passageiras. O painel de admin mostra o código completo do erro.

**Objetivo.** Fazer os alunos conseguirem estudar: havia 31 erros de IA registrados e nenhum tópico concluído por alunos reais.

**Racional.** O Flash barrava ao passar de 5 chamadas e levava de 34 a 41 s. O Flash-Lite aguentou 10 seguidas e levou 9 s. Decisão do Victor: o projeto continua gratuito.

**Regras de negócio.**
- No erro 429, troca para o modelo reserva na hora; acabando as cotas, espera o prazo pedido pela API, até 90 s.
- Prazo maior que 90 s é limite do dia: avisa o aluno em vez de esperar.
- Resposta fora do formato é pedida de novo, e erro definitivo não repete.

**Custo conhecido.** O texto gerado é mais curto.

## v1.2 — Cargo obrigatório

**O que faz.** O edital só é lido depois de o aluno informar o cargo, e a IA traz só as matérias dele e as comuns.

**Objetivo.** Evitar matérias de outros cargos e leituras desnecessárias em editais grandes.

**Regras de negócio.**
- Sem cargo (mínimo de 3 letras), a leitura não começa e nenhuma chamada de IA é feita.
- Cargo que não existe no edital gera aviso próprio, sem repetir a chamada.
- Vestibular ou certificação: informar o curso ou o nome da prova.

## v1.3 — Cronômetro de foco

**O que faz.** Cronometra o estudo, com iniciar, pausar, continuar e encerrar, em todas as telas da trilha. O Painel mostra hoje, 7 dias e o total.

**Objetivo.** O aluno saber quantas horas estudou de verdade.

**Racional.** O app só tinha uma estimativa por tópico concluído (`S.E.minutos`). O foco é medido e fica separado, em `S.E.foco`.

**Regras de negócio.**
- Saiu da página, pausa sozinho e só volta quando o aluno mandar.
- Grava a cada 30 s, então uma queda perde no máximo isso.
- Trecho acima de 2 minutos sem gravar é limitado, para o computador que dormiu não virar horas de estudo.

## v1.3 — Sua evolução (gamificação)

**O que faz.** Em Hoje, mostra a meta do dia, os dias adiantados, o edital coberto e os marcos de 10, 25, 50, 75 e 100%.

**Objetivo.** Estimular a estudar mais, mostrando o avanço em relação ao plano, sem levar ao desgaste.

**Racional.** Premiar horas sem limite premiaria o excesso, por isso o extra tem teto.

**Regras de negócio.**
- Meta do dia: as horas que o aluno combinou.
- O extra conta até 1,5 vez a meta, com teto de 6 horas por dia. Quem combinou mais que isso tem a própria meta como limite.
- Dias adiantados: tempo extra válido dividido pela meta do dia.
- Ao chegar no limite, o app recomenda descansar.
- A cada 50 minutos de foco, sugere uma pausa.

## v1.3 — Cronograma do concurso

**O que faz.** A aba Datas guarda as datas lidas do edital, avisa quando estão perto e envia para a agenda do Google.

**Objetivo.** O candidato não perder inscrição, isenção, prova e resultado.

**Racional.** Avisar com o site fechado exigiria plano pago. A agenda do próprio aluno resolve isso de graça.

**Regras de negócio.**
- A IA copia só datas escritas no texto. Data "a definir" fica de fora.
- Aviso em Hoje e no lembrete para datas a até 7 dias. Período aberto conta até o último dia.
- Retificação: as datas lidas são trocadas pelas novas, e as adicionadas pelo aluno ficam.
- A retificação não altera a data da prova usada no plano.

## v1.3 — Novidades e Central de ajuda

**O que faz.** Mostra o que mudou em cada versão e ensina a usar cada parte.

**Regra de trabalho.** Toda funcionalidade publicada entra em `NOVIDADES` e em `AJUDA`, em `js/ajuda.js`, e neste arquivo.

## v1.4 — Treino de discursiva

**O que faz.** O aluno informa banca e tema, lê a cola, treina a estrutura e escreve a redação no app ou manda a foto do papel. A IA dá nota por critério, o que corrigir, os erros de português e uma versão modelo.

**Objetivo.** Ensinar a escrever em passos: primeiro estrutura e ideias, depois o texto completo.

**Racional.** O método vem do material do Victor: C-D-A-R-F, 10 estruturas e os critérios de correção. A busca na internet da IA não existe no plano gratuito (erro 429 em 31/10/2026), então a estrutura da banca vem desse material ou do espelho que o aluno colar. Assim a IA não inventa critério de banca.

**Regras de negócio.**
- Critérios: tema (4), domínio técnico (3), clareza (2) e linguagem (1), somando 10.
- A nota é limitada ao máximo do critério, em meios pontos, e aparece como estimativa.
- O espelho colado tem prioridade sobre os demais critérios.
- A cola pronta existe para 6 temas de TI no Judiciário, na FGV. Os demais usam critérios gerais.
- A foto é recriada no navegador (até 1600 px, JPEG), enviada à IA e não é guardada.
- O histórico guarda só tema, nota e data, nunca o texto, por causa do limite do documento.

## v1.4 — Raciocínio lógico

**O que faz.** Gera um exercício, recebe a resolução em texto ou foto e mostra se acertou, onde errou e o que treinar.

**Regras de negócio.**
- A correção compara com a resolução guardada ao gerar o exercício.
- A resolução só aparece depois de o aluno enviar a dele.
- A IA pode errar conta: a Central de ajuda orienta conferir a resolução.

## v1.5 — Escrita e rascunho à mão

**O que faz.** Uma folha de desenho com caneta, borracha, desfazer e limpar. Na Redação e no Raciocínio lógico, ela é alternativa à foto do papel. No Rascunho das questões, é a aba Desenhar, ao lado do texto. Funciona com Apple Pencil, dedo e mouse.

**Objetivo.** Deixar o aluno resolver matemática e raciocínio lógico e treinar a redação à mão, como na prova, sem precisar de papel e câmera.

**Racional.** Os portais costumam usar folha livre, teclado de fórmulas, reconhecimento de escrita ou foto para a IA. Teclado de fórmulas é lento para rascunhar, e reconhecimento de escrita é serviço pago. A folha livre com imagem para a IA não tem custo novo: o `gemini-3.5-flash-lite` já lê imagem e o campo `foto` de `DC()` já existia. Decisão do Victor: o desenho fica no aparelho do aluno, sem custo e sem depender do plano Blaze.

**Regras de negócio.**
- O desenho nunca vai para o Firestore, cujo documento tem limite de 1 MB. Fica no `localStorage`, por usuário, em `sipc::folha::<uid>::<chave>`.
- Visitante e modo teste não guardam: o desenho some ao recarregar.
- Guardam-se até 40 folhas e 3 milhões de caracteres; ao passar disso, saem as mais antigas.
- Na correção, a folha vira JPEG em fundo branco, de 1200 por 1600, e preenche `foto`. O quadriculado é só visual.
- O rascunho das questões não vai para a IA.
- Só a caneta varia o traço com a pressão; mouse e dedo têm largura fixa.
- Se a caneta foi usada há menos de 60 s, o toque é tratado como palma e ignorado. Se a palma encostou primeiro, a caneta descarta o risco dela.
- Limpar pode ser desfeito, até 50 passos. O histórico do desfazer não sobrevive a recarregar a página.
- Um novo exercício de raciocínio lógico limpa a folha dele.

**Custo conhecido.** O desenho não acompanha o aluno para outro aparelho. Se isso for pedido, a opção gratuita é um documento por desenho no Firestore, mais mudança nas regras do banco.

## v1.5.1 — Ajustes de experiência

**O que faz.** Corrige problemas vistos na revisão de UX das telas da 1.4 e da 1.5.

**Objetivo.** Evitar perda de trabalho e deixar a escrita à mão confortável no celular.

**Racional.** Revisão do código e das capturas em 375px; ainda sem teste com alunos. Decisão do Victor: publicar sem o teste em localhost, porque o login real só pode ser testado no site no ar.

**Regras de negócio.**
- Trocar entre Discursiva e Raciocínio lógico mantém o trabalho de cada um; só a banca é compartilhada.
- Enunciado e espelho ficam recolhidos quando vazios e abertos quando têm conteúdo.
- Em telas de até 820 px, os botões de foco e Reportar somem enquanto a folha está visível. O cronômetro continua contando.
- Em tela estreita, o traço engrossa até 2,4 vezes.
- Desfazer e Limpar ficam desativados quando não têm efeito.

## v1.6 — Evolução na redação

**O que faz.** Guarda cada correção de redação e de estrutura na conta do aluno, mostra a evolução na aba Discursiva e permite reabrir os relatórios. O relatório compara com a redação anterior, avisa quando o texto foge do tema e traz primeiro o que corrigir.

**Objetivo.** Pedido do Victor: guardar o feedback e os indicadores no banco, para o aluno ver a evolução de uma redação para a próxima.

**Racional.** Antes só a nota ficava na trilha, em `S.E.discursivas`. Um documento por correção, em `users/{uid}/redacoes/{id}`, não pesa no limite de 1 MB do estado, acompanha o aluno em qualquer trilha e não exige mudança nas regras: esse caminho já é só do dono e do admin.

**Regras de negócio.**
- Guarda notas por critério, feedback, versão modelo, texto digitado e transcrição, com limite de tamanho por campo. Foto e desenho não são guardados.
- A evolução conta só redações; exercício de estrutura aparece na lista, mas fica fora das médias.
- A média usa as últimas 5 redações; a série mostra as últimas 8; a lista traz as últimas 10.
- O ponto fraco é o critério com o menor aproveitamento médio, proporcional à nota máxima dele.
- Nota de tema de até 25% do máximo gera o aviso de texto fora do tema. É uma regra do app, não da banca.
- Falha ao gravar não esconde a correção: o aluno vê o aviso e pode tentar de novo.
- As notas guardadas na trilha pela v1.4 continuam contando, sem detalhes.
- Visitante e modo teste não gravam no banco.

### Cronograma, novidades e guias (também na v1.6)

**O que faz.** Procura as datas no edital inteiro, mostra as próximas no Painel, transforma as Novidades em alerta e aba do menu principal, com prints, e cria guias passo a passo, abertos pela aba Novidades e pela Ajuda.

**Racional.** Pedido do Victor ao ver a aba Datas vazia num edital com cronograma e o aviso de novidade misturado aos cartões do plano. Datas em DD/MM/AAAA eram descartadas sem aviso, e só os últimos 150 mil caracteres do edital iam para a IA. Os guias reaproveitam o cartão do tour.

**Regras de negócio.**
- Data em DD/MM/AAAA é convertida; data inválida continua fora.
- Se a leitura do edital vier sem datas, uma segunda chamada usa só o começo do arquivo e a vizinhança de cada data, até 40 mil caracteres. Sem data no texto, a IA não é chamada. Falha nessa etapa não impede criar a trilha.
- A IA não calcula data; só completa o ano quando o cronograma ou o edital o informa.
- O alerta aparece uma vez por versão e neste aparelho, depois do tour de boas-vindas. Ver ou dispensar encerra o alerta.
- Terminar um guia não marca o tour de boas-vindas como visto.
- Os prints de `img/novidades` usam dados de exemplo.

### Navegação e fim do modo teste (também na v1.6)

**O que faz.** Novidades, Ajuda e Minhas trilhas entram no menu principal, e os atalhos do topo saem. A chave de Modo teste deixa de existir.

**Racional.** Decisão do Victor: o acesso às trilhas no topo da tela estava estranho, e o modo teste perdeu o sentido porque ele testa em produção.

**Regras de negócio.**
- O mecanismo interno `S.modoTeste` continua só para quem usa o app sem conta: nada vai para o banco.
- A aba atual é centralizada no menu ao renderizar, para não ficar cortada no celular.

## v1.7 — Novo visual: menu e painel de domínio

**O que faz.** Troca as abas horizontais por um menu em grupos (Estudar, Acompanhar e Geral), com barra lateral a partir de 1024px e barra inferior com a folha Mais abaixo disso. Minhas trilhas vira um seletor com o nome da prova. O Painel passa a destacar o domínio por matéria, com um quadrado por tópico e o próximo tópico de cada matéria.

**Objetivo.** Pedido do Victor: o acesso às trilhas estava estranho e a interface precisava ficar mais amigável. Ele escolheu combinar a navegação de Linear e Notion com o painel da Khan Academy.

**Racional.** Onze itens em abas horizontais não escalam e escondiam seções no celular. O seletor separa "Minhas trilhas" de "Trilha", que tinham nomes parecidos. Sequências e cadeados ao estilo Duolingo ficaram de fora porque contrariam o princípio de não gerar culpa por dias perdidos. As regras dos níveis estão em `js/nucleo/dominio.js`, com testes.

**Regras de negócio.**
- A estudar: tópico não concluído. Estudado: concluído. Firme: concluído, com questões feitas e acerto de 70% ou mais. Consolidado: passou por todas as revisões.
- As matérias aparecem do maior para o menor peso.
- O menu some nas telas de estudo e de questões, como já acontecia.
- A barra inferior some enquanto a folha de escrita está à vista, para não atrapalhar a caneta.
- O item Revisões mostra quantas vencem hoje.
- Tour e guias usam o primeiro alvo visível, porque o menu muda entre computador e celular.
- Os prints `dominio.jpg` e `menu.jpg` usam dados de exemplo. Os prints antigos seguem válidos: mostram só o conteúdo, sem o menu.

## v1.7.1 — Vídeos sempre dentro da plataforma

Reporte do Victor: no tópico "Conceitos de produtividade, eficiência, eficácia e competitividade", o vídeo não carregou e o app mandou buscar no YouTube.

**Causa.** A busca juntava tópico, matéria e "aula concurso". Com o nome longo de uma matéria, o YouTube voltava vazio. Reproduzido com a chave real em localhost:5500: com "Administração Geral" vieram 5 vídeos; com uma matéria longa de exemplo, nenhum. O nome exato da matéria da trilha do Victor não foi conferido.

**Correção.** Até 3 tentativas, só quando a anterior não acha nada: tópico com matéria, tópico sem matéria e tópico encurtado (`js/nucleo/videobusca.js`, com testes). Se nenhuma tiver aula de 3 a 30 minutos, a duração abre para 1 minuto a 2 horas sobre o que já veio, sem gastar outra busca. O link externo saiu: sem vídeo, o aviso fica no app, e em caso de erro há o botão Tentar de novo.

**Cota.** Um tópico sem resultado gasta até 3 buscas das cerca de 100 diárias, porque o vazio não fica no cache. O resultado encontrado continua no cache compartilhado.

## v1.8 — Datas em qualquer agenda e correções

Primeira versão depois da troca de computador (08/11/2026). Junta quatro pedidos do backlog que cabem no plano gratuito e quatro correções. Escopo aprovado pelo Victor em 08/11/2026.

### Datas: Outlook, arquivo de calendário e retificação (backlog 2 e 9)

**O que faz.** Cada data futura tem os botões Google e Outlook. "Baixar todas para qualquer agenda" gera um arquivo `.ics` com as próximas datas, que abre na agenda do iPhone, do Android ou do Outlook do computador. Dois dias antes de uma data do edital, a aba Datas, o aviso em Hoje e o lembrete do navegador pedem para conferir se saiu retificação.

**Racional.** E-mail e push com o site fechado exigem envio agendado, que o Firebase só tem no plano pago. A agenda do próprio aluno avisa sem servidor: o `.ics` leva um alarme na véspera e, nas datas do edital, outro dois dias antes para a retificação. O WhatsApp ficou de fora (o próprio Victor considerou improvável).

**Regras de negócio** (`js/nucleo/cronograma.js`, com testes).
- O link do Outlook é o de conta pessoal (`outlook.live.com`). Conta de trabalho usa o arquivo `.ics`.
- O arquivo leva só as datas que ainda não passaram. Período (inscrição) vira um evento de vários dias.
- Lembrete de retificação: só datas do edital (não as do aluno), quando faltam 1 ou 2 dias.
- Alarmes do `.ics`: às 9h da véspera e, para a retificação, às 9h de dois dias antes.

### Datas: vários arquivos e exclusão só do que é do aluno (backlog 10 e 8)

**O que faz.** "Saiu retificação?" aceita até 5 arquivos de uma vez. O X de remover aparece só nas datas que o aluno adicionou.

**Racional.** Há concursos com edital e cronograma em arquivos separados. Uma chamada só de IA para todos poupa a cota: cada arquivo ganha uma parte igual dos 40 mil caracteres, com o próprio começo (que costuma trazer o ano). Decisão do Victor de 31/10: o aluno não exclui as datas do cronograma, só as que ele mesmo adicionou.

**Regras de negócio.**
- Arquivo que não dá para ler é ignorado com aviso, se outro foi lido.
- Se houver conflito entre arquivos, a IA é instruída a ficar com a data do mais recente (a retificação).
- A troca das datas continua a mesma: as do edital são substituídas, as do aluno ficam.

### Evolução já na primeira redação (backlog 4)

**O que faz.** Com uma redação só, "Sua evolução" mostra a nota por critério, o critério para focar e até 3 pontos do que corrigir, com o botão "Ver a correção completa". A partir da segunda, o que corrigir da última redação também aparece.

**Racional.** Pedido do Victor ao ver a v1.7: com uma redação, a aba só mostrava a nota.

### Correções

- **Vídeos por no máximo 30 dias.** As regras da API do YouTube não permitem guardar dados dos vídeos por mais de 30 dias. A chave do cache (`videos/{id}`) passou a ter o período de 30 dias, então a busca é refeita depois do prazo sem mudar as Regras do Firestore. O Admin ganhou "Apagar vídeos com mais de 30 dias" (só o admin apaga). `privacidade.html` passou a citar o YouTube, com os termos e a política do Google. **Custo:** a cada 30 dias os tópicos gastam busca de novo.
- **Questões a menos.** Se a IA entrega menos questões do que o pedido, aparece "Vieram X de N", com "gerar de novo" no tópico. Fecha o item 3 do `DEBITO_TECNICO.md`.
- **`prototipo.html` fora do site.** Decidido em 23/10. Continua no histórico do Git e na pasta `prototipo/` do Drive.
- **Novidades.** O alerta e o topo da aba Novidades destacam a agenda e a primeira redação. Os prints `img/novidades/datas.jpg` e `evolucao.jpg` foram refeitos com dados de exemplo. QA em `qa/relatorio-2026-11-08.md`.

## v1.8.1 — Bloqueio do App Check visível

Reporte do Victor em 08/11/2026: conteúdo e questões não carregavam, um problema que ele achou "surreal". A cota 429 tinha sido tratada na v1.1, mas havia outra causa.

**Causa.** No site publicado (testado no navegador do Claude), a troca do reCAPTCHA pelo token do App Check (`exchangeRecaptchaEnterpriseToken`) voltou **403 "App attestation failed"**. Depois de um 403, o SDK do App Check trava a IA por 24 h naquela página. Recarregar não adianta: cada carga refaz a verificação, leva outro 403 e trava de novo. O app pedia "Recarregue a página" e apagava o IndexedDB, o que não resolvia. Ainda não se sabe quantos alunos passam por isso: o navegador do Claude pode ter tido nota de risco baixa por ser automatizado.

**O que muda.**
- A mensagem explica o que fazer (outro navegador, sem VPN, fora de navegador dentro de app) e manda reportar, sem prometer que recarregar resolve.
- O erro é registrado como `ia-bloqueada`, separado de `ia-erro`. O Admin › Geral ganhou o quadro "Falhas da IA" (últimos 7 dias), com quantas vezes e quais alunos.
- Uma correção (1.8.1) não mostra de novo o alerta de Novidades: o alerta passa a ser por versão de funcionalidade (1.8).
- Regra pura em `erroAppCheck` (`js/nucleo/iautil.js`), com teste.

**O que não muda (depende do console, só o Victor acessa).** A correção de fato é de configuração: rever o limite de risco do reCAPTCHA no App Check (Firebase › App Check › Apps › reCAPTCHA Enterprise) e conferir no Google Cloud se a cota gratuita do reCAPTCHA Enterprise (10 mil avaliações por mês) estourou. O app pede um token de uso único por chamada de IA (`useLimitedUseAppCheckTokens`), então cada chamada gasta uma avaliação.

## v1.9 — Reportar 2.0

**Objetivo.** Pedido do Victor em 12/11/2026: o Reportar do SIPC virou o padrão de todos os projetos (skill `boas-praticas-desenvolvimento`, referência `reporte-de-bugs.md`), e as melhorias do padrão voltam para o SIPC. Cada reporte deve chegar com o que é preciso para reproduzir o problema sem perguntar nada ao aluno, o Victor deve conseguir gerir a fila, e o aluno deve saber quando o que mandou foi resolvido. Plano: `docs/superpowers/plans/2026-11-12-sipc-v1.9-reportar.md`.

**O que faz.**
- No bug, o aluno escolhe o impacto: *Me impede de estudar*, *Atrapalha, mas dá para seguir* ou *Só incomoda*. A gravidade e o valor vêm daí; a dedução pelo texto fica só para reportes antigos.
- O reporte leva a versão do app, as últimas 20 ações e telas da visita e os últimos 5 erros técnicos. O aluno vê tudo em "ver o que vai" antes de enviar.
- No print, o nome e o e-mail do aluno, os campos de e-mail e senha e os elementos com `data-mascarar` aparecem como `•••`.
- No Admin › Reportes, cada cartão tem status (novo, triado, em andamento, resolvido, não vamos fazer, este com motivo), ajuste de valor, esforço e área (o cálculo automático fica guardado em `auto`), resposta ao aluno, link para a ficha e o rastro até o reporte, com os erros em destaque. Há também um botão para apagar os prints de reportes fechados há mais de 90 dias.
- Em Conta › Meus reportes, o aluno vê o que mandou, o status, a resposta e o motivo, e pode apagar. Ao entrar, recebe um aviso para os reportes fechados desde a última visita.
- Limite de 10 reportes por dia, contado no aparelho.

**Regras de negócio.**
- O rastro fica só na memória da página, inclusive em modo teste, e nunca guarda o que foi digitado. Os erros passam por `limparTexto`, que tira e-mail, sequências de 11 ou mais dígitos (CPF, telefone, cartão) e trechos com cara de token.
- Só o admin muda o status. Fechar (resolvido ou não vamos fazer) grava `resolvidoEm`, que dispara o aviso ao aluno (`perfil.reportesVistosEm`).
- O print sai 90 dias depois de fechado, pelo botão no Admin. O texto fica até o aluno ou o admin apagar.
- Aviso de privacidade: o texto foi atualizado, sem pedir novo aceite, porque a finalidade ("melhorar o SIPC a partir do seu uso e dos seus reportes") já estava aceita.

**Regras do Firestore (publicar ANTES do app).** `feedback` aceita os campos opcionais `impacto`, `versao`, `rastro` (≤ 20), `erros` (≤ 5) e `auto`, com o print até 640 mil caracteres. O aluno lê e apaga só os próprios reportes, e a consulta precisa filtrar por `uid`. O admin altera só `status`, `motivo`, `resposta`, `valor`, `esforco`, `area`, `print` (só para `null`), `resolvidoEm` e `atualizadoEm`.

**Ficou de fora.** Admin por papel (exige o Admin SDK; com um admin só, o e-mail verificado basta), limite garantido pelas regras e aviso por e-mail (plano pago).

**Testes.** `tests/reporte.test.js` (novo) e `tests/prioridade.test.js` (impacto).

## v1.10 — Admin › Desenvolvimento

**Objetivo.** Pedido do Victor em 12/11/2026: ver quanto custou construir o SIPC (horas, tokens, ferramentas, custo pelo valor da hora) dentro do Admin. Decisões: os indicadores aparecem **só no Admin do Victor**, nunca no de sistemas de clientes; cada projeto tem o seu painel; o valor da hora padrão é R$ 180, ajustável.

**O que faz.** Admin ganhou a aba **Desenvolvimento**: custo do projeto, horas (com o Claude e lançadas à mão), sessões, tokens, custo equivalente em API, linhas e commits; horas e custo por atividade (planejamento, desenvolvimento, correção de bugs, protótipo e design, infra, acompanhamento); horas por semana; indicadores para orçar. Calculadora com valor da hora, cotação do dólar e opção de somar os tokens (guardados só no navegador).

**De onde vêm os números.** Do Painel de desenvolvimento do Victor (`G:\Meu Drive\Claude - AI\painel-desenvolvimento\`), arquivo `dados/metricas-sipc.json`, refeito a partir das conversas com o Claude Code. Na primeira vez o Victor escolhe o arquivo; o navegador (Chrome/Edge no computador, File System Access API) guarda a permissão de leitura no IndexedDB do site. Ao abrir a aba, o app relê o arquivo e, se for mais novo, grava os totais em `admin/metricas-dev`, para aparecerem também no celular. Em navegadores sem essa leitura, "Escolher arquivo" funciona à mão.

**Por que não 100% automático pelo servidor.** Gravar no Firestore sem o Victor logado exigiria guardar no PC uma chave de serviço (acesso total ao banco dos alunos) ou a senha de uma conta-robô. O Victor escolheu a leitura pelo Admin: nenhuma credencial fica no PC.

**Regras de negócio.** O app confere o arquivo (`js/nucleo/metricasdev.js`): só aceita o projeto SIPC, só campos conhecidos (sem texto de conversa nem títulos de sessão), números negativos viram 0, e só substitui o salvo se o arquivo for mais novo. Não aparece em Novidades: é só do admin.

**Regras do Firestore (publicar ANTES do app).** Novo `match /admin/{id}`: só o admin lê e grava, só o documento `metricas-dev`, com a lista fechada de campos, no máximo 104 semanas e `salvoEm` = hora do servidor.

**Testes.** `tests/metricasdev.test.js` (5 testes). Testado em localhost com admin simulado (sem login real): aba vazia, aba com dados, calculadora e tela estreita. **Não testado:** a escolha real do arquivo e a gravação no Firestore (precisam do login do Victor e das regras publicadas).

## v1.11 — Editar trilha, Reportar sem perda, cargo no edital e datas do edital

Reportes do aluno Anderson e do Victor em 15/11/2026. Escopo aprovado pelo Victor no mesmo dia.

### Editar trilha (backlog 3, parte do ritmo)

**O que faz.** Botão **Editar trilha** no cartão de Minhas trilhas e em Conta › Sua trilha. Muda nome, data da prova, horas por dia, dias da semana e questões por tópico, com a previsão do ritmo na hora.

**Racional.** Depois de criada, a trilha não deixava mudar nada: só Continuar e Excluir. O Anderson não achou onde mudar as questões e os dias.

**Regras de negócio.**
- O progresso não muda; o plano do dia se recalcula a partir de hoje (`S.horas`, `S.dias`, `S.dataProva`, `S.qtdQuestoes`).
- Data da prova depois de hoje e pelo menos um dia marcado, como no assistente.
- A tela diz de onde veio a data: prevista no edital, outra data do aluno (com "Usar a do edital") ou estimada.
- Trocar o edital ou o cargo fica de fora: mudaria os tópicos e poderia perder progresso. Continua no backlog 3.
- Grava com `store.salvarTrilha` (merge em `users/{uid}/trilhas/{id}`), já permitido pelas Regras. Evento `trilha-editada`.

### Reportar em uma pergunta e sem perda

**Causa.** (1) O Enviar ficava cinza, sem explicar, até o aluno escolher o tipo e, no bug, o impacto. (2) Em 15/11 o envio voltou "Missing or insufficient permissions" no site (print do Victor). O app manda os campos que o `firestore.rules` do repositório aceita; as hipóteses são as Regras publicadas no Console diferentes do arquivo ou a checagem do print (até 640 mil caracteres, com expressão regular). (3) O reporte mostrava "versão 1.9" no site 1.10, porque a versão vinha de Novidades.

**O que muda.**
- Uma pergunta só, "O que é?", com 4 opções: Me impede de estudar, Atrapalha, Só incomoda (bug, com o impacto) e Tenho uma ideia (melhoria). Passos numerados.
- O Enviar fica sempre ativo; ao tocar, o que falta aparece em vermelho.
- Se o banco recusar com o print, o app tenta uma vez sem ele. O evento `reporte-falhou` registra o que aconteceu ("recusado com o print; sem o print, foi" ou "recusado com e sem o print"). Assim o Admin mostra a causa sem precisar do Console.
- Se não for de jeito nenhum, o reporte (sem o print) fica em `localStorage` (`sipc::reportes-pendentes::<uid>`, até 10) e é reenviado sozinho na próxima entrada. O aluno também pode mandar por e-mail (abre o app de e-mail dele, com o texto pronto).
- A versão do reporte vem do rodapé.

### Cargo no edital (edital grande)

**Causa.** A leitura mandava à IA só os **últimos 150 mil caracteres** do arquivo. Em edital com dezenas de cargos, o conteúdo do cargo do aluno podia ficar antes do corte e a IA respondia "cargo não encontrado". O log não guardava o cargo digitado nem o tamanho do arquivo, então o caso do Anderson não pôde ser confirmado.

**O que muda** (`js/nucleo/trechocargo.js`, com testes).
- Texto que cabe vai inteiro. Se passa do limite, o app procura o cargo no arquivo inteiro (sem acento, sem maiúsculas, qualquer espaço ou quebra de linha entre as palavras) e manda janelas em volta de cada menção (3 mil caracteres antes, 45 mil depois). O que sobrar do limite vai para o fim do texto (matérias comuns).
- Não achou o cargo: vai o começo (quadro de cargos) e o fim.
- Se a IA não achar o cargo, devolve até 30 cargos que existem no texto, e a tela mostra os botões para o aluno escolher; a leitura refaz com o nome escolhido.
- "Cargo não encontrado" deixa de contar como erro da IA. Evento próprio `edital-cargo`, com o cargo digitado, a origem, o tamanho e o corte. O quadro "Falhas da IA" ganhou a linha "Cargo não encontrado no edital" (conta também os eventos antigos) e os nomes dos alunos em "Outros erros".

### Datas previstas no edital

**Pedido.** Sugestão do Anderson, pela questão jurídica: tudo que é data deve remeter ao edital.

**O que muda.** Aba Datas: "Datas previstas no edital", com o aviso de que a data que vale é a do edital e das retificações oficiais; cada data diz "prevista no edital" ou "você adicionou". Painel: "Próximas datas previstas no edital", com a nota para conferir. Avisos em Hoje: "Datas previstas no edital chegando". Data da prova no assistente e no Editar trilha: diz se é a prevista no edital. Descrição dos eventos de agenda (Google, Outlook, .ics) atualizada.

### Cartão da trilha

O "parou em Teoria" ficava espremido numa coluna ao lado do nome do tópico. O texto agora fica num bloco só.

**Testes.** `tests/trechocargo.test.js` (8 testes). 167 passando. Testado em localhost, sem conta e com aluno e banco simulados: cargo não achado com a lista e escolha do cargo, Editar trilha (salvar, validação, Conta), Reportar (o que falta, recusa com print, falha total com fila e reenvio), Novidades e guia no celular. **Não testado:** envio real ao Firestore (precisa do login) e a leitura com a IA real (403 do App Check em localhost).

## v1.11.1 — Leitura de PDF e data da prova

Edital de Italva - RJ (Instituto Ação, 72 páginas), enviado pelo aluno Anderson em 15/11/2026: o cargo (Fiscal de Tributos) não foi encontrado e a data da prova veio errada.

**Causa.**
- O PDF virava 299 mil caracteres, e até a v1.10 só os últimos 150 mil iam para a IA. O cronograma (Anexo II), o Português e a Informática do nível superior e as matérias de Fiscal de Tributos ficavam todos antes desse corte. A v1.11 (trecho em volta do cargo) já resolve; conferido no arquivo.
- Sem o cronograma, a IA não tinha data da prova, e o app ficava com o padrão (hoje + 120 dias) **sem avisar**.
- A extração juntava os pedaços do PDF sempre com espaço: "Cont abilidade", "ASSI STENTE SOCIAL", "ENGE NHEIRO". Nome de cargo quebrado não é encontrado. E o cabeçalho com o endereço e o CNPJ da banca se repetia nas 72 páginas.

**O que muda.**
- `js/nucleo/textopdf.js` (com testes): junta os pedaços pela posição na página (sem espaço quando estão colados, quebra de linha quando muda a linha) e tira as linhas repetidas em 60% ou mais das páginas (cabeçalho e rodapé). No edital de Italva: 299 → 263 mil caracteres, nenhuma palavra quebrada, cronograma com um evento por linha.
- Data da prova: a IA é instruída a copiar a data do evento "Prova Objetiva" e nunca estimar. Se a leitura geral não trouxer a data, o app procura a prova objetiva no cronograma lido (`dataDaProva` em `js/nucleo/cronograma.js`, ignorando local, gabarito, resultado, recurso, títulos e TAF). Se ainda assim não houver, o campo da data fica vazio e em vermelho, e o passo Ritmo só continua quando o aluno informa a data.
- Regressão: o texto extraído do edital de Italva (documento público) fica em `tests/fixtures/edital-italva-2026.txt.gz`, e o teste confere que o trecho do Fiscal de Tributos traz o cronograma, as matérias comuns e as específicas.

**Testes.** 172 passando. Testado em localhost com o PDF real (mesmo leitor do app) e com a IA simulada (data pelo cronograma; sem data, campo vazio e Continuar bloqueado).

**Próximo passo sugerido.** Montar uma coleção de editais reais de bancas diferentes (FGV, Cebraspe, Vunesp, IBFC, Instituto Ação…) como testes de regressão. Avaliar a leitura do PDF direto pelo Gemini (aceita PDF, inclusive escaneado) como alternativa para PDFs sem texto.

## v1.12 — Admin › Desenvolvimento sempre preenchido

**Pedido do Victor (15/11/2026).** A aba estava vazia. Ele quer os números do trabalho no Claude Code (horas de projeto, tokens, custo) no formato da Área da D2 Loop do Credenciado Mais, num painel só dele, com a segurança adequada.

**Causa.** A v1.10 só preenchia a aba depois de o Victor escolher `metricas-sipc.json` no Admin, no Chrome ou Edge do PC; isso nunca tinha sido feito, e o celular não tinha como. Além disso, nenhum hook refazia o painel: o arquivo estava parado em 12/11 (o `config.json` do painel dizia o contrário).

**O que muda.**
- `ferramentas/enviar-indicadores.mjs`: lê `metricas-sipc.json`, confere com o mesmo `normalizar()` do app (só totais, nada de texto de conversa) e grava `admin/metricas-dev` pela API REST do Firestore. Só envia se o arquivo mudou (`--forcar` envia sempre).
- Chave de envio: 32 bytes aleatórios em `%USERPROFILE%.sipcindicadores.json`, fora do Drive e do repositório. As Regras guardam só o SHA-256 dela (`chaveDeEnvio()`). A chave só cria ou atualiza aquele documento, com a lista fechada de campos; **não dá leitura de nada**. Ler continua exigindo o login do Victor (`admin()`). Se vazar, o pior caso é trocar os números da aba. Para trocar: apagar o arquivo, gerar outra chave e colar o novo hash nas Regras.
- `~/.claude/hooks/atualizar-indicadores.ps1`: refaz o painel e envia, em segundo plano e no máximo a cada 15 minutos. Precisa ser chamado no fim de `salvar-historico.ps1` (mudança no hook global, aprovada pelo Victor).
- Tela no formato do exemplo: cartões de horas de trabalho, tokens processados, custo equivalente em API e mão de obra (referência); horas por atividade; para orçar outros projetos; código; por semana; nota de como é medido. Valor da hora e cotação vêm do `config.json` do painel (ajustáveis só no navegador). A escolha do arquivo à mão continua, recolhida.

**Regras do Firestore (publicar ANTES de rodar o envio).** Novas funções `metricasValidas()` e `chaveDeEnvio()`; `admin/metricas-dev` aceita `create, update` do admin ou de quem tem a chave. Campos novos: `horasParalelas`, `commitsMais`, `commitsMenos`, `cotacaoDolar`, `valorHora`, `chave`.

**Testes.** `tests/metricasdev.test.js` (+2: formato da API e campos novos). 174 passando. Testado em localhost com admin simulado e os números reais do SIPC (computador e celular). **Não testado ainda:** as Regras novas no Firestore (sem emulador neste PC; o Console valida ao publicar) e o ataque: ler sem login, gravar com chave errada, gravar outro documento.

**Publicação das Regras (15/11/2026, 21:38).** O histórico do Console mostrou que a última publicação de Regras era de **24/10/2026**: as regras da v1.9 (Reportar 2.0), da v1.10 e da v1.12 nunca tinham ido para o banco. Era essa a causa do "Missing or insufficient permissions" no Reportar e da aba Desenvolvimento vazia. O Claude publicou o `firestore.rules` atual pelo Console no Chrome do Victor, a pedido dele; o Console aceitou a sintaxe. A checagem da chave passou a comparar o SHA-256 como bytes (`b'`…'`).

**Teste de ataque contra as Regras publicadas (15/11/2026), pela API REST sem login:** ler o painel, os reportes e os usuários → 403; gravar outro documento ou dados de aluno com a chave certa → 403; gravar o painel com um campo a mais → 403; com a chave errada → 403; com a chave certa e os campos certos → 200. Primeiro envio real feito (4,04 h, 194,6 mi tokens).

**Lição.** Toda versão que muda o `firestore.rules` precisa de conferência no histórico do Console depois de publicar (data e hora da última versão), não só da palavra de quem colou.

## v1.13 — Panorama do concurso, ouvir o conteúdo e ajustes de estudo

Pedidos do Victor em 29/11/2026, na ordem de prioridade dele (plano em `docs/PLANO-DE-VERSOES.md`).

### Panorama do concurso (backlog 7)

**O que faz.** Depois da leitura do edital, o SIPC monta o panorama do cargo: números principais (salário inicial, vagas, carga horária, inscrição com o link), histórico do concurso (nomeações, cadastro de reserva, excedentes), carreira do início ao fim (nível, quando muda, salário), requisito, gratificação por formação, benefícios, regime (previdência, teletrabalho, estágio probatório), lotação, atribuições e como é a prova. Aparece numa janela depois da leitura ("Ver o panorama", com "Montar meu plano de estudo" fixo embaixo) e no menu, em **Concurso**.

**Racional.** Ajudar o aluno a decidir se vale a pena o concurso e dar motivo para voltar. A confiança vem de mostrar a fonte de cada dado: se algo estiver errado, o aluno vê de onde veio e confere.

**Regras de negócio.**
- Cada dado leva o trecho literal da fonte; se o trecho não estiver no texto lido, o dado é descartado (`validarPanorama`). A IA não estima nem completa.
- Selo de origem: **Edital**; **Site oficial do órgão + ano** (até 18 meses); **Publicação antiga + ano · estimativa** (mais de 18 meses). Fato histórico leva "Publicação oficial do órgão · ano", sem "estimativa".
- "Conferir no edital" abre o PDF anexado em tela cheia, na página do trecho, com as linhas grifadas. O PDF fica só no aparelho (IndexedDB `sipc-editais`); em outro aparelho, aparece o trecho em texto.
- Site do órgão: o endereço público (.gov.br, .jus.br…) mais citado no edital, fora o da banca. Link da inscrição: o endereço do edital mais perto de "inscrição", de preferência o da banca.
- O que o edital não traz é buscado no site do órgão por um intermediário grátis (Cloudflare Workers, `worker/`, publicado em `sipc-panorama.victorvcs-bf1.workers.dev`): só sites públicos, só pedidos do site do SIPC, respeita o robots.txt, limite de tamanho e tempo. A varredura lê a página inicial, o mapa do site e até 3 níveis de links (10 páginas e 3 PDFs), priorizando remuneração, carreira, gestão de pessoas, teletrabalho, adicional de qualificação e concursos anteriores. Sem raspar o Google (proibido pelos termos); a busca paga do Gemini entra depois.
- O resultado do site do órgão fica guardado por órgão e cargo por 90 dias (coleção `panoramas`, regra nova) e serve a todos os alunos; o do edital fica na trilha do aluno (`users/{uid}/trilhas/{tid}/panorama/atual`).

**Limites.** A busca na internet do Gemini não existe no plano gratuito (testado em 29/11: 2.5 = 404 para projetos novos; 3.5 com busca = 429). Histórico e carreira só aparecem quando o órgão publica no próprio site; banca e diário oficial ficam para depois.

### Ouvir o conteúdo (backlog 16)

**O que faz.** Botão **Ouvir** na teoria, nas questões e na revisão. Barra com pausar, pular seção, velocidade de 0,75× a 2×, escolha da voz e destaque da seção lida; continua de onde parou (só no aparelho).

**Regras de negócio.** Vozes do navegador (grátis). Ordem: as Natural do Edge (Francisca, Thalita multilíngue, Antônio, aprovadas pelo Victor), depois Google, depois as antigas do Windows, marcadas como "robotizada". Em matéria de idioma, a Thalita multilíngue. No computador fora do Edge, a barra sugere o Edge. Nas questões, o gabarito só é lido depois de corrigir. Siglas por extenso (art., §, CF/88, nº).

### Ajustes de estudo

- **Foco no topo:** dentro do tópico, "Iniciar foco" fica ao lado de Ouvir, numa barra que acompanha a rolagem.
- **Celular:** Foco, Ouvir e Reportar numa barra só, embaixo; o player abre acima dela.
- **Vídeos coerentes** (reporte do aluno Eliseu): o vídeo precisa falar do núcleo do tópico (título e descrição); shorts, enquete, vlog, react, motivação, outro idioma e entretenimento ficam de fora; ordem por coerência e depois visualizações. Cache novo (`__v2__`).

**Testes.** `tests/fala.test.js`, `tests/panorama.test.js`, `tests/worker.test.js` e casos novos em `tests/videobusca.test.js`: 222 passando. Testado em localhost: player (painel e Chrome do Victor), barra do celular, panorama com IA simulada e PDF fictício (`localhost:5502/?demo=panorama`), varredura real no site do TJ-RJ pelo intermediário. **Não testado:** IA real lendo um edital e o site do órgão (o App Check bloqueia no localhost) e vídeos com a API real.

**Publicação.** Antes do app: publicar o `firestore.rules` (coleção `panoramas`). Depois: testar no site com um edital real (sugestão: TJ-RJ).

## v1.13.1 — Varredura do site do órgão no mundo real

Teste com a IA real no site publicado (29/11/2026), edital de Italva, Fiscal de Tributos: a leitura do edital deu 6 dados conferidos em 15 s (salário R$ 5.787,60, 1 vaga + CR, 30 h, superior em qualquer área, atribuições, prova). A varredura do site da prefeitura leu 1 página: o site monta o menu com JavaScript e devolve a mesma casca em qualquer endereço.

**O que muda.** Sem links úteis na página inicial nem mapa do site, a varredura tenta os endereços de costume (/concursos, /transparencia, /servidor, /legislacao…). Subdomínios do órgão contam como o mesmo site. Página com o texto igual a uma já lida é ignorada (não gasta a IA). Sem nada legível, o panorama avisa que o site do órgão não pôde ser lido e aponta o link.

**Testes.** 223 passando; varredura real: Italva (1 página, aviso) e TJ-RJ (11 páginas, com remuneração).

## v1.14 — Trocar o edital ou o cargo e retificação com data nova (backlog 3)

**O que faz.** Em Editar trilha (com a trilha aberta), "Trocar o edital ou o cargo": o aluno manda o edital novo (arquivo ou texto) e o cargo; o SIPC lê, mostra o que muda (tópicos que continuam, com quantos já estudados; que entram; que saem) e a data da prova do edital novo, e só troca depois de "Confirmar a troca". Na aba Datas, quando a retificação muda a data da prova, o SIPC pergunta "Usar a nova data?".

**Racional.** Reporte do Rodolfo e pedido do Victor: edital novo ou troca de cargo obrigavam a criar outra trilha e perder o progresso.

**Regras de negócio** (`js/nucleo/troca.js`).
- Cada tópico antigo procura o par no edital novo: mesma matéria e tópico; mesmo tópico em outra matéria (matéria renomeada); o tópico mais parecido (palavras em comum, 60% ou mais), com bônus se a matéria também é parecida. Um tópico novo recebe só um antigo.
- O progresso vai para a chave nova: concluídos, revisões (etapa e próxima data), questões, "continuar de onde parou" e rascunhos. Se dois antigos caírem no mesmo novo, vale a revisão mais avançada e a data mais recente.
- Tópico que saiu: o histórico fica (concluído e questões), a revisão vai para `revisoesArquivadas` e ele sai do plano.
- Datas que o aluno adicionou continuam; as do edital são trocadas pelas novas. A data da prova nova só vale se o aluno marcar.
- Nada é gravado antes da confirmação; a trilha é gravada antes do progresso (se falhar, nada muda). O panorama é refeito com o edital novo.

**Testes.** `tests/troca.test.js` (6 testes): 229 passando. Testado em localhost com IA simulada: troca com matéria renomeada, tópicos renomeados, um que sai e dois que entram (progresso e revisão migrados, data nova aplicada); retificação com data nova (pergunta, "Usar a nova data" aplica). **Não testado:** IA real lendo o edital novo (bloqueada no localhost).

## v1.15 — "Trilhas" são os concursos; próximos dias no Hoje (backlog 5)

**Pedido.** O Victor achou confusas a aba "Trilha" (os próximos dias) e "Minhas trilhas" (os concursos), com o mesmo nome. Entre três opções (`prototipo/trilhas-opcoes.html`), escolheu a C em 29/11/2026.

**O que muda.**
- A aba **Trilhas** (menu de baixo e lateral) mostra os concursos: a trilha aberta em destaque, com Panorama do concurso, Editar trilha e Trocar o edital ou o cargo; as outras trilhas com Abrir, Editar e Excluir; e Nova trilha.
- A antiga aba "Trilha" vira a seção **Seus próximos dias**, no fim do Hoje, a partir de amanhã (o dia de hoje já é a lista de cima).
- "Minhas trilhas" sai do Mais (já está na barra). O nome da prova no topo continua levando às trilhas. A tela "Minhas trilhas" de antes continua só quando não há trilha aberta.
- Quem tinha a aba antiga guardada cai no Hoje.

**Testes.** 229 passando. Testado em localhost (sem conta, duas trilhas simuladas): aba Trilhas com a aberta e a outra, progresso das duas, atalhos; próximos dias no Hoje; barra do celular (Hoje, Trilhas, Revisões, Painel), sem rolagem lateral.

## v1.16 — Material de apoio: perfil da banca (backlog 15)

**O que faz.** Depois da leitura do edital, a etapa opcional "Material de apoio" aceita até 5 arquivos (PDF, Word ou TXT): provas anteriores, exercícios, apostila. A IA descreve como a banca pergunta (enunciados, comandos típicos, pegadinhas, temas, formato) e essa descrição, o "perfil da banca", entra nas instruções das questões daquela trilha. Também em Editar trilha › Material de apoio (trocar e apagar).

**Racional.** Pedido do Victor (29/11/2026): em concursos com pouca coisa na internet (exemplo dele: seminário de teologia), o material do aluno é a melhor referência do estilo.

**Regras de negócio** (`js/nucleo/apoio.js`).
- Os arquivos são lidos no aparelho; vai para a IA só um recorte (até 60 mil caracteres), com os trechos que parecem questão primeiro. A IA não usa busca na internet.
- Fica guardado só o perfil (texto curto) no documento da trilha (`perfilBanca`), que é do aluno: não aparece para outros e não entra no cache comum. Arquivos e texto inteiro nunca são guardados.
- Frase com 60 caracteres ou mais copiada do material é retirada do perfil (`semCopia`). As questões continuam inéditas: o perfil descreve o estilo; a instrução proíbe copiar frases.
- Sem questões nem exercícios no material, não há perfil (mensagem ao aluno).
- Texto de transparência na própria etapa ("O que acontece com os seus arquivos") e na política de privacidade.

**Testes.** `tests/apoio.test.js` (5 testes): 234 passando. Testado em localhost com IA simulada: etapa no assistente (perfil montado e gravado na trilha), questões recebendo o perfil, Editar trilha (ver, apagar). Corrigido no teste: a escolha de arquivos se perdia porque a tela era redesenhada antes de ler o campo. **Não testado:** a IA real descrevendo um material de verdade.

## v1.17 — Mapa visual animado e Central de ajuda com prints (backlog 6 e 11) · publicada em 30/11/2026

**O que faz.** No Mapa visual, cada ramo tem uma cor e um ícone que diz o papel dele (conceito, requisitos, prazo, exceção, tipos, etapas e outros); o ícone se desenha na abertura. "Apresentar ramo a ramo" destaca um ramo de cada vez, no tempo de leitura, com Pausar, Anterior, Próximo e Encerrar; "Apresentar com voz" lê cada ramo com a voz e a velocidade do Ouvir. No celular, a lista do mapa tem as mesmas cores e ícones. Na Central de ajuda, cada assunto mostra o print da tela e, quando há guia, "Me guiar na tela"; guias novos Panorama e Trilhas; assunto novo Mapa visual.

**Racional.** Pedidos do Victor (31/10 e 29/11/2026): o mapa só com caixas estava pobre ("gifzinhos"), e a ajuda era só lista de passos. Tudo gratuito: ícones desenhados no próprio app (estilo Lucide, licença ISC), sem serviço externo nem imagem gerada por IA. Publicada antes do simulado, a pedido do Victor; o simulado passa a ser a v1.18.

**Regras de negócio.**
- `js/nucleo/mapa.js`: ícone pelas palavras do rótulo do ramo (a regra mais específica vence; sem regra, um ponto), 6 cores com contraste para texto branco, tempo de cada ramo na apresentação (3,5 a 12 s, pelo número de palavras) e o texto da voz.
- A voz da apresentação é a mesma escolhida no Ouvir; sem voz natural no navegador, aparece a dica de abrir no Microsoft Edge (as vozes Francisca, Antônio e Thalita só existem lá).
- Prints da ajuda só com dados fictícios: `js/demo.js` (modo demonstração do app, só no localhost: `?demo=app&aba=…&topico=teoria|mapa&apresentar=1`) e `scripts/prints-ajuda.mjs` refaz `img/ajuda/*.jpg`. Rodar antes de publicar mudança de tela. O Playwright fica fora do Drive, em `%USERPROFILE%\.sipc\ferramentas`.

**Testes.** `tests/mapa.test.js` (5 testes): 239 passando. Testado no navegador local com o modo demonstração: mapa, apresentação com e sem voz, Ajuda com prints, guia do Panorama. **Não testado:** celular de verdade; a voz natural foi conferida pela regra de escolha (teste), não ouvida no Edge.

## v1.18 — Simulado (backlog 13) · publicada em 30/11/2026

**O que faz.** Aba Simulado no menu (Estudar). O aluno escolhe 10, 20 ou 30 questões, ou a prova completa no número do edital. As questões são inéditas, do edital todo, com cada matéria na proporção do peso; dentro da matéria, primeiro os tópicos estudados com pior acerto, e tópico não estudado também cai. Cronômetro proporcional ao tempo da prova (do panorama; sem ele, 3 min por questão), uma pausa, entrega automática no fim do tempo, grade para pular entre questões e aviso de questões em branco. Resultado: nota, acerto por matéria, tempo por questão, gabarito comentado dos erros, diferença para o simulado anterior; aba com a evolução (últimos 10) e a média dos últimos 5.

**Racional.** Pedido do Victor (31/10/2026); formato decidido com ele em 30/11/2026. "Chance de aprovação" virou comparação com a nota de corte de um concurso anterior **só com fonte** (informada pelo aluno, com o selo "Informado por você"); sem fonte, não aparece. Sem as notas reais dos candidatos, uma porcentagem seria inventada.

**Regras de negócio** (`js/nucleo/simulado.js`).
- Distribuição pelo peso com maiores restos; até 5 questões por tópico (uma chamada à IA cada); 3 chamadas em paralelo.
- Tópico sem teoria gerada: a IA cobra os pontos centrais e pacíficos do tema, sem número de lei de que não tenha certeza (`js/ia.js`).
- Se vier menos da metade das questões, o simulado não começa (mensagem e "Tentar de novo"); se vier mais da metade, começa com o tempo ajustado e aviso.
- Erros: entram no registro de acertos (`S.E.questoes`, "Precisa de atenção") e a revisão dos tópicos estudados vem amanhã (consolidado volta à escada), como nas questões do dia.
- Na trilha ficam só números: `S.E.simulados` (até 30) e `S.E.notaCorte`. A prova em andamento fica no aparelho (localStorage) para não se perder ao recarregar.

**Testes.** `tests/simulado.test.js` (9 testes): 248 passando. Testado no localhost com o modo demonstração (questões fictícias no lugar da IA): montar, responder, pausar, aviso de brancos, entregar, resultado com nota de corte e evolução. **Não testado:** a IA real gerando um simulado inteiro (o App Check bloqueia o localhost) e o celular.

## v1.18.1 — Simulado de cada trilha · publicada em 30/11/2026

**O que corrige.** Reporte do Victor (30/11/2026): o simulado não acompanhava a troca de trilha. O histórico e a nota de corte já eram da trilha (`S.E`), mas o simulado em andamento e o resultado na tela ficavam na memória do app. Agora cada simulado guarda a trilha dele (`SIM.trilha`); ao trocar, o da outra trilha fica guardado no aparelho com a chave dela, com o relógio parado, e volta quando o aluno abre aquela trilha. Entregar só grava na trilha do simulado; um simulado que termina de ser preparado depois da troca fica esperando na trilha dele.

**Testes.** 248 passando. Testado no localhost: começar na trilha A, trocar para B (nada aparece nem é gravado em B), voltar para A (simulado e resposta preservados) e entregar (histórico só em A).

## v1.18.2 — Configurar o simulado · publicada em 30/11/2026

**O que faz.** Pedido do Victor (30/11/2026, print de uma trilha sem "Prova completa"): o aluno configura o simulado. "1. Sua prova": questões e duração da prova real, do edital (panorama) ou informadas/corrigidas pelo aluno (selo "Informado por você"; a do aluno vale mais). "2. Quantas questões": 10, 20, 30, a prova completa ou outro número (5 a 120). "3. Tempo": no ritmo da prova real; sem a duração, 3 min por questão. Configuração e prova guardadas na trilha (`S.E.simConfig`, `S.E.provaSim`).

**Testes.** `tests/simulado.test.js` (12 testes): 251 passando. Testado no localhost: duração informada, prova completa, outro número (45 → 3h), número inválido recusado, trilha sem panorama mostra o formulário, cada trilha com a sua configuração.

## v1.19 — Alerta de concursos (backlog 19, versão inicial) · publicada em 12/12/2026

**O que faz.** Perfil em 2 passos (áreas, escolaridade, curso e cargo opcionais; estados, aceitar mudar, militar, salário mínimo), lista "Para você" com as situações aberto, em andamento, autorizado e previsto, cada cartão com motivos, ressalvas e fonte com data; detalhe com linha do tempo e fonte oficial; Acompanhar; avisos dentro do app (concurso novo que combina, mudança de situação dos acompanhados, inscrição acabando em 7 e 2 dias) com selo no menu; Criar trilha abre a criação de trilha com nome e banca e explica onde pegar o edital. Entradas: Acompanhar › Alerta de concursos, Trilhas e passo 1 da criação de trilha.

**Racional.** Pedido do Victor (10/12/2026), protótipo `prototipo/radar-concursos.html`. Escopo enxuto escolhido por ele; requisitos, jornada e heurísticas de Nielsen em `docs/ALERTA-CONCURSOS-REQUISITOS.md`. Diferencial: perfil → concursos que combinam → trilha.

**Regras de negócio** (`js/nucleo/radar.js`).
- Só entra concurso com fonte oficial (link https e data). Fontes desta versão: planilha de autorizações do Ministério da Gestão (só "Provimento Originário" e "Contratação Temporária"; provimento adicional ou excepcional é chamar aprovados de concurso antigo) e lista "em andamento" da FGV. Vunesp (403 para robô), Cesgranrio (lista por JavaScript), FCC e IBFC (robots/bloqueio) e Cebraspe ficam fora.
- "Em andamento": edital publicado, fase não informada pela fonte. Nunca vira "aberto" sem data de inscrição.
- Barram: escolaridade acima da do aluno; estado fora dos marcados (se não aceita mudar; nacional sempre passa); salário informado abaixo do mínimo; militar sem o aluno pedir; área fora das marcadas, salvo o cargo escrito. O que a fonte não informa vira ressalva, não barreira. Nível em palavras ("Combina muito"/"Combina"), nunca percentual.
- Primeiro acesso só registra o que o aluno já viu; "novos" valem dali em diante. Aviso visto não volta.
- Dados do aluno em `users/{uid}/alerta/atual` (regra atual já cobre); visitante no localStorage; nada vai para a IA. "Apagar meu perfil do alerta" apaga tudo.
- Catálogo `data/concursos.json` gerado por `node ferramentas/coletar-concursos.mjs` (rodar à mão até o Cron do Worker).

**Testes.** `tests/radar.test.js` e `tests/coleta.test.js` (28 testes): 278 passando. Testado no localhost como visitante, no computador e no celular: perfil, lista, detalhe, acompanhar, avisos simulados, criar trilha e persistência. **Não testado:** com conta (o App Check bloqueia o localhost); conferir no ar.

## v1.19.1 — Arquivos sempre da mesma versão · publicada em 12/12/2026

**O que corrige.** Print do Victor (12/12/2026): logo depois da v1.19, o rodapé dizia 1.19, mas o menu não tinha o Alerta de concursos. O GitHub Pages deixa o navegador guardar cada arquivo por 10 minutos; o index.html veio novo e o js/app.js (que monta o menu) veio do cache, antigo.

**Como.** Cada arquivo do app é pedido com a versão no endereço (`js/app.js?v=1.19.1`), inclusive os módulos que o main.js importa. Versão nova = endereço novo = arquivo novo. Se o index.html ainda estiver no cache, ele pede os arquivos antigos, todos da mesma versão: nada se mistura.

**Regra de trabalho.** A cada versão, rodar `node ferramentas/versao.mjs <versão>` junto com o rodapé e as Novidades. O teste `tests/versao.test.js` falha se algum arquivo ficar sem a versão ou com versão diferente da do rodapé.

## v1.19.2 — Questões voltam a carregar · publicada em 14/12/2026

**O que corrige.** Relato do Victor: conteúdo e questões não carregavam. Reproduzido no Chrome dele em 12/12/2026: a teoria abria, mas as questões ficavam em "Criando 10 questões" por uns 90 s e terminavam em "a IA devolveu uma resposta incompleta". O App Check não era a causa: todas as chamadas voltaram 200 e o painel Falhas da IA mostrava 0 bloqueios.

**Causa.** O Gemini (`gemini-3.5-flash-lite`) passou a devolver a lista solta (`[{...},{...}]`) em vez de `{"questoes":[...]}`, às vezes com as alternativas em `alternativa_a`…`alternativa_e` e o gabarito como letra. Em outra resposta o JSON veio quebrado (faltou uma aspa). O `extrairJSON` pegava do primeiro `{` ao último `}`, juntava os objetos da lista num texto inválido, e as 4 tentativas falhavam igual.

**Como.** As questões são pedidas com saída estruturada do Gemini (`responseSchema`, em `esquemaQuestoes`): o modelo é obrigado a devolver JSON válido na forma pedida. Testado no Chrome do Victor: 2 de 2 respostas válidas, 10 questões com 5 alternativas, em ~12 s (antes, ~90 s até o erro). Como segunda proteção, `extrairJSON` lê o JSON inteiro e, se houver texto em volta, fecha o primeiro objeto ou lista no ponto certo. `validarQuestoes` aceita a lista solta, as alternativas em campos ou como objeto, o gabarito como letra ou número em texto e o Certo/Errado em texto; uma questão quebrada é descartada e as outras aparecem (com o aviso "Vieram X de N"). 9 testes novos (289 passando).

**Não feito aqui.** O conteúdo do tópico (teoria) ainda é pedido sem esquema; nos testes ele carregou, mas pode receber o mesmo tratamento.

## v1.20.1 — Correção do bloqueio do App Check · publicada em 26/12/2026

**Caso (Admin, 22/12):** o Rodolfo teve 5 "Bloqueio do App Check" em 21 s (11:56), todos "Requests throttled due to previous 403 error. Attempts allowed again after 23h32".

**Causa:** um 403 na troca do token do reCAPTCHA Enterprise (o reCAPTCHA reprovou o navegador naquele momento) faz o SDK do App Check bloquear novas tentativas por 24 h. Conferido no `firebase-app-check` 12.17.1: o bloqueio fica só na memória da página (`ReCaptchaEnterpriseProvider._throttleData`), então recarregar libera uma nova tentativa. Cada clique depois disso falhava na hora e virava outro evento. Com `useLimitedUseAppCheckTokens: true`, cada chamada da IA faz uma verificação nova do reCAPTCHA, o que multiplica as chances de um 403.

**O que muda:**
- `criarTravaAppCheck` (iautil.js): depois do 1º bloqueio, a página não chama mais a IA; as repetições devolvem o mesmo erro marcado como já registrado (um evento por página).
- Mensagem ao aluno: no 1º bloqueio da sessão, "recarregue a página e tente de novo"; do 2º em diante, a mensagem antiga (VPN, bloqueador, navegador dentro de outro app). Contagem em `sessionStorage`.
- Admin: "Falhas da IA" conta sessões com bloqueio, não cliques; "Últimas ações" junta repetições seguidas ("5 vezes") e traduz o detalhe ("nova tentativa barrada pelo bloqueio anterior · libera em 23h32"); rótulos para `apoio-apagado` e `guia`.
- **Token normal na IA (decisão do Victor, 26/12):** `useLimitedUseAppCheckTokens: false`. A IA usa o token do App Check que vale ~1 h e o SDK renova sozinho, em vez de uma verificação do reCAPTCHA por chamada: menos chances de 403 e menos avaliações gastas da cota. Perde-se a proteção contra repetição de um token copiado (que o Firebase AI Logic ainda não conferimos se cobra). Com o token normal, o 403 pode vir ao abrir a página: aí a IA responde 401 "App Check token is invalid", que a trava também reconhece.

## v1.20 — Alerta de concursos com os dados do edital · publicada em 14/12/2026

**Origem.** Escopo decidido pelo Victor em 13/12/2026 (plano em `docs/PLANO-V1.20-DADOS-DO-EDITAL.md`): nenhum dos 123 concursos do catálogo tinha salário e só 12 tinham cargo.

**O que muda.**
- **Coleta lê os editais da FGV** (`ferramentas/editais-coleta.mjs`): acha o edital na página do concurso (o retificado mais novo), lê o PDF no Node (`ferramentas/pdf-node.mjs`) e passa à IA (`ferramentas/gemini-node.mjs`, chave só no PC do Victor em `%USERPROFILE%\.sipc\`). Cada cargo guarda escolaridade, requisito, salário e vagas com o trecho do edital; sem trecho, o dado cai. Resultado completo em `data/editais/<id>.json` (cache: mesmo edital não é lido de novo); o catálogo recebe o resumo. 70 editais lidos em 14/12.
- **Alerta por cargo** (`js/nucleo/radar.js`, `js/alerta.js`): cartão com faixa de salário e níveis; detalhe com a tabela de cargos e o aviso "Lido do edital com ajuda de IA… Confira sempre no edital oficial".
- **Salário digitado** pelo aluno e faixas de R$ 15 e 20 mil; **filtros** por área, estado e busca; escolaridade deduzida pelo cargo (juiz, delegado…).

**Não muda.** Regras do Firestore e dados guardados do aluno. Nenhum dado do aluno vai para a IA; a IA lê só os editais, que são públicos. Texto de privacidade atualizado para dizer isso.

**Ficou para depois.** Formação exigida separada por cargo (cursos aceitos, especialização, experiência, registro em conselho), pedido do Victor em 13/12; conferência humana de 10 editais sorteados contra o PDF (etapa 9 do plano), não feita antes de publicar.

## v1.19.3 — Correções da abertura e do cronômetro · publicada em 14/12/2026

**Origem.** Levantamento dos reportes e do registro de uso no Admin em 13/12/2026. Os 14 reportes do Reportar são de 24/10 a 05/11 e continuam todos com status "novo"; nenhum chegou depois disso. Os bugs abaixo vieram do registro de uso (eventos `carregamento-travado`) e do console do site.

**O que corrige.**
- **Aluno novo travado no primeiro acesso (03/12, celular).** Depois de aceitar o aviso de privacidade, o app gravava o perfil e logo lia de novo do banco. A leitura ficou 27 s em "Lendo seu perfil", o vigia mostrou "Não consegui abrir agora" e o aluno saiu sem criar trilha. Agora o aceite segue com o perfil que acabou de gravar (`aoMudarLogin(u, perfilConhecido)`), sem a segunda leitura.
- **Erro com a trilha quase aberta (03/12, celular).** O vigia de 25 s somava a abertura inteira (Firebase, login, perfil, trilhas, trilha). No celular lento, a tela de erro apareceu 1 s antes de a trilha abrir. Agora o relógio recomeça a cada etapa (`S._etapaVigiada`): o limite de 25 s e o aviso de 8 s valem por etapa.
- **Erro no console ao abrir o site.** O cronômetro de foco checava `SIPC.foco` antes de o `js/main.js` carregar (`SIPC is not defined`, `js/foco.js`). O aluno não via, mas o erro entrava nos 5 erros presos a todo reporte. Agora espera o app carregar.

**Não muda.** Regras do Firestore, dados guardados e textos de privacidade.

**Reportes antigos (24/10 a 05/11).** A maioria já foi resolvida por versões seguintes e só falta fechar no Admin: vídeo abrindo no YouTube (v1.7.1), mudar as horas por dia (v1.11, Editar trilha), matérias faltando no edital (v1.11, trecho em volta do cargo), gabarito das questões (questões comentadas e simulado), excluir reportes no Admin (v1.9, status). Continuam abertos: lentidão para carregar conteúdo e questões (IA na cota gratuita; item 17 do BACKLOG) e um conteúdo de Contabilidade dentro de Logística (31/10, modo teste, sem dados para reproduzir).
