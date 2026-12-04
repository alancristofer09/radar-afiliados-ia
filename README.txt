RADAR AFILIADOS IA - PACOTE REFEITO

ARQUIVOS
- index.html: estrutura das telas
- styles.css: visual responsivo
- config.js: conexão pública com Supabase (publishable key)
- app.js: login, leitura/gravação de produtos, campanhas e preferências
- sw.js: cache PWA atualizado para v3
- manifest.webmanifest: instalação como aplicativo
- supabase/schema.sql: estrutura e políticas RLS compatíveis com o app
- icons/: ícones do aplicativo

PUBLICAÇÃO
1. Faça backup dos arquivos atuais do repositório.
2. Envie os arquivos deste pacote para a raiz do repositório, mantendo a pasta supabase.
3. No Supabase, confira se Data API está habilitada e se o schema public está exposto.
4. O schema.sql é idempotente para tabelas/colunas listadas, mas revise antes de executar em produção. Ele não apaga linhas existentes; recria apenas as três políticas com esses nomes.
5. Aguarde o GitHub Pages publicar.
6. Abra o site em janela anônima para evitar cache antigo e teste login, cadastro/exclusão e preferências.

IMPORTANTE
- O código usa somente a chave publishable fornecida; nunca coloque service_role no navegador.
- ALLOW_SIGNUP está false: o botão de criar conta fica oculto. Crie/gerencie o usuário pelo Supabase Auth.
- Esta versão não pesquisa a Shopee automaticamente. Produtos são cadastrados manualmente; o Radar automático exige integração autorizada futura.
- O SQL não habilita sozinho a Data API nem expõe o schema no painel. Isso é configuração do projeto Supabase.
