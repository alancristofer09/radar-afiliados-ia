RADAR AFILIADOS IA — PACOTE ATUALIZADO

O QUE FOI ADICIONADO
- Diretor Criativo: recomenda uma estratégia por produto, explica o motivo e sugere uma segunda abordagem para teste.
- Escolha de estratégia, objetivo, tom, plataforma, intensidade persuasiva e formato visual; roteiro, cenas, gancho, CTA, legenda, hashtags e direção de arte/vídeo.
- Copiar campanha completa, baixar em TXT e salvar no Supabase.
- Biblioteca de campanhas salvas.
- Aprendizado opcional: registro manual de visualizações, cliques e vendas por campanha, histórico e indicadores agregados.
- Proteção RLS para a nova tabela campaign_metrics, vinculada ao usuário autenticado.

IMPORTANTE
- A recomendação de estratégia e a montagem do roteiro usam regras locais nesta etapa; ainda não são uma análise de mercado por IA generativa.
- O Estúdio agora tem geração de imagem via API, ativada depois de configurar OPENAI_API_KEY no Supabase. O app não gera vídeos nesta etapa.
- O Radar ainda NÃO busca produtos automaticamente na Shopee. A busca real depende de fonte/API autorizada.
- Não inventa características do produto; revise os textos e confirme dados antes de publicar.
- Métricas são opcionais e preenchidas manualmente nesta versão. Integrações/importação podem vir depois.
- O app continua PWA instalável, conforme suporte do navegador.

INSTALAÇÃO
1. Substitua os arquivos do repositório pelos arquivos desta pasta, mantendo os caminhos.
2. Publique no GitHub Pages como já fazia.
3. O projeto Supabase já recebeu nesta sessão as atualizações de banco para campanhas, métricas e armazenamento privado. O arquivo de upgrade da nova versão está em supabase/upgrade-diretor-criativo-2026-12-04.sql; não precisa executá-lo novamente no projeto já atualizado.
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

NOVA VERSAO — DIRETOR CRIATIVO E IMAGENS

O Estúdio agora recomenda uma estratégia conforme o produto, explica o motivo e permite escolher outra abordagem. Também há controles para objetivo, tom, plataforma e intensidade persuasiva. A recomendação é heurística nesta etapa; não deve ser confundida com uma análise de mercado ou aprendizado estatístico.

GERAÇÃO DE IMAGENS
As Edge Functions generate-campaign-content e generate-campaign-image foram implantadas no projeto Supabase. A primeira cria estratégia, roteiro e campanha personalizados com GPT-6.2 Sol; a segunda gera a imagem com GPT-Image-2.5 Flare. Para ativar ambas, configure o segredo OPENAI_API_KEY no projeto Supabase:
1. Abra o Supabase Dashboard do projeto radar-afiliados-ia.
2. Entre em Edge Functions / Secrets (ou Project Settings / Edge Function Secrets, conforme a interface).
3. Adicione OPENAI_API_KEY com sua chave da plataforma OpenAI.
4. Salve o segredo. Nunca coloque essa chave em config.js, GitHub ou no navegador.
5. Recarregue o Radar, abra o Estúdio e use “Gerar imagem publicitária”.

A chave da API e o faturamento da plataforma OpenAI são separados da assinatura ChatGPT. Cada campanha criada por IA e cada imagem gerada podem gerar cobrança. A campanha usa GPT-6.2 Sol; a imagem usa GPT-Image-2.5 Flare. Pode ser necessária verificação da organização na plataforma OpenAI.

Para melhor fidelidade, envie uma foto real do produto no campo “Foto real do produto”. Sem uma referência, a imagem será conceitual e poderá não reproduzir exatamente o item vendido. Revise antes de publicar.

A imagem final é guardada no bucket privado campaign-assets, em uma pasta associada ao usuário autenticado. Não torne esse bucket público.

Arquivos novos:
- supabase/functions/generate-campaign-content/index.ts — geração de campanha com IA.
- supabase/functions/generate-campaign-image/index.ts — geração/edição de imagem com IA.
- supabase/upgrade-diretor-criativo-2026-12-04.sql — atualização de colunas e Storage.

As alterações de banco e a Edge Function já foram aplicadas diretamente no Supabase. O segredo OPENAI_API_KEY ainda precisa ser adicionado pelo proprietário do projeto. O pacote de frontend precisa ser enviado ao branch do GitHub Pages para a nova interface aparecer no site.
