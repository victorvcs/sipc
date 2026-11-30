# Site (páginas de venda)

- `index.html`: página única. Primeiro a parte para alunos; depois a parte para criadores de conteúdo (`#criadores`), com o formulário de contato. O menu "Para criadores de conteúdo" e o botão "Criadores" no celular levam até ela.
- `creators.html`: só um atalho para `./#criadores`, para os links antigos continuarem valendo.
- `site.css`: estilos das duas páginas (mesmos tokens do `css/app.css`).
- `telas/`: prints do app (concurso fictício, de 01/11/2026). Refazer com `?demo=panorama` para mostrar panorama e Ouvir.

Entrar e Começar levam ao login do próprio app (`../`). O site não tem login próprio.

## Antes de publicar o formulário de creators

O formulário grava em `contatosCreators` no Firestore, **sem login**. Sem a regra abaixo publicada, o envio dá erro e a página mostra "Não conseguimos enviar agora".

### 1. Regra do Firestore (colar dentro de `match /databases/{database}/documents`)

```
    // Contato de creators (site/creators.html): qualquer pessoa só CRIA; ler,
    // mudar e apagar só o admin. Campos e tamanhos fechados contra lixo.
    match /contatosCreators/{id} {
      allow create: if request.resource.data.keys().hasOnly(['nome', 'email', 'whatsapp', 'perfil', 'area', 'audiencia',
                                                             'link', 'mensagem', 'aceite', 'origem', 'status', 'criadoEm'])
        && texto(request.resource.data.nome, 120) && request.resource.data.nome.size() >= 2
        && texto(request.resource.data.email, 160) && request.resource.data.email.matches('^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$')
        && texto(request.resource.data.whatsapp, 30)
        && request.resource.data.perfil in ['professor', 'aprovado', 'creator', 'cursinho', 'outro']
        && texto(request.resource.data.area, 160) && request.resource.data.area.size() >= 2
        && request.resource.data.audiencia in ['', 'ate-500', '500-5mil', '5mil-50mil', 'mais-50mil']
        && texto(request.resource.data.link, 300)
        && texto(request.resource.data.mensagem, 2000)
        && request.resource.data.aceite == true
        && request.resource.data.origem == 'site-creators'
        && request.resource.data.status == 'novo'
        && request.resource.data.criadoEm == request.time;
      allow read, update, delete: if admin();
    }
```

Usa as funções `texto()` e `admin()` que já existem no `firestore.rules`. Depois de publicar, teste de ataque: ler `contatosCreators` sem login (deve dar 403), criar com campo a mais (403), criar com `aceite: false` (403), criar certo (200).

**Risco conhecido:** criar sem login abre espaço para spam. Proteções: isca para robôs no formulário, campos e tamanhos fechados, App Check (se a imposição no Firestore estiver ligada no Console). Se aparecer lixo, o próximo passo é um limite por IP no intermediário da Cloudflare (`worker/`).

**Onde ver os contatos:** por enquanto no Console do Firebase (Firestore › `contatosCreators`). Uma aba "Creators" no Admin pode vir depois.

### 2. Aviso de privacidade (`privacidade.html`): seção nova com `id="creators"`

> **Contato de professores e creators.** Se você preencher o formulário da página para creators, guardamos nome, e-mail, WhatsApp (se informado), seu perfil, o que você ensina, o tamanho aproximado da sua audiência, o link que você indicar e a sua mensagem. Usamos esses dados só para responder ao contato e conversar sobre o módulo para creators; não enviamos propaganda nem passamos a terceiros. Os dados ficam no Firebase (Google), o mesmo serviço onde ficam os dados do app. Guardamos por até 12 meses depois do último contato, ou até você pedir para apagar, pelo mesmo canal de exclusão descrito neste aviso.

Conferir o prazo de 12 meses com o Victor antes de publicar.
