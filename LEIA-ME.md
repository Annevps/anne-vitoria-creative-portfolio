# Portfólio Anne Vitória — códigos atualizados

## Publicar no GitHub Pages
1. Extraia o ZIP.
2. Envie `index.html`, `app.js`, `styles.css`, `config.js`, `favicon.ico` e a pasta `assets` para o seu repositório.
3. No GitHub, abra Settings → Pages e selecione a branch e a pasta em que colocou os arquivos.
4. Abra o endereço fornecido pelo GitHub. O cadeado leva ao acesso administrativo.

O pacote está pronto para hospedagem estática, sem precisar executar uma compilação. Para testar no computador, use um servidor local (por exemplo, Live Server no VS Code); não abra o HTML por duplo clique.

## Configuração do banco
Edite somente os valores em `config.js`: `databaseUrl`, `publicKey` e `imageBucket`. Sua configuração pública atual já está preenchida. Nunca use chave secreta, service_role ou senha neste arquivo.

O login usa a conta cadastrada no banco e consulta a tabela `admins`. Projetos, imagens e mensagens continuam usando `projetos`, `projetos-imagens` e `formleads`, respeitando as permissões existentes. Nenhuma tabela nem senha foi exportada. As tarefas pessoais continuam salvas neste navegador; não são sincronizadas entre dispositivos.

## Editar o código
A pasta `codigo-editavel` contém os arquivos em JavaScript, HTML e CSS organizados por página e função. O site preserva React, TanStack Router e as bibliotecas de animação da versão aprovada; não é uma reescrita em JavaScript puro sem bibliotecas. `app.js` contém o JavaScript já preparado para o navegador, sem minificação.

Para reconstruir após editar os arquivos dessa pasta:
- Instale Node.js 22+ e npm.
- Abra o terminal dentro de `codigo-editavel`.
- Execute `npm install` e `npm run build`.
- Os novos arquivos de publicação serão gerados na pasta `site-gerado`, ao lado de `codigo-editavel`.

As páginas usam endereços como `index.html#/projetos` para funcionar no GitHub Pages sem regras de redirecionamento. Os títulos e descrições mudam por página após o carregamento. Imagens dos artigos, fotos de referências e fontes externas precisam de internet; imagens dos projetos são lidas do seu banco.

## Verificação desta entrega
Verificadas as seis páginas públicas/de acesso, o redirecionamento do painel sem sessão, o menu no celular, a abertura de artigos, a aba Excel e a validação dos campos de login. O painel autenticado e as alterações reais no banco não foram testados nesta entrega, pois não há sessão administrativa disponível. A imagem externa do artigo sobre lixo eletrônico já estava indisponível no site e pode precisar ser substituída por você.
