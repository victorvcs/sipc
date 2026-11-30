# SIPC — Plano de versões (v1.13 em diante)

Montado em 29/11/2026 com a prioridade do Victor. Os detalhes de cada item estão em `docs/BACKLOG.md` (número entre parênteses), e as regras de versão em `docs/EVOLUCOES.md`.

## Ordem do Victor

1. Panorama do concurso e da carreira (7)
2. Editar trilha: trocar edital ou cargo e a retificação mudar a data da prova (3)
3. Juntar "Trilha" e "Minhas trilhas" (5)
4. Provas anteriores e material de apoio para as questões (15), antes do simulado
5. Simulado (13)
6. Mapa visual animado (6) e Central de ajuda com prints (11)

O áudio (16), pedido depois, entra junto com o 1º item: é pequeno, já começou na branch e não depende de decisão.

## Versões

| Versão | O que entra | Tamanho | Decisão do Victor antes de começar |
|---|---|---|---|
| **1.13** | Panorama do concurso, 1ª etapa (7) + Ouvir o conteúdo com a voz do aparelho (16) | médio | Aprovar o rascunho visual do panorama |
| **1.14** | Trocar edital ou cargo sem perder o progresso; retificação muda a data da prova (3) | médio | Nenhuma |
| **1.15** | Uma tela só para as trilhas (5) | pequeno | Escolher entre 2 ou 3 opções de tela |
| **1.16** | Material de apoio na criação da trilha: perfil da banca só da trilha (15) | médio | Aprovar o texto de transparência (o que é lido, o que nunca é guardado) |
| **1.17** | Simulado (13) | grande | Conversa de 10 minutos: formato, duração, resultado |
| **1.18** | Mapa animado (6) + Central de ajuda com prints e "Me guiar" (11) | médio | Nenhuma |

### v1.13 — Panorama do concurso + Ouvir

- **Panorama:** depois da leitura do edital e no cartão da trilha, uma linha do tempo visual. Mostra salário inicial, benefícios, carga horária, regime, atribuições e onde pode trabalhar, só com o que o edital traz. Cada número cita a fonte (página ou trecho do edital), e o que faltar aparece como "não informado no edital". Nada de salário final nem aposentadoria nesta etapa.
- **Ouvir:** botão "Ouvir" na teoria, nas questões (o gabarito só depois de corrigir) e na revisão. Velocidade de 0,75× a 2×, escolha da voz em português do Brasil (feminina primeiro), seção atual destacada, pular seção e continuar de onde parou. Junto vem uma revisão com o leitor de tela (nomes dos botões, foco, ordem).
- **Medir no piloto:** eventos `ouvir` e `panorama` no Admin.

### v1.14 — Trocar edital ou cargo

- Em Editar trilha: "Trocar o edital ou o cargo". O SIPC lê de novo e mostra o que muda: matérias novas, tópicos que saem, tópicos que continuam.
- O progresso dos tópicos que continuam é mantido, pelo nome da matéria e do tópico. Os que saem ficam guardados e não aparecem no plano.
- Retificação com data nova da prova: o SIPC pergunta "Usar a nova data?" e o plano se reorganiza a partir de hoje.

### v1.15 — Uma tela só para as trilhas

- Antes de codar, mostro 2 ou 3 opções de tela lado a lado, para o Victor escolher.

### v1.16 — Material de apoio

- Etapa opcional depois do edital, com "Pular"; também em Editar trilha.
- Vários arquivos, lidos no navegador. Só o "perfil da banca" fica guardado, na trilha do aluno; os arquivos e o texto inteiro nunca são guardados.
- As questões dessa trilha saem do cache comum.
- Exemplo para testar: o concurso do seminário de teologia.

### v1.18 — Simulado (decidido com o Victor em 30/11, publicada em 30/11)

- **Tamanho:** o aluno escolhe 10, 20 ou 30 questões, ou "prova completa" no número do edital. Cada 5 questões é uma chamada à IA.
- **Assuntos:** o edital todo, cada matéria na proporção do peso; tópico ainda não estudado também cai. Sem teoria do tópico, a questão sai do nome do tópico e do perfil da banca (v1.16), com a mesma regra de nunca inventar lei ou número.
- **Tempo:** cronômetro proporcional ao da prova do edital; entrega sozinho quando acaba; uma pausa permitida.
- **Resultado:** nota geral, acerto por matéria e tempo médio por questão; cada erro vira revisão do tópico, com o gabarito comentado; evolução entre simulados (como a da redação).
- **Chance de aprovação:** nada de porcentagem inventada (decidido com o Victor em 30/11). O resultado compara a nota com a nota de corte de um concurso anterior só quando ela tem fonte (informada pelo aluno com a origem, ou do panorama), com o selo de origem; sem fonte, não mostra.

### v1.17 — Mapa animado + Central de ajuda (publicada em 30/11, antes do simulado)

- Mapa: caixas que aparecem em sequência, setas que se desenham e ícones animados de licença livre, tudo gratuito.
- Ajuda: prints refeitos por script a cada publicação e "Me guiar" em cada seção.

## Depois, ou travado

- **Panorama, 2ª etapa:** carreira completa (níveis, salário final, aposentadoria como estimativa), a partir da lei de cargos enviada pelo aluno ou da busca da IA com fonte.
- **Outras bancas (1):** a partir dos perfis da v1.16, revisados pelo Victor.
- **Avisos com o site fechado (2) e voz por IA (16):** dependem do plano pago. A voz por IA gratuita tem só 10 pedidos por dia (conferido em 29/11).

## Toda versão segue o mesmo rito

1. Antes: ver os reportes dos alunos no Admin; bug que impede o uso passa na frente.
2. Branch `feature/v1.X`, testes (`npm test`) e teste no navegador local, no celular e no computador.
3. Regras do Firestore mudaram? O Victor publica as regras antes do app.
4. Rodapé, Novidades e Central de ajuda (`js/ajuda.js`) e `docs/EVOLUCOES.md` atualizados.
5. Ok do Victor → merge na `main`, tag `v1.X` e push. Depois, teste em produção com login.

## Piloto de dezembro

O ideal é ter a v1.13 e a v1.14 no ar antes de entrarem os 20–30 alunos do piloto: o panorama ajuda a decidir e a fazer o aluno voltar, e a troca de edital evita trilha errada no meio do caminho.
