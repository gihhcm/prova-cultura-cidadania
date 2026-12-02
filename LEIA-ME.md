# Prova de Cultura e Cidadania: como colocar no ar

Você vai fazer duas coisas, uma vez só: criar um projeto gratuito no Firebase (guarda as respostas e mostra quem entrou em tempo real) e publicar estes arquivos no GitHub Pages. Leva uns 20 minutos.

Endereços finais:
- Estudantes: `https://SEU-USUARIO.github.io/prova-cultura-cidadania/`
- Você: `https://SEU-USUARIO.github.io/prova-cultura-cidadania/painel.html`

## Parte 1. Firebase

1. Entre em https://console.firebase.google.com com sua conta Google e clique em **Criar um projeto**. Nome sugerido: `prova-cultura-cidadania`. Pode desligar o Google Analytics.
2. No menu da esquerda, **Criação > Firestore Database > Criar banco de dados**. Local: `southamerica-east1` (São Paulo). Modo: **produção**.
3. Na aba **Regras** do Firestore, apague tudo, cole o conteúdo do arquivo `firestore.rules` e troque `COLOQUE_AQUI_O_SEU_EMAIL` pelo e-mail que você vai usar no painel. Clique em **Publicar**.
4. Em **Criação > Authentication > Começar > Método de login**, ative dois métodos: **Anônimo** e **E-mail/senha**.
5. Em **Authentication > Usuários > Adicionar usuário**, cadastre o mesmo e-mail das regras e uma senha. É com esse login que você entra no painel.
6. Clique na engrenagem (**Configurações do projeto**), role até **Seus aplicativos**, clique no ícone web `</>` e registre o app (sem Hosting). Vai aparecer um bloco `firebaseConfig`. Copie `apiKey`, `authDomain`, `projectId` e `appId` para dentro do arquivo `firebase-config.js`, no lugar dos `COLE_AQUI`.

Esses valores podem ficar visíveis no GitHub. Quem protege os dados são as regras do passo 3: cada estudante só lê e altera o próprio registro, e só você lê todos.

## Parte 2. GitHub Pages

1. Em https://github.com, clique em **New repository**. Nome: `prova-cultura-cidadania`. Deixe **Public** (o Pages gratuito exige repositório público).
2. Clique em **uploading an existing file**, arraste todos os arquivos desta pasta, **incluindo a pasta `vendor`**, e confirme em **Commit changes**. Não precisa subir o `LEIA-ME.md` nem o `firestore.rules`, mas não faz mal.
3. Vá em **Settings > Pages**. Em **Source**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`, e salve. Em 1 a 2 minutos o endereço aparece no topo da página.
4. Se ao abrir a prova o navegador reclamar de domínio não autorizado, volte ao Firebase em **Authentication > Configurações > Domínios autorizados** e adicione `SEU-USUARIO.github.io`.

## Parte 3. Teste antes de aplicar (3 minutos)

0. No painel, clique em **Abrir prova**. Enquanto estiver fechada, ninguém consegue entrar.
1. Abra o link dos estudantes numa **janela anônima**, entre como "Teste Teste", responda duas questões, escreva algo na redação.
2. Abra o painel em **outro navegador** (ou outra janela anônima), entre com seu e-mail e senha. Você deve ver "Teste Teste" como **Na prova**.
3. Tente colar algo na redação e troque de aba. O painel deve mostrar as saídas e as tentativas bloqueadas.
4. Envie a prova, clique em **Baixar Excel** e abra o arquivo.
5. No painel, clique na linha do teste e em **Remover registro**.

## No dia da prova

- Clique em **Abrir prova** no painel só quando for começar. Ao terminar, clique em **Encerrar prova**: ninguém mais entra nem envia, e quem ainda estava escrevendo vê o aviso de prova encerrada. Baixe o Excel depois de encerrar.
- Passe o link dos estudantes só na hora. As questões ficam no código da página, então quem tiver o endereço consegue abrir.
- Peça que usem o mesmo navegador do início ao fim. Se a página recarregar, eles entram de novo e continuam de onde pararam.
- No painel, **Sem sinal** quer dizer que o aparelho não envia nada há mais de 2 minutos e meio (internet caiu, tampa fechada, aba congelada). Não significa que saiu da prova.
- O campo **Gabarito** do painel é opcional. Se você digitar as 12 letras, a lista mostra os acertos de cada estudante e a média da turma, e ao clicar num nome as respostas aparecem em verde (certas) e vermelho (erradas). O Excel traz a mesma correção. O gabarito fica só no seu navegador e não vai para o GitHub. A redação você corrige à parte.

## O que sai no Excel

- **Respostas**: uma linha por estudante, com situação, horários, tempo, saídas da aba, tentativas de copiar/colar, letras das 12 questões e contagem de palavras da redação.
- **Redações**: versão final e rascunho de cada estudante, com quebra de linha.
- **Ocorrências**: cada saída da aba, tentativa de colar e saída de tela cheia, com horário.

## O que a página faz e o que ela não consegue fazer

Bloqueia copiar, recortar, colar, arrastar texto, selecionar o enunciado, menu de clique direito, atalhos de impressão e de ferramentas do navegador, e rejeita textos grandes inseridos de uma vez na redação. Quando a janela perde o foco, a prova fica borrada. Tudo o que for tentado fica registrado.

Nenhuma página web impede foto da tela com outro celular, uma segunda tela ou um segundo aparelho. Por isso o registro de ocorrências importa mais do que o bloqueio: ele mostra quem saiu, por quanto tempo e quantas vezes tentou colar.

## Para mudar a prova

As questões estão em `questoes.js`. Edite o texto direto no GitHub (ícone de lápis) e salve. A alteração aparece em um minuto.
