RADAR AFILIADOS IA — PACOTE ATUALIZADO

O QUE FOI ADICIONADO
- Estúdio de criação: gera 3 abordagens de conteúdo para vídeos sem rosto (demonstração com mãos, unboxing e comercial premium).
- Roteiro, cenas, gancho, CTA, legenda, hashtags e prompts de imagem/vídeo.
- Copiar campanha completa, baixar em TXT e salvar no Supabase.
- Biblioteca de campanhas salvas.
- Aprendizado opcional: registro manual de visualizações, cliques e vendas por campanha, histórico e indicadores agregados.
- Proteção RLS para a nova tabela campaign_metrics, vinculada ao usuário autenticado.

IMPORTANTE
- O Estúdio usa modelos locais de texto nesta versão. Não é uma chamada a um modelo de IA externo e não gera arquivos de vídeo ou imagens. Os prompts podem ser usados nas ferramentas que você preferir.
- O Radar ainda NÃO busca produtos automaticamente na Shopee. A busca real depende de fonte/API autorizada.
- Não inventa características do produto; revise os textos e confirme dados antes de publicar.
- Métricas são opcionais e preenchidas manualmente nesta versão. Integrações/importação podem vir depois.
- O app continua PWA instalável, conforme suporte do navegador.

INSTALAÇÃO
1. Substitua os arquivos do repositório pelos arquivos desta pasta, mantendo os caminhos.
2. Publique no GitHub Pages como já fazia.
3. O projeto Supabase já recebeu nesta sessão a atualização de banco para os campos adicionais de campaigns e a tabela campaign_metrics. Não rode o SQL novamente se a atualização estiver refletida no painel.
4. Abra o site, atualize sem cache (Ctrl+F5) e entre com sua conta.
5. Abra Estúdio de criação, gere uma campanha e salve. Depois abra Resultados para registrar métricas, se quiser.

SEGURANÇA
- config.js contém somente a URL do projeto e a chave publishable fornecida pelo proprietário. Nunca coloque service_role ou sb_secret no navegador.
- RLS está habilitada nas tabelas e a política de campaign_metrics restringe linhas por auth.uid() = user_id. A relação campanha/métricas também impede associar dados a uma campanha de outra conta.
- O aviso de segurança restante no projeto é a proteção contra senhas vazadas desativada no Supabase Auth; pode ser ativada em Authentication > Settings > Password Security. Não alterei essa configuração.

TESTES REALIZADOS NESTA ENTREGA
- Sintaxe JavaScript validada com node --check.
- Estrutura das tabelas e política RLS conferidas pelo Supabase.
- Não foi possível validar login real e salvar uma campanha como usuário final nesta sessão; faça esse teste no site publicado.
