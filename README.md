# Radar Afiliados IA — primeira base funcional

Projeto pessoal em HTML, CSS e JavaScript, preparado como PWA e conectado ao Supabase.

## O que esta versão já faz
- Tela de login e criação de conta via Supabase Auth.
- Catálogo pessoal de produtos com links, preço, comissão e observações.
- Cadastro de campanhas com gancho, estilo de vídeo e legenda.
- Preferências do Radar salvas no Supabase.
- Regras de segurança RLS para cada usuário acessar apenas seus próprios dados.
- Interface responsiva e estrutura PWA para instalação.

## O que ainda NÃO faz
- Não realiza buscas automáticas na Shopee ou em outros sites.
- Não prevê vendas nem confirma comissão real.
- Não gera imagens ou vídeos por IA ainda.
- Não publica conteúdo automaticamente em redes sociais.
Essas funções serão adicionadas depois, usando fontes e APIs permitidas e sem expor senhas ou chaves secretas.

## 1. Preparar o Supabase
1. Abra seu projeto Supabase.
2. Entre em **SQL Editor**.
3. Abra `supabase/schema.sql`, copie todo o conteúdo e execute.
4. Em **Project Settings > API** (ou API Keys), copie a Project URL e a chave pública `anon`/`publishable`.
5. Abra `config.js` e preencha `SUPABASE_URL` e `SUPABASE_ANON_KEY`.
   - A chave publicável/anon pode ficar no frontend quando RLS está corretamente configurado.
   - NUNCA coloque `service_role`, secret key, senha do banco ou token privado nesse arquivo.

## 2. Criar sua conta
1. Publique/abra o app em uma origem HTTPS.
2. Use **Criar minha conta** com seu e-mail e senha.
3. Confirme o e-mail, se o Supabase solicitar.
4. Entre no painel.
5. Para manter o uso pessoal, depois de criar sua conta desative novos cadastros em **Authentication > Settings > Allow new users to sign up** (o nome pode variar).

## 3. Publicar com GitHub
O GitHub guarda o código e o histórico. Ele não hospeda automaticamente um site privado em todos os planos.
- Crie um repositório `radar-afiliados-ia`.
- Envie os arquivos desta pasta.
- Para publicar usando GitHub Pages, confirme as condições de privacidade do seu plano: em contas gratuitas, Pages normalmente exige repositório público. Isso torna o CÓDIGO público, não os dados do Supabase; os dados continuam protegidos por Auth + RLS.
- Se não quiser código público, será necessário um serviço de hospedagem compatível ou um plano que permita Pages privado.

## 4. Instalação
Depois de publicado em HTTPS:
- Android/Chrome: menu do navegador > Instalar aplicativo / Adicionar à tela inicial.
- Windows/Chrome ou Edge: ícone de instalação na barra de endereço ou menu > Instalar.
- iPhone/iPad: Safari > Compartilhar > Adicionar à Tela de Início.
A instalação e o modo offline básico dependem do navegador.

## Segurança
- Nunca compartilhe sua senha do Supabase.
- Nunca envie a chave `service_role` ou secret key.
- Mantenha RLS habilitado.
- O projeto foi desenhado para acesso autenticado e dados separados por usuário.

## Próxima etapa planejada
Implementar o motor do Radar: coleta de fontes permitidas, execução agendada no servidor, histórico de achados, pontuação explicável e alertas. Não faremos scraping de páginas da Shopee nem automação de login.
