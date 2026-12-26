/* ------------------------- novidades e central de ajuda -------------------------
   Toda funcionalidade nova entra nas duas listas, na mesma publicação:
   NOVIDADES diz o que mudou (a mais recente primeiro) e AJUDA ensina a usar.
   Script comum, carregado depois do app.js. */
const NOVIDADES = [
  {versao:'1.20.1', data:'26/12/2026', itens:[
    ['IA volta mais fácil depois da verificação de segurança', 'Se o seu navegador não passar na verificação de segurança da IA, o SIPC avisa uma vez só e pede para recarregar a página, o que costuma resolver. Antes, a IA ficava parada até o dia seguinte e cada clique repetia o erro.'],
  ]},
  {versao:'1.20', data:'14/12/2026', itens:[
    ['Alerta com cargos e salários do edital', 'Nos concursos da FGV, o alerta agora lê o edital e mostra cada cargo com a escolaridade, o salário inicial e as vagas. Cada número vem com o trecho do edital que o prova; o que não deu para confirmar aparece como "veja no edital". O filtro de salário passa a usar esses valores.'],
    ['Salário do seu jeito e filtros na lista', 'Além das faixas, você pode digitar o salário mínimo que aceita (12500, 12,5 mil ou 12k). Na lista, filtre por área, estado ou pelo nome do órgão ou do cargo.'],
  ]},
  {versao:'1.19.3', data:'14/12/2026', itens:[
    ['Abertura mais estável no celular', 'Com a internet lenta, o SIPC não mostra mais "Não consegui abrir agora" enquanto a trilha ainda está carregando. E quem acabou de aceitar o aviso de privacidade entra direto, sem esperar a leitura do perfil de novo.'],
  ]},
  {versao:'1.19.2', data:'12/12/2026', itens:[
    ['Questões voltam a carregar', 'A IA passou a responder as questões num formato um pouco diferente, e o SIPC recusava a resposta inteira: a tela ficava em "Criando questões" e depois mostrava erro. Agora o SIPC entende as variações e, se uma questão vier quebrada, mostra as outras em vez de perder todas.'],
  ]},
  {versao:'1.19.1', data:'12/12/2026', itens:[
    ['Atualizações sem recarregar à força', 'Quando sai uma versão nova, o SIPC passa a abrir com todos os arquivos novos. Antes, o navegador podia misturar arquivos antigos e novos por alguns minutos, e uma novidade (como o Alerta de concursos) não aparecia no menu.'],
  ]},
  {versao:'1.19', data:'12/12/2026', itens:[
    ['Alerta de concursos', 'Ainda não escolheu o concurso? Em Acompanhar › Alerta de concursos (ou em Trilhas), diga a área, a escolaridade, os estados e o salário que você aceita, e veja os concursos que combinam com você: em andamento, autorizados e previstos, cada um com o motivo e a fonte oficial. Toque em Acompanhar para ser avisado aqui quando o concurso mudar, ou em Criar trilha para começar a estudar.'],
  ]},
  {versao:'1.18.2', data:'30/11/2026', itens:[
    ['Configurar o simulado', 'Na aba Simulado, configure como é a sua prova (quantas questões e quanto tempo) e escolha o tamanho: 10, 20, 30, a prova completa ou outro número, de 5 a 120. O tempo segue o ritmo da sua prova, e a configuração fica guardada em cada trilha.'],
  ]},
  {versao:'1.18.1', data:'30/11/2026', itens:[
    ['Simulado de cada trilha', 'Cada trilha tem o seu simulado: ao trocar de trilha, a aba Simulado mostra o simulado, a evolução e a nota de corte daquela trilha. Um simulado em andamento fica guardado na trilha dele, com o relógio parado até você voltar.'],
  ]},
  {versao:'1.18', data:'30/11/2026', itens:[
    ['Simulado', 'Nova aba Simulado: escolha 10, 20 ou 30 questões, ou a prova completa do edital. As questões cobrem o edital todo, pelo peso de cada matéria, e o tempo corre como na prova. No fim, você vê a nota, o acerto por matéria, o gabarito comentado dos erros e a sua evolução. Os tópicos que você errou voltam para revisão.'],
    ['Nota de corte com fonte', 'Sabe a nota de corte de um concurso anterior? Informe com a fonte, e cada resultado mostra a distância até ela. O SIPC não calcula "chance de aprovação": sem as notas reais dos candidatos, seria um número inventado.'],
  ]},
  {versao:'1.17', data:'30/11/2026', itens:[
    ['Mapa visual com cores e ícones', 'Cada ramo do mapa tem uma cor e um ícone que diz o papel dele: conceito, regra, prazo, exceção. Toque em "Apresentar ramo a ramo" e o SIPC destaca um ramo de cada vez. Com "Apresentar com voz", a voz lê cada ramo.'],
    ['Central de ajuda com prints', 'Cada assunto da Ajuda mostra a tela de verdade e, quando dá, o botão "Me guiar na tela". Há guias novos para o Panorama e as Trilhas.'],
  ]},
  {versao:'1.16', data:'29/11/2026', itens:[
    ['Material de apoio', 'Tem provas anteriores, exercícios ou apostila do concurso? Depois de mandar o edital, ou em Editar trilha, anexe o material: o SIPC aprende como a banca pergunta e as suas questões ficam mais parecidas com as da prova. Os arquivos não são guardados.'],
  ]},
  {versao:'1.15', data:'29/11/2026', itens:[
    ['Trilhas e próximos dias', 'A aba Trilhas agora mostra os seus concursos: a trilha aberta, com atalhos para o panorama, editar e trocar o edital, e as outras trilhas. Os próximos dias de estudo, que ficavam na antiga aba Trilha, agora estão no fim do Hoje.'],
  ]},
  {versao:'1.14', data:'29/11/2026', itens:[
    ['Trocar o edital ou o cargo', 'Saiu edital novo ou mudou de cargo? Em Editar trilha, toque em "Trocar o edital ou o cargo". O SIPC mostra o que continua, o que entra e o que sai, e o que você já estudou vai junto para o edital novo.'],
    ['Retificação muda a data da prova', 'Mandou a retificação em Datas e a data da prova mudou? O SIPC pergunta se você quer usar a nova data, e o plano se reorganiza a partir de hoje.'],
  ]},
  {versao:'1.13', data:'29/11/2026', itens:[
    ['Panorama do concurso', 'Depois de ler o edital, o SIPC mostra o panorama do cargo: salário inicial, vagas, carga horária, carreira do início ao fim, histórico de nomeações, gratificações por formação, benefícios, regime e o link da inscrição. Cada dado mostra de onde veio, e "Conferir no edital" abre o seu PDF na página certa, com o trecho grifado. Fica no menu, em Concurso.'],
    ['Ouvir o conteúdo', 'Toque em Ouvir no tópico para escutar a teoria, as questões e a revisão. Dá para mudar a velocidade, a voz e pular de seção. No computador, as vozes mais naturais estão no Microsoft Edge.'],
    ['Foco no topo', 'Ao abrir um tópico, o cronômetro de foco fica no topo, ao lado de Ouvir. No celular, Foco, Ouvir e Reportar ficam numa barra só, embaixo.'],
    ['Vídeos do assunto', 'Os vídeos sugeridos agora precisam falar do tópico. Enquete, shorts e vlog ficam de fora.'],
  ]},
  {versao:'1.11.1', data:'15/11/2026', itens:[
    ['Leitura de PDF melhor', 'O SIPC lê os PDFs de edital sem quebrar palavras no meio e sem repetir o cabeçalho de cada página, e acha a data da prova no cronograma do edital. Se não achar, pede para você informar, em vez de chutar uma data.'],
  ]},
  {versao:'1.11', data:'15/11/2026', itens:[
    ['Editar a trilha', 'Mudou a rotina? Em Trilhas ou em Conta, toque em Editar trilha para mudar a data da prova, as horas por dia, os dias da semana e as questões por tópico. O que você já estudou continua, e o plano se reorganiza a partir de hoje.'],
    ['Reportar mais simples', 'Agora é uma pergunta só: se algo te impede, atrapalha, só incomoda ou se é uma ideia. Se faltar alguma coisa, o SIPC mostra o quê. E se a internet falhar, o reporte fica guardado e vai sozinho depois.'],
    ['Cargo no edital', 'Em editais grandes, com muitos cargos, o SIPC procura o seu cargo no arquivo inteiro. Se não achar, mostra os cargos que existem no edital para você escolher.'],
    ['Datas previstas no edital', 'As datas da aba Datas e do Painel mostram de onde vieram: previstas no edital ou adicionadas por você. A data que vale é sempre a do edital e das retificações oficiais.'],
  ]},
  {versao:'1.9', data:'12/11/2026', itens:[
    ['Reportar mais completo', 'No Reportar, diga quanto o problema atrapalha. Vão junto a versão do app e as suas últimas ações, para entendermos o que aconteceu sem precisar perguntar. Antes de enviar, toque em "ver o que vai" para conferir. No print, seu nome e seu e-mail aparecem cobertos.'],
    ['Acompanhe seus reportes', 'Em Conta › Meus reportes, veja tudo o que você mandou, em que pé está e a resposta da equipe. Quando algo for resolvido, o SIPC avisa na próxima vez que você entrar. Você também pode apagar um reporte seu.'],
  ]},
  {versao:'1.8.1', data:'08/11/2026', itens:[
    ['Aviso mais claro quando a IA não responde', 'Se o seu navegador não passar na verificação de segurança da IA, o SIPC explica o que fazer (outro navegador, sem VPN) em vez de pedir para recarregar, o que não resolvia.'],
  ]},
  {versao:'1.8', data:'08/11/2026', itens:[
    ['Datas em qualquer agenda', 'Na aba Datas, cada data vai para o Google Agenda ou para o Outlook. Se você usa outra agenda, como a do iPhone, baixe o arquivo com todas as datas: a agenda avisa na véspera, mesmo com o SIPC fechado.'],
    ['Lembrete de retificação', 'Dois dias antes de cada data do edital, o SIPC lembra você de conferir se saiu retificação.'],
    ['Vários arquivos de uma vez', 'Se o concurso tem edital, cronograma e anexos separados, mande todos juntos na aba Datas. O SIPC junta as datas.'],
    ['Datas do edital protegidas', 'As datas lidas do edital não podem mais ser apagadas por engano. Só as datas que você adicionou têm o botão de remover.'],
    ['Detalhes já na primeira redação', 'A aba Discursiva mostra a nota por critério, o ponto para focar e o que corrigir desde a primeira redação.'],
    ['Aviso de questões a menos', 'Se a IA entregar menos questões do que o pedido, o SIPC avisa e você pode gerar de novo.'],
  ]},
  {versao:'1.7.1', data:'31/10/2026', itens:[
    ['Vídeos dentro do SIPC', 'A busca agora tenta de outras formas antes de desistir, e os vídeos aparecem também em tópicos que ficavam sem nenhum. Se não houver vídeo, o aviso fica aqui mesmo, sem mandar você para o YouTube.'],
  ]},
  {versao:'1.7', data:'31/10/2026', itens:[
    ['Menu novo', 'As seções agora ficam em grupos: Estudar, Acompanhar e Geral. No computador, o menu fica na lateral. No celular, fica em uma barra embaixo, e o resto está em Mais.'],
    ['Trocar de trilha ficou mais fácil', 'Toque no nome da prova para trocar de trilha ou criar uma nova.'],
    ['Domínio por matéria', 'O Painel mostra cada tópico como um quadrado, do que falta estudar ao que já está consolidado, e o próximo tópico de cada matéria.'],
  ]},
  {versao:'1.6', data:'31/10/2026', itens:[
    ['Cronograma lido melhor', 'O SIPC procura as datas no edital inteiro, e o Painel mostra as próximas. Se a sua aba Datas está vazia, envie o edital de novo por lá.'],
    ['Menu mais completo', 'Novidades, Ajuda e Minhas trilhas agora ficam no menu principal. Novidades traz prints, e cada função tem um guia que mostra o caminho na tela.'],
    ['Sua evolução na redação', 'Cada correção fica guardada na sua conta. A aba Discursiva mostra a nota de cada redação, a média, a comparação com a anterior e o critério para focar.'],
    ['Relatório mais claro', 'A correção compara com a redação anterior, avisa quando o texto foge do tema e traz primeiro o que corrigir. Dá para reabrir as correções antigas.'],
  ]},
  {versao:'1.5.1', data:'31/10/2026', itens:[
    ['Discursiva mais fácil de usar', 'Trocar entre Discursiva e Raciocínio lógico não apaga mais o que você escreveu, e a correção aparece na tela ao terminar.'],
    ['Folha melhor no celular', 'Traço mais legível, ferramentas em uma linha e botões flutuantes fora do caminho enquanto você escreve.'],
  ]},
  {versao:'1.5', data:'31/10/2026', itens:[
    ['Escrita à mão na tela', 'Resolva o raciocínio lógico e escreva a redação com o dedo, o mouse ou a Apple Pencil, que entende a pressão. A IA corrige como se fosse a foto do papel.'],
    ['Desenho no rascunho', 'O rascunho das questões agora tem caneta, borracha e desfazer, para contas e tabelas-verdade. O desenho fica guardado só neste aparelho.'],
  ]},
  {versao:'1.4', data:'31/10/2026', itens:[
    ['Treino de discursiva', 'Cola do tema, 11 exercícios de estrutura e redação com correção por critérios, nota e versão modelo. Escreva no app ou mande a foto do papel.'],
    ['Raciocínio lógico', 'Gere um exercício, resolva no app ou no papel e a IA mostra onde foi o erro.'],
  ]},
  {versao:'1.3', data:'31/10/2026', itens:[
    ['Cronômetro de foco', 'Ligue ao começar a estudar e pause quando for fazer outra coisa. O Painel mostra as horas de hoje, da semana e o total.'],
    ['Cronograma do concurso', 'A aba Datas guarda inscrição, prova e outras datas do edital, avisa quando estão perto e manda para a sua agenda do Google.'],
    ['Sua evolução', 'A tela Hoje mostra a meta do dia, os dias que você adiantou e os marcos do edital. Passar da meta conta até um limite saudável.'],
    ['Novidades e ajuda', 'Este espaço: o que mudou no SIPC e como usar cada parte.'],
  ]},
  {versao:'1.2', data:'31/10/2026', itens:[
    ['Cargo obrigatório no edital', 'Você informa o cargo e a IA lê só as matérias dele, sem misturar as dos outros.'],
  ]},
  {versao:'1.1', data:'31/10/2026', itens:[
    ['IA mais rápida e estável', 'Conteúdo e questões saem em segundos, com menos erros de "serviço ocupado".'],
  ]},
];

const AJUDA = [
  ['Como começar', ['Crie sua conta ou entre com o Google.', 'Mande o edital e informe o seu cargo como está escrito no edital. A IA separa matérias, pesos e assuntos. Se não achar o cargo, mostra os que existem para você escolher.', 'Confira as matérias, a banca e diga quantas horas por dia você tem.', 'Pronto: a aba Hoje mostra o que estudar em cada dia.']],
  ['Encontrar cada seção', ['No computador, o menu fica na lateral, em três grupos: Estudar, Acompanhar e Geral.', 'No celular, Hoje, Trilhas, Revisões e Painel ficam na barra de baixo. Discursiva, Concurso, Datas e o resto ficam em Mais.', 'Em Trilhas ficam os seus concursos: a trilha aberta, as outras e o botão Nova trilha. Também dá para chegar lá tocando no nome da prova, no topo.']],
  ['Domínio por matéria', ['No Painel, cada quadrado é um tópico.', 'A estudar: você ainda não concluiu o tópico. Estudado: concluiu. Firme: concluiu e acertou 70% ou mais das questões. Consolidado: passou por todas as revisões.', 'Toque em Estudar para abrir o próximo tópico da matéria.']],
  ['Plano de hoje', ['Abra cada item da lista e siga até o fim.', 'No fim do Hoje, "Seus próximos dias" mostra o que vem nos próximos dias de estudo, com as revisões de cada um.', 'Faltou um dia? O plano se reorganiza a partir de hoje, sem acumular.', 'Saiu no meio? Use "Continuar de onde parou".']],
  ['Alerta de concursos', ['Abra em Acompanhar › Alerta de concursos, em Trilhas ("Ainda não escolheu o concurso?") ou no primeiro passo da criação de trilha.', 'Em 2 passos, diga as áreas, a escolaridade, os estados e o salário mínimo. O segundo passo pode ser pulado.', 'Cada cartão mostra a situação (aberto, em andamento, autorizado ou previsto), por que combina com você, o que a fonte não informa e de onde veio a informação, com a data. O que vale é sempre o edital e o site oficial.', 'Toque em Acompanhar para receber aqui os avisos daquele concurso: mudança de situação e inscrição acabando. O número no menu mostra os avisos novos.', 'Toque em Criar trilha para abrir a criação de trilha já com o nome e a banca. Ainda sem edital? Use o do último concurso do órgão e troque quando o novo sair.', 'Nada combinou? A lista mostra o que ampliar. Para mudar ou apagar seus dados, use Editar perfil.']],
  ['Panorama do concurso', ['Depois da leitura do edital, toque em "Ver o panorama". Depois de criar a trilha, ele fica no menu, em Concurso.', 'Cada dado tem um selo: Edital (azul), Site oficial do órgão (verde) ou Publicação antiga (laranja, use como estimativa).', 'Toque em "Conferir no edital" para abrir o seu PDF na página do dado, com o trecho grifado. Em outro aparelho, aparece o trecho em texto.', 'A carreira, o histórico de nomeações e as gratificações vêm do site oficial do órgão, quando ele publica. Se não aparecer, o órgão não publicou ou o SIPC não achou.', 'O que vale é sempre o edital, as retificações e o próprio órgão. Confira antes de decidir.']],
  ['Ouvir o conteúdo', ['No tópico, toque em Ouvir. A barra mostra o que está sendo lido.', 'Mude a velocidade (de 0,75× a 2×), troque a voz e pule de seção pelos botões da barra.', 'Saiu no meio? Ao voltar, a leitura continua de onde parou, neste aparelho.', 'Nas questões, o gabarito só é lido depois de corrigir.', 'No computador, as vozes mais naturais são as do Microsoft Edge (Francisca e Thalita).']],
  ['Material de apoio', ['Depois de mandar o edital, a etapa Material de apoio (opcional) aceita até 5 arquivos: provas anteriores, exercícios ou apostila.', 'O SIPC descreve como a banca pergunta (enunciados, comandos, pegadinhas) e as questões da sua trilha seguem esse estilo. Nada do material é copiado.', 'Os arquivos são lidos no seu aparelho e não são guardados: fica só a descrição, na sua trilha.', 'Para trocar ou apagar, use Editar trilha › Material de apoio.']],
  ['Estudar um tópico', ['Cada tópico traz história, resumos, mapa mental, analogias, vídeos e flashcards.', 'Depois vêm as questões no estilo da sua banca, com a justificativa de cada alternativa.', 'Ao concluir, o tópico volta para revisão em 1, 7 e 30 dias.']],
  ['Mapa visual', ['Na parte 2 do tópico, o mapa mostra o assunto inteiro numa olhada. Cada ramo tem uma cor e um ícone que diz o papel dele: conceito, regra, prazo, exceção, tipos.', 'Toque num ramo para destacá-lo. Toque de novo para ver todos.', 'Toque em "Apresentar ramo a ramo" e o SIPC destaca um ramo de cada vez, no tempo de leitura. Use Pausar, Anterior e Próximo quando quiser.', 'Com "Apresentar com voz", a voz lê cada ramo e passa para o próximo quando termina. Ela usa a mesma voz e a mesma velocidade do Ouvir.', 'No celular, o mapa vira uma lista com as mesmas cores e ícones.']],
  ['Simulado', ['No menu, em Simulado, confira como é a sua prova: quantas questões e quanto tempo. Vem do edital quando o SIPC acha; se não achar, ou se estiver errado, informe você.', 'Escolha o tamanho: 10, 20 ou 30 questões, a prova completa ou outro número, de 5 a 120. A configuração fica guardada em cada trilha.', 'As questões são inéditas e cobrem o edital todo, com cada matéria na proporção do peso. Tópico que você ainda não estudou também cai.', 'O tempo é proporcional ao da prova. Dá para pausar uma vez. Quando o tempo acaba, o simulado é entregue sozinho.', 'Responda na ordem que quiser: os números embaixo levam a cada questão. Em branco conta como erro.', 'No resultado: nota, acerto por matéria, tempo por questão e o gabarito comentado dos erros. Os tópicos que você errou entram em Precisa de atenção, e os já estudados voltam para revisão amanhã.', 'Na aba Simulado ficam a sua evolução e, se você informar, a nota de corte de um concurso anterior, sempre com a fonte.']],
  ['Cronômetro de foco', ['Ao abrir um tópico, toque em "Iniciar foco", no topo, ao lado de Ouvir. Ele fica visível enquanto você rola a página. Nas outras telas, o cronômetro aparece no canto inferior esquerdo.', 'Vai fazer outra coisa? Toque em "Pausar". Se você sair da página, ele pausa sozinho.', 'Use "Continuar" para retomar e "Encerrar" ao terminar a sessão.', 'As horas aparecem no Painel, em Tempo de foco.']],
  ['Sua evolução', ['Em Hoje, o quadro Sua evolução compara o seu foco cronometrado com a meta do dia.', 'Estudar além da meta adianta o plano e soma em "Dias adiantados".', 'O extra conta até 1,5 vez a meta, com teto de 6 horas por dia. Depois disso o melhor é descansar.', 'A cada 50 minutos de foco, o SIPC sugere uma pausa.']],
  ['Treino de discursiva', ['Na aba Discursiva, informe a banca e o tema. Na FGV, há 6 temas de TI no Judiciário com a cola pronta.', 'Passo 1: leia a cola do tema.', 'Passo 2: treine só a estrutura, começando pelo C-D-A-R-F (Conceito, Desdobramento, Aplicação, Riscos e Fechamento).', 'Passo 3: escreva a redação no app, à mão na tela ou mande a foto do papel.', 'A correção mostra a nota por critério, o que corrigir, os erros de português e uma versão modelo. A nota é uma estimativa, não a da banca.', 'Tem o espelho da banca? Cole no campo próprio: a correção segue o que ele pede.']],
  ['Sua evolução na redação', ['Cada correção de redação e de estrutura fica guardada na sua conta, em qualquer aparelho.', 'Desde a primeira redação, a aba Discursiva mostra a nota por critério, o critério para focar e o que corrigir na próxima.', 'A partir da segunda, aparecem também a média das últimas 5 e a diferença para a anterior.', 'Em "Correções guardadas", toque em Ver para reabrir o relatório completo.', 'A foto e o desenho não são guardados: só as notas, o feedback, o seu texto e o que a IA leu na imagem.']],
  ['Escrever e desenhar à mão', ['Na redação e no raciocínio lógico, toque em "Escrever na tela". A folha é corrigida como a foto do papel: não precisa enviar antes.', 'Nas questões, abra o Rascunho e toque em Desenhar. Esse desenho não vai para a IA.', 'Use caneta, borracha, Desfazer e Limpar. No iPad, a Apple Pencil engrossa o traço com a pressão e a palma apoiada é ignorada.', 'Para rolar a página, arraste fora da folha.', 'O desenho fica só neste aparelho e os mais antigos saem quando o espaço acaba. Em outro aparelho ele não aparece.']],
  ['Raciocínio lógico', ['Na aba Discursiva, escolha Raciocínio lógico e informe o assunto.', 'Resolva digitando, à mão na tela ou no papel, com a foto.', 'A IA mostra se acertou, em qual passo errou e o que treinar. Confira a resolução: a IA também pode errar.']],
  ['Datas previstas no edital', ['Na aba Datas ficam as datas previstas no edital, identificadas pelo SIPC. A leitura pode errar e o edital pode mudar: a data que vale é sempre a do edital e das retificações oficiais.', 'Toque em Google ou Outlook para levar a data à sua agenda. Para outra agenda (iPhone, celular), toque em "Baixar todas para qualquer agenda" e abra o arquivo. A agenda avisa mesmo com o SIPC fechado.', 'Dois dias antes de cada data do edital, o SIPC lembra você de conferir se saiu retificação.', 'Saiu retificação? Em "Saiu retificação?", mande o arquivo novo ou cole só o cronograma. Se o edital e o cronograma são arquivos separados, mande até 5 de uma vez. Se a data da prova mudou, o SIPC pergunta se você quer usar a nova no seu plano.', 'Para incluir um compromisso seu, use "Adicionar uma data". Ele não é apagado nas retificações, e só as datas que você adicionou podem ser removidas.']],
  ['Editar a trilha', ['Em Trilhas, toque em Editar trilha no cartão da trilha. Também dá pelo menu Conta › Sua trilha.', 'Mude a data da prova, as horas por dia, os dias da semana, as questões por tópico ou o nome.', 'O progresso continua: o plano se reorganiza a partir de hoje com o novo ritmo.', 'Saiu edital novo ou quer mudar de cargo? Com a trilha aberta, em Editar trilha, toque em "Trocar o edital ou o cargo". O SIPC mostra o que continua, o que entra e o que sai, e só troca depois que você confirmar. O progresso dos tópicos que continuam vai junto.']],
  ['Lembretes', ['Em Conta, escolha o horário e ative a notificação do navegador.', 'O aviso chega enquanto o SIPC estiver aberto em alguma aba.']],
  ['Reportar um problema ou ideia', ['Toque em Reportar, no canto inferior direito.', 'Passo 1: escolha uma opção. Me impede de estudar, Atrapalha, Só incomoda ou Tenho uma ideia.', 'Passo 2: conte o que aconteceu e toque em Enviar. Se faltar algo, o SIPC mostra em vermelho.', 'Sem internet ou com erro no envio? O reporte fica guardado neste aparelho e vai sozinho na próxima vez que você abrir o SIPC.', 'Conte o que aconteceu. O print da tela e as suas últimas ações vão junto e ajudam a resolver mais rápido.', 'Acompanhe em Conta › Meus reportes. Avisamos quando for resolvido.']],
];

const CHAVE_VISTA = 'sipc::novidade-vista';
// O que a versão atual permite fazer: alimenta o alerta e o topo da aba Novidades.
const DESTAQUES = [
  {titulo:'Simulado', texto:'Escolha o tamanho, faça no tempo da prova e veja a nota por matéria, o gabarito comentado e a sua evolução. Os erros voltam para revisão.', img:'img/ajuda/simulado.jpg', alt:'Aba Simulado', guia:'simulado'},
  {titulo:'Mapa visual com cores e ícones', texto:'Cada ramo do mapa tem uma cor e um ícone que diz o papel dele: conceito, regra, prazo, exceção. Toque em "Apresentar ramo a ramo" e o SIPC mostra um ramo de cada vez, com voz se você quiser.', img:'img/ajuda/mapa.jpg', alt:'Mapa visual de Atos administrativos com ramos coloridos e ícones', ajuda:'Mapa visual'},
  {titulo:'Central de ajuda com prints', texto:'Cada assunto da Ajuda agora mostra a tela de verdade e, quando dá, o botão Me guiar, que leva você até o lugar certo.', img:'img/ajuda/hoje.jpg', alt:'Tela do plano de hoje', ajuda:'Plano de hoje'},
  {titulo:'Panorama do concurso', texto:'Salário, vagas, carreira e o link da inscrição, cada dado com a origem e o trecho do edital.', guia:'panorama'},
  {titulo:'Suas trilhas', texto:'A trilha aberta, os atalhos para o panorama e para editar, e as outras trilhas num lugar só.', guia:'trilhas'},
];
// Print e guia de cada assunto da Central de ajuda. Os prints são refeitos com
// dados fictícios por scripts/prints-ajuda.mjs antes de cada publicação.
const AJUDA_VISUAL = {
  'Como começar':                {img:'img/ajuda/hoje.jpg', alt:'Plano de hoje de uma trilha de exemplo', guia:'menu'},
  'Encontrar cada seção':        {img:'img/ajuda/hoje.jpg', alt:'Menu lateral com as seções do SIPC', guia:'menu'},
  'Domínio por matéria':         {img:'img/ajuda/painel.jpg', alt:'Painel com o domínio de cada matéria em quadrados', guia:'dominio'},
  'Plano de hoje':               {img:'img/ajuda/hoje.jpg', alt:'Plano de hoje com revisões, tópicos novos e questões'},
  'Panorama do concurso':        {img:'img/ajuda/panorama.jpg', alt:'Panorama de um concurso fictício com salário, vagas e carreira', guia:'panorama'},
  'Ouvir o conteúdo':            {img:'img/ajuda/topico.jpg', alt:'Topo do tópico com o botão Ouvir e o cronômetro de foco'},
  'Estudar um tópico':           {img:'img/ajuda/topico.jpg', alt:'Tópico aberto na parte Teoria, com as 4 partes no topo'},
  'Simulado':                    {img:'img/ajuda/simulado.jpg', alt:'Aba Simulado com a escolha do tamanho e a evolução', guia:'simulado'},
  'Mapa visual':                 {img:'img/ajuda/mapa.jpg', alt:'Mapa visual com ramos coloridos e ícones'},
  'Cronômetro de foco':          {img:'img/ajuda/topico.jpg', alt:'Botão Iniciar foco no topo do tópico'},
  'Treino de discursiva':        {img:'img/ajuda/discursiva.jpg', alt:'Aba Discursiva com a escolha da banca e do tema', guia:'evolucao'},
  'Datas previstas no edital':   {img:'img/ajuda/datas.jpg', alt:'Aba Datas com as datas previstas no edital', guia:'datas'},
  'Editar a trilha':             {img:'img/ajuda/trilhas.jpg', alt:'Aba Trilhas com o cartão da trilha aberta', guia:'editar'},
  'Reportar um problema ou ideia': {guia:'reportar'},
};
function abrirAjuda(titulo){ S.ajudaAberta = titulo; irAba('ajuda'); setTimeout(() => { const d = [...document.querySelectorAll('.aj')].find(x => x.dataset.t === titulo); if(d){ d.open = true; d.scrollIntoView({block:'start', behavior:'smooth'}); } }, 80); }
// Abre a tela de cada passo. Trocar de tipo de treino não apaga o que o aluno escreveu.
const guiaDC = (tipo, passo, mao) => () => { S.aba = 'discursiva'; if(DC().tipo !== tipo) dcTipo(tipo); const d = DC(); if(passo) d.passo = passo; if(mao != null) d.mao = mao; render(true); };
const GUIAS = {
  simulado:{titulo:'Simulado', resumo:'Como montar, fazer e ler o resultado.', passos:[
    {abrir:() => irAba('simulado'), alvo:'.sim-chips', titulo:'Escolha o tamanho', texto:'Confira como é a sua prova (questões e tempo) e escolha o tamanho: 10, 20, 30, a prova completa ou outro número. O tempo segue o ritmo da prova.'},
    {alvo:'.simulado .bloco .btn', titulo:'Comece quando estiver pronto', texto:'O SIPC prepara as questões do edital todo, pelo peso das matérias. Depois o relógio começa a correr. Dá para pausar uma vez.'},
    {titulo:'No resultado', texto:'Nota, acerto por matéria e o gabarito comentado dos erros. Os tópicos errados voltam para revisão, e a evolução aparece nesta aba.'},
  ]},
  panorama:{titulo:'Panorama do concurso', resumo:'Onde ver salário, vagas e carreira, e como conferir no edital.', passos:[
    {abrir:() => irAba('concurso'), alvo:'.pan-cab', titulo:'O panorama do seu cargo', texto:'Aqui ficam os dados do concurso lidos no seu edital e no site do órgão. Fica no menu, em <b>Concurso</b>.'},
    {alvo:'.pan-legenda', titulo:'De onde veio cada dado', texto:'Cada dado tem um selo: <b>edital</b>, <b>site oficial</b> ou <b>estimativa</b>. Em caso de dúvida, vale sempre o edital.'},
    {alvo:'.pan-cta', titulo:'Monte o seu plano', texto:'Viu o panorama? Toque aqui para seguir para o plano de estudo.'},
  ]},
  trilhas:{titulo:'Suas trilhas', resumo:'Trilha aberta, outras trilhas e atalhos.', passos:[
    {abrir:() => irAba('trilhas'), alvo:'.trilha-card', titulo:'A trilha aberta', texto:'O cartão mostra a prova, o cargo, quanto falta e onde você parou.'},
    {alvo:'.tc-acoes', titulo:'Atalhos', texto:'Daqui você abre o panorama, edita a trilha ou troca o edital e o cargo.'},
    {alvo:'.trilha-nova', titulo:'Outra prova?', texto:'Crie uma trilha nova para cada concurso. Cada uma guarda o seu edital e o seu progresso.'},
  ]},
  editar:{titulo:'Editar a trilha', resumo:'Como mudar o ritmo, a data da prova e as questões.', passos:[
    {abrir:() => irAba('trilhas'), alvo:'.tc-acoes .btn.sec', titulo:'Editar trilha', texto:'Cada trilha tem o botão <b>Editar trilha</b>. Mude a data da prova, as horas por dia, os dias e as questões por tópico. O progresso continua.'},
  ]},
  reportar:{titulo:'Reportar', resumo:'Como mandar um problema ou uma ideia.', passos:[
    {alvo:'.reportar', titulo:'Reportar', texto:'Toque aqui, escolha uma opção (me impede, atrapalha, só incomoda ou ideia), conte o que aconteceu e envie.'},
  ]},
  dominio:{titulo:'Domínio por matéria', resumo:'Como ler os quadrados e escolher o que estudar.', passos:[
    {abrir:() => { S.aba = 'painel'; render(true); }, alvo:'.dom-legenda', titulo:'Os quatro níveis', texto:'<b>A estudar</b>, <b>Estudado</b>, <b>Firme</b> (70% ou mais de acerto) e <b>Consolidado</b> (passou por todas as revisões).'},
    {alvo:'.dom-qs', titulo:'Cada quadrado é um tópico', texto:'As matérias vêm do maior para o menor peso. Passe o mouse num quadrado para ver o nome do tópico.'},
    {alvo:'.dom-prox', titulo:'O próximo passo', texto:'Cada matéria mostra o próximo tópico. Toque em <b>Estudar</b> para abrir.'},
  ]},
  menu:{titulo:'Menu do SIPC', resumo:'Onde fica cada seção e como trocar de trilha.', passos:[
    {abrir:() => { S.aba = 'hoje'; render(true); }, alvo:'.menu-lateral, .menu-inferior', titulo:'Tudo em um lugar', texto:'No computador, o menu fica na lateral. No celular, fica embaixo, e as outras seções estão em <b>Mais</b>.'},
    {alvo:'.troca-trilha', titulo:'Sua trilha', texto:'Toque no nome da prova para trocar de trilha ou criar uma nova.'},
  ]},
  evolucao:{titulo:'Sua evolução na redação', resumo:'Como corrigir, comparar e reabrir as redações.', passos:[
    {abrir:guiaDC('discursiva'), alvo:'#dcBanca', titulo:'Comece pela banca e pelo tema', texto:'Informe a banca e o tema. Na FGV, há temas prontos, com a cola do assunto.'},
    {abrir:guiaDC('discursiva','redacao'), alvo:'#dcTexto', titulo:'Escreva a redação', texto:'Digite aqui, escreva à mão na tela ou mande a foto do papel. Depois toque em <b>Corrigir a redação</b>.'},
    {titulo:'Leia o relatório', texto:'A correção mostra a nota por critério, o que corrigir primeiro e a comparação com a redação anterior. Ela fica guardada na sua conta.'},
    {alvo:'.dc-evol', titulo:'Veja a sua evolução', texto:'Desde a primeira redação, aparecem a nota por critério e o que corrigir. A partir da segunda, também a média e a comparação. Em <b>Correções guardadas</b>, toque em <b>Ver</b> para reabrir um relatório.'},
  ]},
  mao:{titulo:'Escrever à mão na tela', resumo:'Como usar a folha com caneta, dedo ou mouse.', passos:[
    {abrir:guiaDC('discursiva','redacao',false), alvo:'.dc-modo', titulo:'Escolha como enviar', texto:'Toque em <b>Escrever na tela</b> para abrir a folha. Ela também está no Raciocínio lógico.'},
    {abrir:guiaDC('discursiva','redacao',true), alvo:'.folha .rasc-abas', titulo:'Suas ferramentas', texto:'Caneta, borracha, desfazer e limpar. No iPad, a Apple Pencil engrossa o traço com a pressão e a palma apoiada é ignorada.'},
    {alvo:'canvas[data-folha]', titulo:'Escreva aqui', texto:'Para rolar a página, arraste fora da folha. Ao corrigir, a folha vai para a IA junto com o que você digitou. O desenho fica só neste aparelho.'},
    {titulo:'Rascunho nas questões', texto:'Nas questões, abra o <b>Rascunho</b> e toque em <b>Desenhar</b>. Esse rascunho é só seu e não vai para a IA.'},
  ]},
  datas:{titulo:'Cronograma do concurso', resumo:'Como enviar o edital e receber os avisos.', passos:[
    {abrir:() => { S.aba = 'datas'; render(true); }, alvo:'.datas .bloco', titulo:'Suas datas', texto:'Aqui ficam inscrição, prova, resultado e recursos. Confira sempre com o edital: a leitura pode errar.'},
    {alvo:'#dtArq', titulo:'Está vazio ou saiu retificação?', texto:'Envie o edital (ou até 5 arquivos, se o cronograma vem separado) ou cole o cronograma e toque em <b>Atualizar cronograma</b>. O SIPC procura as datas nos arquivos inteiros.'},
    {alvo:'#dtEvento', titulo:'Falta alguma data?', texto:'Adicione as suas. Elas continuam aqui mesmo depois de uma retificação.'},
    {abrir:() => { S.aba = 'painel'; render(true); }, alvo:'.p-datas', titulo:'No Painel', texto:'As próximas datas também aparecem no Painel. Na aba Datas, use <b>Google</b>, <b>Outlook</b> ou o arquivo para qualquer agenda e receba o aviso com o SIPC fechado.'},
  ]},
  logico:{titulo:'Raciocínio lógico', resumo:'Como gerar um exercício e conferir a resolução.', passos:[
    {abrir:guiaDC('logico'), alvo:'#dcTema', titulo:'Escolha o assunto', texto:'Escreva o assunto e toque em <b>Gerar exercício</b>.'},
    {titulo:'Resolva do seu jeito', texto:'Digite, escreva à mão na tela ou mande a foto do papel. A IA mostra se acertou e em qual passo errou.'},
  ]},
};
// O alerta é por versão de funcionalidade (1.8): uma correção (1.8.1) não repete o alerta.
const versaoDoAlerta = () => NOVIDADES[0].versao.split('.').slice(0,2).join('.');
function novidadeNaoVista(){ try{ const v = localStorage.getItem(CHAVE_VISTA); return v !== versaoDoAlerta() && v !== NOVIDADES[0].versao; }catch(e){ return false; } }
function marcarNovidadeVista(){ try{ localStorage.setItem(CHAVE_VISTA, versaoDoAlerta()); }catch(e){} }

function abaNovidades(){
  marcarNovidadeVista();
  return `<div class="ajuda">
    <section class="bloco"><h2 style="font-size:20px;margin-bottom:4px">O que você pode fazer agora</h2>
      <p class="dim" style="font-size:14px;margin:0 0 14px">Novidades da versão ${escHtml(NOVIDADES[0].versao)}.</p>
      <div class="nov-destaques">${DESTAQUES.map(d=>`<article class="nov-destaque">${d.img ? `<img src="${d.img}" alt="${escHtml(d.alt)}" loading="lazy">` : ''}<div><h3>${escHtml(d.titulo)}</h3><p>${escHtml(d.texto)}</p>${d.guia ? `<button class="btn sec" onclick="iniciarGuia('${d.guia}')">Me guiar</button>` : `<button class="btn sec" onclick="abrirAjuda('${escHtml(d.ajuda)}')">Ver na Ajuda</button>`}</div></article>`).join('')}</div>
    </section>
    <section class="bloco"><h2 style="font-size:20px;margin-bottom:12px">Todas as versões</h2>
      ${NOVIDADES.map(n=>`<div class="nov"><div class="nov-cab"><b>Versão ${escHtml(n.versao)}</b><span class="dim">${escHtml(n.data)}</span></div>
        <ul>${n.itens.map(([t,d])=>`<li><b>${escHtml(t)}.</b> ${escHtml(d)}</li>`).join('')}</ul></div>`).join('')}
    </section>
  </div>`;
}
function abaAjuda(){
  return `<div class="ajuda">
    <section class="bloco"><h2 style="font-size:20px;margin-bottom:4px">Guias</h2>
      <p class="dim" style="font-size:14px;margin:0 0 12px">Conheça cada função passo a passo, na própria tela.</p>
      <ul class="ev-lista">${Object.entries(GUIAS).map(([id,g])=>`<li><span><b>${escHtml(g.titulo)}</b><br><span class="dim">${escHtml(g.resumo)}</span></span><button class="btn link" onclick="iniciarGuia('${id}')">Me guiar</button></li>`).join('')}</ul>
    </section>
    <section class="bloco"><h2 style="font-size:20px;margin-bottom:12px">Central de ajuda</h2>
      ${AJUDA.map(([t,passos])=>{ const v = AJUDA_VISUAL[t] || {};
        return `<details class="aj" data-t="${escHtml(t)}" ${S.ajudaAberta===t?'open':''}><summary>${escHtml(t)}</summary><div class="aj-corpo">
          ${v.img ? `<a class="aj-print" href="${v.img}" target="_blank" rel="noopener" aria-label="Ampliar o print: ${escHtml(v.alt)}"><img src="${v.img}" alt="${escHtml(v.alt)}" loading="lazy"></a>` : ''}
          <div><ol>${passos.map(p=>`<li>${escHtml(p)}</li>`).join('')}</ol>${v.guia && GUIAS[v.guia] ? `<button class="btn sec aj-guia" onclick="iniciarGuia('${v.guia}')">Me guiar na tela</button>` : ''}</div></div></details>`; }).join('')}
      <p class="dim" style="font-size:13px;margin:12px 0 0">Os prints usam uma trilha de exemplo, com dados fictícios.</p>
    </section>
  </div>`;
}
// Alerta do sistema: aparece uma vez por versão, sem entrar na lista do plano.
function alertaNovidade(){
  if(!novidadeNaoVista() || S.vista || S.aba === 'novidades' || TOUR || !tourJaVisto()) return '';
  return `<aside class="alerta-nov" role="status" aria-label="Novidades do SIPC"><b>Novidades na versão ${escHtml(NOVIDADES[0].versao)}</b>
    <p>A partir de agora, você pode:</p>
    <ul>${DESTAQUES.map(d=>`<li>${escHtml(d.titulo)}</li>`).join('')}</ul>
    <div><button class="btn" onclick="irAba('novidades')">Ver novidades</button><button class="btn link" onclick="dispensarNovidade()">Agora não</button></div></aside>`;
}
function dispensarNovidade(){ marcarNovidadeVista(); render(true); }
