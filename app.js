
(() => {
  'use strict';

  const cfg = window.RADAR_CONFIG || window.APP_CONFIG || {};
  const supabaseLib = window.supabase;
  const configured = Boolean(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && supabaseLib?.createClient);
  const client = configured ? supabaseLib.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

  let currentUser = null, products = [], campaigns = [], metrics = [], deferredInstall = null, activeCampaign = null, studioVariation = 0, radarRecommendations = [], radarSearchLinks = [], radarSourceCounts = {}, studioPhotoPreviewUrl = null;

  const $ = (s) => document.querySelector(s);
  const money = (v) => v == null || v === '' ? 'Preço não informado' : Number(v).toLocaleString('pt-BR', {style:'currency',currency:'BRL'});
  const safe = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const toast = (msg) => { const el=$('#toast'); el.textContent=msg; el.classList.add('show'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),4000); };
  const setConnection = (s, off=false) => { $('#connectionText').textContent=s; $('.connection-dot')?.classList.toggle('offline',off); };
  const showAuth = () => { $('#authView').classList.remove('hidden'); $('#appView').classList.add('hidden'); };
  const showApp = () => { $('#authView').classList.add('hidden'); $('#appView').classList.remove('hidden'); $('#userEmail').textContent=currentUser?.email||''; };

  function go(page) {
    document.querySelectorAll('.page').forEach(e=>e.classList.add('hidden'));
    $(`#page-${page}`)?.classList.remove('hidden');
    document.querySelectorAll('.nav-item').forEach(e=>e.classList.toggle('active',e.dataset.page===page));
    $('#pageTitle').textContent=({overview:'Visão geral',products:'Produtos',campaigns:'Estúdio de criação',radar:'Radar',results:'Aprendizado e resultados'})[page]||'Radar';
    if(page==='products') renderProducts();
    if(page==='campaigns') renderCampaigns();
    if(page==='results') renderResults();
  }

  document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.page)));
  document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=> $(`#${b.dataset.close}`).close()));

  function productCard(p) {
    return `<article class="product-card"><div class="product-top"><span class="tag">${safe(p.category||'Sem categoria')}</span><span class="score">${safe(p.status||'observando')}</span></div><h4>${safe(p.name)}</h4><p class="muted">${money(p.price)}</p><div class="card-foot">${p.affiliate_url?`<a href="${safe(p.affiliate_url)}" target="_blank" rel="noopener">Abrir link ↗</a>`:'<span>Sem link afiliado</span>'}<button data-make-campaign="${safe(p.id)}" class="text-button">Criar conteúdo</button><button data-delete-product="${safe(p.id)}" class="delete">Excluir</button></div></article>`;
  }

  function bindProductButtons(root) {
    root.querySelectorAll('[data-delete-product]').forEach(b=>b.addEventListener('click',()=>deleteProduct(b.dataset.deleteProduct)));
    root.querySelectorAll('[data-make-campaign]').forEach(b=>b.addEventListener('click',()=>openStudio(b.dataset.makeCampaign)));
  }

  function renderProducts() {
    const el=$('#productsList');
    el.classList.toggle('empty-state',!products.length);
    el.innerHTML=products.length?products.map(productCard).join(''):'Ainda não há produtos cadastrados. Você pode criar uma campanha sem produto vinculado.';
    bindProductButtons(el);
  }

  function renderCampaigns() {
    const el=$('#campaignsList');
    el.classList.toggle('empty-state',!campaigns.length);
    el.innerHTML=campaigns.length?campaigns.map(c=>`<article class="campaign-card"><div class="campaign-main"><span class="tag">${safe(c.strategy||c.style||'Vídeo curto')}</span><h4>${safe(c.title)}</h4><p>${safe(c.hook||'Sem gancho')}</p><p class="muted">${safe(c.platform||'TikTok / Reels / Shorts')} · ${new Date(c.created_at).toLocaleDateString('pt-BR')}</p></div><div class="campaign-actions"><button class="secondary small-btn" data-view-campaign="${safe(c.id)}">Abrir material</button><button class="delete" data-delete-campaign="${safe(c.id)}">Excluir</button></div></article>`).join(''):'Nenhuma campanha salva ainda. Escolha um produto e clique em Criar conteúdo.';
    el.querySelectorAll('[data-delete-campaign]').forEach(b=>b.addEventListener('click',()=>deleteCampaign(b.dataset.deleteCampaign)));
    el.querySelectorAll('[data-view-campaign]').forEach(b=>b.addEventListener('click',()=>viewCampaign(b.dataset.viewCampaign)));
  }

  function fillProducts() {
    const opts='<option value="">Sem produto vinculado</option>'+products.map(p=>`<option value="${safe(p.id)}">${safe(p.name)}</option>`).join('');
    $('#studioProduct').innerHTML=opts;
    $('#metricCampaign').innerHTML='<option value="">Selecione uma campanha</option>'+campaigns.map(c=>`<option value="${safe(c.id)}">${safe(c.title)}</option>`).join('');
  }

  function renderAll() {
    $('#statProducts').textContent=products.length;
    $('#statCampaigns').textContent=campaigns.length;
    $('#statWatch').textContent=products.filter(p=>p.status==='observando').length;
    const recent=$('#recentProducts');
    recent.classList.toggle('empty-state',!products.length);
    recent.innerHTML=products.length?products.slice(0,3).map(productCard).join(''):'Seus produtos salvos aparecerão aqui.';
    bindProductButtons(recent);
    renderProducts();
    renderCampaigns();
    fillProducts();
    renderResults();
  }

  async function loadData() {
    if(!client||!currentUser)return false;
    setConnection('Carregando…');
    const [pr,cr,mr]=await Promise.all([
      client.from('products').select('*').order('created_at',{ascending:false}),
      client.from('campaigns').select('*').order('created_at',{ascending:false}),
      client.from('campaign_metrics').select('*').order('recorded_at',{ascending:false})
    ]);
    const err=pr.error||cr.error||mr.error;
    if(err){setConnection('Erro ao carregar dados',true);toast(`Falha ao carregar: ${err.message}`);return false;}
    products=pr.data||[];
    campaigns=cr.data||[];
    metrics=mr.data||[];
    renderAll();
    setConnection('Conectado');
    return true;
  }

  async function addProduct(data) {
    const {error}=await client.from('products').insert({...data,user_id:currentUser.id});
    if(error){toast(`Erro ao salvar: ${error.message}`);return false;}
    await loadData();
    toast('Produto salvo!');
    return true;
  }

  async function deleteProduct(id) {
    if(!confirm('Excluir este produto?'))return;
    const {error}=await client.from('products').delete().eq('id',id).eq('user_id',currentUser.id);
    if(error)return toast(error.message);
    await loadData();
    toast('Produto excluído.');
  }

  async function saveCampaign(data) {
    let result;
    if(data.id){
      const {error}=await client.from('campaigns').update({...data,updated_at:new Date().toISOString()}).eq('id',data.id).eq('user_id',currentUser.id);
      result={error};
    }else{
      const {data:created,error}=await client.from('campaigns').insert({...data,user_id:currentUser.id,status:'rascunho'}).select('id').single();
      result={data:created,error};
      if(created?.id)activeCampaign.id=created.id;
    }
    if(result.error){toast(`Erro ao salvar campanha: ${result.error.message}`);return false;}
    await loadData();
    toast('Campanha salva na sua biblioteca!');
    return true;
  }

  async function deleteCampaign(id) {
    if(!confirm('Excluir esta campanha e seus resultados?'))return;
    const item=campaigns.find(c=>c.id===id);
    const {error}=await client.from('campaigns').delete().eq('id',id).eq('user_id',currentUser.id);
    if(error)return toast(error.message);
    if(item?.image_path)await client.storage.from('campaign-assets').remove([item.image_path]);
    await loadData();
    toast('Campanha excluída.');
  }

  const selectedProduct=()=>products.find(p=>p.id===$('#studioProduct').value)||null;

  function recommendStrategy(p,name) {
    const text=`${name} ${p?.category||''} ${p?.notes||''}`.toLowerCase();
    const price=Number(p?.price||0);
    const beauty=/beleza|perfume|cosm[eé]tic|skincare|maqui|cabelo|moda|roupa|bolsa|joia|acess[oó]rio/.test(text);
    const utility=/cozinha|organiza|limpeza|casa|ferramenta|utilidade|pet|cozinha|lumin[aá]ria|suporte|carregador|fone|eletr[oô]nic|gadget|seladora|triturador/.test(text);
    const visual=/decor|lumin[aá]ria|luz|rel[oó]gio|garrafa|cop|tapete|móvel|móveis/.test(text);

    if(price>180)return {key:'persuasive',label:'Persuasivo + prova de valor',reason:'Como o investimento é maior, a campanha deve reduzir dúvidas: mostrar detalhes reais, explicar o valor percebido e construir confiança antes de convidar para comprar.',alternative:'Demonstração com comparação visual'};
    if(beauty)return {key:'desire',label:'Desejo + demonstração sensorial',reason:'Esse tipo de produto costuma ganhar força quando a apresentação desperta identificação e desejo. O visual deve ser elegante, com detalhes e uso real, sem prometer resultados não comprovados.',alternative:'Criativo + curiosidade'};
    if(utility)return {key:'demo',label:'Curiosidade + demonstração',reason:'O valor fica mais claro quando a pessoa vê o produto em ação. Abrir com uma situação reconhecível e revelar a solução tende a criar um motivo concreto para continuar assistindo.',alternative:'Persuasivo + benefício prático'};
    if(visual)return {key:'creative',label:'Criativo + desejo visual',reason:'O apelo visual é um dos principais argumentos. Uma cena diferente e uma composição marcante podem interromper a rolagem antes de apresentar o produto.',alternative:'Premium + detalhes em close'};
    if(price>0&&price<=60)return {key:'offer',label:'Oferta + curiosidade',reason:'Um produto de menor preço pode se beneficiar de uma mensagem simples e rápida, desde que preço e disponibilidade estejam confirmados no anúncio.',alternative:'Demonstração + benefício'};
    return {key:'curiosity',label:'Curiosidade + prova',reason:'Ainda há poucos sinais específicos sobre o produto. Uma abertura intrigante seguida de detalhes verificáveis é uma forma segura de testar interesse sem inventar benefícios.',alternative:'Demonstração objetiva'};
  }

  function makeContent(p,variation=0) {
    const name=p?.name||$('#freeProductName').value.trim()||'este produto';
    const facts=$('#studioDetail').value.trim()||p?.notes||'';
    const price=p?.price?money(p.price):'';
    const recommendation=recommendStrategy(p,name);
    const requested=$('#studioStrategy').value;
    const key=requested==='auto'?recommendation.key:requested;

    const strategyLabels={persuasive:'Persuasivo',curiosity:'Curiosidade',demo:'Demonstração',desire:'Desejo / aspiracional',offer:'Oferta / oportunidade',creative:'Criativo / inesperado',premium:'Premium / sofisticado'};
    const strategyReasons={
      persuasive:'A narrativa conduz do problema ao valor percebido, responde uma dúvida e termina com um convite claro.',
      curiosity:'A abertura cria uma lacuna de informação e entrega a resposta visualmente, sem enrolação.',
      demo:'O produto é o protagonista: a câmera mostra o que ele realmente faz e por que isso importa.',
      desire:'A direção de arte vende contexto, sensação e identificação, sem prometer resultados pessoais.',
      offer:'A comunicação destaca a oportunidade e reduz atrito. Preço, desconto e estoque só entram se estiverem confirmados.',
      creative:'A campanha usa um enquadramento ou situação inesperada para interromper a rolagem e apresentar o produto.',
      premium:'Ritmo, luz, composição e detalhes elevam a percepção visual sem exagerar atributos.'
    };

    const intensity=Number($('#studioIntensity').value||3);
    const tone=$('#studioTone').value;
    const goal=$('#studioGoal').value;
    const platform=$('#studioPlatform').value;
    const angle=$('#studioAngle').value;

    const opening={
      persuasive:`O detalhe de ${name} que pode fazer diferença na sua rotina.`,
      curiosity:`Por que tanta gente procura algo como ${name}?`,
      demo:`Olha como ${name} funciona na prática.`,
      desire:`Um detalhe que muda o jeito de aproveitar ${name}.`,
      offer:`Se ${name} está na sua lista, vale olhar estes detalhes.`,
      creative:`A gente olha duas vezes quando vê ${name} desse jeito.`,
      premium:`Um olhar mais atento para ${name}.`
    };

    const hookVariants={
      persuasive:[`Antes de escolher ${name}, veja o detalhe que merece atenção.`,`Se você procura algo como ${name}, observe isto.`,`Vale olhar ${name} por outro ângulo.`],
      curiosity:[`O que chama atenção em ${name}?`,`Tem um detalhe em ${name} que vale observar.`,`Olha só o que aparece quando a gente aproxima a câmera.`],
      demo:[`Olha ${name} em ação.`,`É assim que ${name} se apresenta na prática.`,`Vamos ver ${name} de perto, sem enrolação.`],
      desire:[`Um detalhe que faz ${name} se destacar visualmente.`,`Uma forma diferente de apresentar ${name}.`,`Repare na presença e nos detalhes de ${name}.`],
      offer:[`Antes de comprar ${name}, confira estes detalhes.`,`Se ${name} entrou na sua lista, veja isto primeiro.`,`Uma oportunidade para conhecer melhor ${name}.`],
      creative:[`E se a gente olhasse ${name} por este ângulo?`,`O jeito menos óbvio de mostrar ${name}.`,`Um close, uma surpresa visual e ${name} em destaque.`],
      premium:[`${name}: forma, detalhe e presença.`,`Um olhar editorial para ${name}.`,`Design e detalhes em primeiro plano: ${name}.`]
    };

    let hook=(hookVariants[key]||[opening[key]])[variation%(hookVariants[key]||[opening[key]]).length];
    if(tone==='direct')hook=key==='curiosity'?`Antes de escolher ${name}, veja isto.`:hook;
    if(tone==='playful')hook=key==='demo'?`Teste de curiosidade: olha isso em ação!`:`Você também repararia em ${name} assim?`;
    if(tone==='emotional'&&key==='desire')hook=`Pequenos detalhes que deixam a rotina com mais personalidade.`;
    if(tone==='premium')hook=`${name}: forma, detalhe e presença.`;

    const intensityLine=intensity>=4?'Use frases mais incisivas, mas sem pressão artificial, falsas urgências ou promessas.':intensity<=2?'Mantenha a persuasão sutil, com foco em informação e descoberta.':'Equilibre desejo, demonstração e informação confiável.';
    const factLine=facts?`Diferencial informado: ${facts}. Use esse ponto apenas como foi descrito.`:'Não foram informados diferenciais técnicos. Mostre aparência, acabamento e manuseio; não invente funções, materiais, resultados, avaliações ou acessórios.';
    const objectiveLine={clicks:'Despertar interesse suficiente para a pessoa abrir o link e conferir os detalhes.',sales:'Ajudar a pessoa a entender o valor do produto e tomar uma decisão informada.',retention:'Criar uma sequência visual com revelação progressiva para manter a atenção.',trust:'Mostrar detalhes verificáveis, transparência e uso real para reduzir dúvidas.'}[goal];

    const formats={
      hands:[['0–2s','Plano muito próximo do produto; movimento de entrada rápido e gancho curto na tela.'],['2–5s','Mãos apresentam o item e mostram seu formato sem esconder detalhes.'],['5–9s','Demonstre somente a função ou característica confirmada; use um close limpo.'],['9–13s','Plano final estável, produto inteiro visível e CTA discreto.']],
      unboxing:[['0–2s','Embalagem e produto parcialmente revelado; gancho de curiosidade.'],['2–5s','Mãos abrem a embalagem em um único movimento contínuo.'],['5–9s','Mostre apenas os itens realmente presentes e os acabamentos.'],['9–13s','Produto organizado em composição final e convite para ver detalhes.']],
      premium:[['0–3s','Plano hero com luz lateral e fundo minimalista.'],['3–6s','Macro de textura, acabamento e formas reais.'],['6–10s','Movimento lento de câmera para revelar o produto por outro ângulo.'],['10–14s','Composição final elegante com CTA curto.']],
      macro:[['0–2s','Comece com um detalhe visual intrigante.'],['2–6s','Faça transições entre dois ou três detalhes reais.'],['6–10s','Revele o produto completo e contextualize o detalhe.'],['10–13s','Feche com plano limpo e CTA.']],
      before:[['0–3s','Mostre a situação inicial real, sem encenar um problema falso.'],['3–7s','Apresente o produto e o uso correto.'],['7–11s','Mostre o resultado que pode ser comprovado na gravação.'],['11–14s','Finalize com o produto e CTA.']]
    };

    const scripts={
      persuasive:`Abra com o gancho. Em seguida, apresente ${name} em um cenário de uso plausível. Mostre um detalhe que ajude a pessoa a avaliar o produto, explique o diferencial confirmado e encerre convidando a conferir preço, avaliações e condições no link.`,
      curiosity:`Comece com um close ou uma situação que gere pergunta. Segure a revelação por poucos segundos, mostre ${name} por inteiro e responda visualmente à curiosidade. Termine com um convite para descobrir mais.`,
      demo:`Apresente ${name} sem introdução longa. Mostre o manuseio e a função confirmada em uma sequência contínua, com planos próximos e resultado real. Evite efeitos que alterem o que o produto faz.`,
      desire:`Crie uma cena de uso aspiracional, mas plausível. Trabalhe luz, textura, composição e ritmo para tornar ${name} visualmente desejável. Mostre o item de forma honesta e finalize com um convite leve.`,
      offer:`Apresente ${name} e o motivo para conferir a oferta. Se houver preço ou desconto confirmado, mostre-o claramente; caso contrário, direcione para verificar o valor atualizado no link. Não use escassez inventada.`,
      creative:`Escolha um enquadramento inesperado: macro extremo, revelação por movimento ou composição fora do padrão. Use o gancho para interromper a rolagem e revele ${name} com clareza. O conceito deve destacar o produto, não confundir o público.`,
      premium:`Construa um filme curto de produto: plano hero, detalhes de acabamento, movimento de câmera suave e composição final. Use poucos elementos, luz controlada e tipografia discreta na edição, mantendo o produto como protagonista.`
    };

    const cta=goal==='trust'?'Confira as características, fotos e avaliações antes de decidir.':goal==='retention'?'Salve para rever e confira os detalhes do produto no link.':goal==='sales'?'Veja o preço atualizado, as avaliações e as condições no link.':'Quer ver os detalhes e o preço atualizado? Acesse o link.';
    const toneNotes={balanced:'Natural, claro e confiante.',direct:'Frases curtas, verbos ativos e benefício evidente.',emotional:'Linguagem sensorial e identificação, sem prometer transformação.',playful:'Leve, espontâneo e visualmente dinâmico.',premium:'Vocabulário enxuto, elegante e sem exageros.'};

    const script=`${scripts[key]}\n\nDireção de comunicação: ${toneNotes[tone]} ${intensityLine}\nObjetivo: ${objectiveLine}\n${factLine}`;
    const scenes=formats[angle]||formats.hands;

    const captionBase=key==='offer'?`Vale conferir ${name}. Veja o preço e as condições atualizadas antes de comprar.`:key==='desire'?`Um olhar especial para ${name}. Repare nos detalhes e veja se combina com o que você procura.`:key==='curiosity'?`O que chama atenção em ${name}? Veja os detalhes e tire suas próprias conclusões.`:`Conheça ${name} de perto. Mostramos os detalhes para você avaliar com calma.`;

    const caption=`${captionBase}${price?` Preço informado: ${price}.`:''} ${facts?`Destaque: ${facts}.`:''} ${cta}`;
    const hashtags='#achadinhos #achados #reviewdeproduto #comprasonline #dicas';

    const imagePrompt=`Crie uma fotografia publicitária vertical 9:16 para uma campanha de e-commerce de ${name}. Direção criativa: ${strategyLabels[key]}; ${angle==='premium'?'estética premium, iluminação de estúdio e composição editorial':angle==='macro'?'macro fotografia com textura e detalhes nítidos':'composição de produto clean, iluminação profissional e foco visual forte'}. Contexto confirmado: ${facts||'nenhum diferencial técnico foi fornecido; não inventar especificações'}. ${p?.price?`Preço de referência informado: ${price}, mas não inserir texto ou preço na imagem.`:''} Se houver foto de referência enviada, preservar rigorosamente formato, cores, proporções, peças, logotipo e detalhes do produto. Não inventar botões, acessórios, embalagem, marca ou funcionalidades. Sem rosto, sem texto, sem marca d’água; mãos somente se forem necessárias para demonstrar escala ou uso.`;

    const videoPrompt=`Vídeo vertical 9:16 para ${platform}, estilo ${strategyLabels[key]}, formato ${$('#studioAngle').selectedOptions[0].textContent}. Produto: ${name}. Gancho: ${hook} ${script} Mostrar apenas mãos e produto, sem rostos. ${factLine} Não inventar especificações, resultados, avaliações, acessórios ou descontos. Ritmo com cortes intencionais, close-ups nítidos e CTA final.`;

    return {style:$('#studioAngle').selectedOptions[0].textContent,hook,script,scenes,cta,caption,hashtags,image_prompt:imagePrompt,video_prompt:videoPrompt,strategy:strategyLabels[key],strategy_key:key,strategy_reason:requested==='auto'?recommendation.reason:strategyReasons[key],recommended_strategy:recommendation.label,alternative_strategy:recommendation.alternative,goal,tone,intensity,platform};
  }

  function openStudio(productId='') {
    fillProducts();
    $('#studioProduct').value=productId;
    $('#freeProductName').value='';
    $('#studioDetail').value='';
    $('#studioStrategy').value='auto';
    $('#studioGoal').value='clicks';
    $('#studioTone').value='balanced';
    $('#studioPlatform').value='TikTok';
    $('#studioAngle').value='hands';
    $('#studioIntensity').value='3';
    $('#persuasionValue').textContent='3/5';
    $('#studioReferenceImage').value='';
    $('#chatgptHandoff')?.classList.add('hidden');
    if($('#chatgptResponse'))$('#chatgptResponse').value='';
    studioVariation=0;
    $('#imageResult').classList.add('hidden');
    $('#generatedCampaignImage').removeAttribute('src');
    $('#studioPreview').innerHTML='<div class="empty-state">Envie a foto do produto e clique em Criar pacote Shopee Video. A IA vai escolher a estratégia e montar tudo.</div>';
    ['copyStudio','downloadStudio','saveStudio'].forEach(id=>$('#'+id).disabled=true);
    $('#studioDialog').showModal();
  }

  function generateStudio() {
    const p=selectedProduct();
    const d=makeContent(p,studioVariation);
    const name=p?.name||$('#freeProductName').value.trim()||'Produto';
    activeCampaign={...d,title:`${name} — ${d.strategy} · ${d.style}`,product_id:p?.id||null};
    renderStudioPreview(d);
  }

  function renderStudioPreview(d) {
    const scenes=items=>Array.isArray(items)?items.map(s=>`<li><b>${safe(s.time||'')}</b> — ${safe(s.visual||'')}<br><span class="muted">${safe(s.on_screen_text||'')}</span></li>`).join(''):'';
    const videoCard=(n,opening,hook,script,items,cta,prompt)=>`<section class="video-package"><h4>VÍDEO ${n} · Shopee Video</h4><p><b>FRASE DE ABERTURA NA TELA</b><br>${safe(opening||'')}</p><p class="video-hook"><b>GANCHO FALADO</b><br>${safe(hook||'')}</p><p><b>NARRAÇÃO</b><br>${safe(script||'')}</p><ol>${scenes(items)}</ol><p><b>CTA:</b> ${safe(cta||'')}</p><div class="shopee-output"><h4>PROMPT PARA CREATE YOUTUBE</h4><p>${safe(prompt||'')}</p><button class="secondary small-btn" type="button" data-copy-content="${n===1?'prompt1':'prompt2'}">Copiar prompt ${n}</button></div><button class="secondary small-btn copy-inline" type="button" data-copy-content="${n===1?'video1':'video2'}">Copiar roteiro ${n}</button></section>`;
    $('#studioPreview').innerHTML=`<div class="director-card"><div class="director-top"><span class="tag">ESTRATÉGIA RECOMENDADA</span><span class="muted">Análise do produto</span></div><h3>${safe(d.recommended_strategy||d.strategy||'Estratégia personalizada')}</h3><p>${safe(d.strategy_reason||'Estratégia escolhida a partir do produto enviado.')}</p><div class="director-alternative"><b>Outra abordagem para testar:</b> ${safe(d.alternative_strategy||'Teste outro gancho mantendo a demonstração real.')}</div></div>${videoCard(1,d.opening_text,d.hook,d.script,d.scenes,d.cta,d.video_prompt)}${videoCard(2,d.opening_text_2,d.hook_2,d.script_2,d.scenes_2,d.cta_2,d.video_prompt_2)}<div class="shopee-output"><h4>Legenda para publicar</h4><p>${safe(d.caption||'')}</p><button class="secondary small-btn" type="button" data-copy-content="caption">Copiar legenda</button></div><div class="shopee-output"><h4>Hashtags</h4><p>${safe(d.hashtags||'')}</p><button class="secondary small-btn" type="button" data-copy-content="hashtags">Copiar hashtags</button></div><div class="studio-actions"><button class="primary" type="button" id="copyAllShopee">Copiar pacote completo</button></div>`;
    const videoText=n=>{const second=n===2,sd=second?d.scenes_2:d.scenes;return [second?d.opening_text_2:d.opening_text,second?d.hook_2:d.hook,second?d.script_2:d.script,(sd||[]).map(s=>`${s.time||''} — ${s.visual||''} ${s.on_screen_text||''}`).join('\n'),second?d.cta_2:d.cta].filter(Boolean).join('\n\n');};
    $('#studioPreview').querySelectorAll('[data-copy-content]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.copyContent;copyText(k==='video1'?videoText(1):k==='video2'?videoText(2):k==='prompt1'?d.video_prompt:k==='prompt2'?d.video_prompt_2:k==='caption'?d.caption:d.hashtags)}));
    $('#copyAllShopee').addEventListener('click',()=>copyText(campaignText(activeCampaign)));
  }
  function campaignPrompt(payload) {
    return [
      "PAPEL: diretor criativo especialista em vídeos curtos de afiliados no Brasil. Prioridade: RETENÇÃO e CLIQUES, não descrever o produto.",
      "IDIOMA OBRIGATÓRIO: escreva todos os campos em português brasileiro. Não use inglês em nenhuma parte.",
      "Crie dois conceitos Shopee Video 9:16 realmente diferentes, prontos para produção. Responda somente JSON válido em português brasileiro.",
      "PROIBIDO: propaganda genérica, catálogo, 'descubra como', 'bem-vindo à sua cozinha', 'seu novo aliado', 'transforme sua cozinha', 'nunca foi tão fácil', 'compre agora e transforme'. Não comece dizendo o nome do produto nem narre o óbvio da imagem.",
      "GANCHO: use tensão, dúvida, hábito, erro, comparação visual ou curiosidade específica. Abertura na tela (até 7 palavras) e gancho falado devem se complementar, sem repetir.",
      "NARRAÇÃO: voz natural, coloquial, 35–65 palavras, frases curtas. Não descreva câmera/cenas, não use linguagem corporativa e não repita o gancho.",
      "VÍDEO 1: curiosidade, quebra de padrão ou identificação. VÍDEO 2: outra motivação (análise do conjunto, demonstração confirmada, dúvida de compra ou situação diferente). Mude argumento, gancho, narração, sequência, abertura e CTA.",
      "CENAS: exatamente 5 cenas concretas e filmáveis em cada vídeo. Descreva ações específicas, o que aparece e como cada cena avança a história. Nunca use frases genéricas ou cenas de preenchimento.",
      "PROMPTS CREATE YOUTUBE: cada prompt autossuficiente com pelo menos 500 caracteres. Inclua 9:16, 15–25 s, ambiente plausível, sequência das 5 cenas, enquadramentos, movimentos, ritmo, cortes, luz, continuidade e uso da foto como referência. Não peça texto legível, narração ou diálogo gerado. Preserve fielmente produto, cores, proporções, peças e logotipo. Não invente funções ou acessórios.",
      "CTA natural, sem 'compre agora' automático. Legenda curta e hashtags específicas.",
      "FIDELIDADE: use apenas fatos informados no nome, detalhes e foto. Não invente funções, materiais, avaliações, descontos, urgência, estoque ou resultados.",
      "EXEMPLO DE TOM BOM para utensílio: 'Quanto tempo você perde nessa parte?' / 'Tem uma parte do preparo que parece pequena, mas toma um tempão. E é justamente nela que vale prestar atenção antes de escolher um utensílio.' Adapte sem copiar.",
      "EXEMPLOS RUINS: 'Sua cozinha nunca foi tão versátil', 'Bem-vindo à sua cozinha', 'Introduzimos o cortador multifuncional', 'Compre agora e transforme sua cozinha'.",
      "Explique em uma frase a estratégia e por que chama atenção. Se auto, escolha a melhor.",
      "DADOS DO PRODUTO: "+JSON.stringify(payload),
      "Retorne: identified_product_name, strategy, strategy_reason, recommended_strategy, alternative_strategy, opening_text, hook, script, scenes, cta, video_prompt, opening_text_2, hook_2, script_2, scenes_2, cta_2, video_prompt_2, caption e hashtags. Não retorne image_prompt."
    ].join("\\n");
  }
  async function requestOllamaJson(url, options, timeoutMs=180000) {
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),timeoutMs);
    try {
      const response=await fetch(url,{...options,signal:controller.signal});
      let result;
      try { result=await response.json(); }
      catch { throw new Error('O Ollama respondeu, mas não foi possível ler o resultado.'); }
      if(!response.ok)throw new Error(result?.error||`Ollama respondeu com erro HTTP ${response.status}. Verifique se ele está aberto no computador.`);
      return result;
    } catch(error) {
      if(error.name==='AbortError')throw new Error('O Ollama demorou mais de 3 minutos para responder. O modelo local pode estar lento para esta tarefa; tente novamente com uma foto menor ou sem foto.');
      if(error instanceof TypeError)throw new Error('Não foi possível conectar ao Ollama neste navegador. Verifique se o Ollama está aberto e se a permissão de acesso local está liberada.');
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  function parseOllamaCampaignResponse(result) {
    const raw=String(result?.message?.content||'').trim();
    if(!raw)throw new Error('Ollama não retornou texto.');
    let data,parseError=null;
    const cleaned=raw.replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,'');
    const first=cleaned.indexOf('{'),last=cleaned.lastIndexOf('}');
    const candidates=[cleaned];
    if(first>=0&&last>first&&cleaned.slice(first,last+1)!==cleaned)candidates.push(cleaned.slice(first,last+1));
    for(const candidate of candidates){try{data=JSON.parse(candidate);break;}catch(error){parseError=error;}}
    if(!data){const detail=raw.length>600?'A resposta parece ter sido cortada.':(parseError?.message||'JSON inválido.');throw new Error('O modelo respondeu, mas o JSON veio incompleto. '+detail+' Tente novamente.');}
    const cleanText=v=>String(v??'').trim();
    const pick=(...values)=>values.find(v=>v!==undefined&&v!==null&&String(v).trim()!=='');
    const root=data.campaign||data.result||data.output||data.conteudo||data;
    const videos=Array.isArray(root.videos)?root.videos:(Array.isArray(root.video_ideas)?root.video_ideas:[]);
    const firstVideo=root.video1||root.video_1||root.video||root.concept1||root.conceito1||videos[0]||{};
    const secondVideo=root.video2||root.video_2||root.video_2_content||root.concept2||root.conceito2||root.second_video||root.second_concept||root.video_b||videos[1]||{};
    const rootPick=(...keys)=>pick(...keys.map(key=>root[key]));
    const videoPick=(video,...keys)=>pick(...keys.map(key=>video?.[key]));
    data.opening_text=pick(rootPick('opening_text','opening_text_1','texto_abertura','abertura'),videoPick(firstVideo,'opening_text','opening','texto_abertura','abertura','on_screen_hook'));
    data.hook=pick(rootPick('hook','gancho','hook_1','gancho_1'),videoPick(firstVideo,'hook','gancho','opening_hook'));
    data.script=pick(rootPick('script','narration','narracao','roteiro','voiceover','voice_over','fala','texto_narracao','script_1','roteiro_1'),videoPick(firstVideo,'script','narration','narracao','roteiro','voiceover','voice_over','fala','texto_narracao'));
    data.scenes=pick(rootPick('scenes','cenas','scene_list','cenas_video','sequencia_cenas','storyboard','shots','visuals','scenes_1','cenas_1'),videoPick(firstVideo,'scenes','cenas','scene_list','sequence','sequencia','steps','shots','visuals','storyboard'))||[];
    data.cta=pick(rootPick('cta','chamada_acao','cta_1'),videoPick(firstVideo,'cta','call_to_action','chamada_acao'));
    data.video_prompt=pick(rootPick('video_prompt','prompt_video','prompt_create_youtube','create_youtube_prompt','video_prompt_1','prompt_video_1'),videoPick(firstVideo,'video_prompt','prompt_video','prompt_create_youtube','create_youtube_prompt','prompt'));
    data.opening_text_2=pick(rootPick('opening_text_2','opening_text2','texto_abertura_2','abertura_2','opening_text_video_2'),videoPick(secondVideo,'opening_text','opening','texto_abertura','abertura','on_screen_hook'));
    data.hook_2=pick(rootPick('hook_2','hook2','gancho_2','hook_video_2','gancho_video_2'),videoPick(secondVideo,'hook','gancho','opening_hook'));
    data.script_2=pick(rootPick('script_2','script2','narration_2','narracao_2','roteiro_2','voiceover_2','voice_over_2','fala_2','texto_narracao_2','script_video_2','roteiro_video_2'),videoPick(secondVideo,'script','narration','narracao','roteiro','voiceover','voice_over','fala','texto_narracao'));
    data.scenes_2=pick(rootPick('scenes_2','cenas_2','scene_list_2','cenas_video_2','sequencia_cenas_2','storyboard_2','shots_2','visuals_2','scenes_video_2','cenas_video_2'),videoPick(secondVideo,'scenes','cenas','scene_list','sequence','sequencia','steps','shots','visuals','storyboard'))||[];
    data.cta_2=pick(rootPick('cta_2','cta2','chamada_acao_2'),videoPick(secondVideo,'cta','call_to_action','chamada_acao'));
    data.video_prompt_2=pick(rootPick('video_prompt_2','prompt_video_2','prompt_create_youtube_2','create_youtube_prompt_2','video_prompt_video_2','prompt_video_video_2'),videoPick(secondVideo,'video_prompt','prompt_video','prompt_create_youtube','create_youtube_prompt','prompt'));
    const normalizeScenes=value=>{
      if(typeof value==='string'){
        const text=value.trim();
        try { const parsed=JSON.parse(text); if(parsed!==value)return normalizeScenes(parsed); } catch {}
        value=text.split(/\n+|(?=\b(?:cena|scene)\s*\d+\s*[:.-])/i).map(part=>part.replace(/^\s*(?:cena|scene)\s*\d+\s*[:.-]?\s*/i,'').trim()).filter(Boolean);
      }
      if(value&&typeof value==='object'&&!Array.isArray(value)){
        const keys=Object.keys(value);
        const sceneKeys=keys.filter(key=>/^(?:cena|scene)?[_ -]?\d+$/i.test(key)||/^(?:cena|scene)[_ -]?\d+$/i.test(key));
        value=(sceneKeys.length?sceneKeys.sort((a,b)=>Number(a.match(/\d+/)?.[0]||0)-Number(b.match(/\d+/)?.[0]||0)):keys).map(key=>value[key]);
      }
      if(!Array.isArray(value))return [];
      return value.map((scene,index)=>{
        if(typeof scene==='string')return {time:String(index+1),visual:scene.trim(),on_screen_text:''};
        if(Array.isArray(scene))return {time:cleanText(scene[0]||index+1),visual:cleanText(scene[1]||scene[0]),on_screen_text:cleanText(scene[2])};
        if(scene&&typeof scene==='object')return {time:cleanText(scene.time||scene.duration||scene.tempo||scene.timestamp||index+1),visual:cleanText(scene.visual||scene.action||scene.description||scene.shot||scene.visualizacao||scene.cena||scene.scene||scene.prompt),on_screen_text:cleanText(scene.on_screen_text||scene.text||scene.overlay||scene.texto||scene.texto_tela)};
        return {time:String(index+1),visual:'',on_screen_text:''};
      }).filter(scene=>scene.visual);
    };
    data.scenes=normalizeScenes(data.scenes);data.scenes_2=normalizeScenes(data.scenes_2);
    for(const key of ['opening_text','hook','script','cta','video_prompt','opening_text_2','hook_2','script_2','cta_2','video_prompt_2','caption'])data[key]=cleanText(data[key]);
    // Cenas ausentes não são inventadas: a validação deve reprovar a campanha.
    if(!data.opening_text&&data.hook)data.opening_text=data.hook;
    if(!data.opening_text_2&&data.hook_2)data.opening_text_2=data.hook_2;
    if(!data.caption)data.caption=data.script;
    const missing=[];
    if(data.scenes.length<5)missing.push('5 cenas concretas no vídeo 1');
    if(data.scenes_2.length<5)missing.push('5 cenas concretas no vídeo 2');
    if(data.video_prompt.length<450)missing.push('prompt completo do vídeo 1');
    if(data.video_prompt_2.length<450)missing.push('prompt completo do vídeo 2');
    const vague=/^(abrir com um enquadramento|mostrar a situação|destacar visualmente|apresentar uma segunda composição|encerrar com um enquadramento)/i;
    if([...data.scenes,...data.scenes_2].some(scene=>vague.test(scene.visual)))missing.push('cenas específicas, sem preenchimentos genéricos');
    const normText=value=>cleanText(value).toLocaleLowerCase('pt-BR').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    const english=/\b(the|and|with|your|this|that|are|you|how|shop|discover|ultimate|kitchen|introducing|imagine|game changer)\b/i;
    if([data.opening_text,data.hook,data.script,data.opening_text_2,data.hook_2,data.script_2].some(value=>english.test(value)))missing.push('texto em português brasileiro');
    if(normText(data.hook)===normText(data.hook_2)||normText(data.script)===normText(data.script_2))missing.push('dois conceitos realmente diferentes');
    if(missing.length)throw new Error('Campanha reprovada na revisão automática: '+[...new Set(missing)].join('; ')+'. O Radar não vai apresentar conteúdo incompleto como pronto. Gere novamente.');
    if(!data.opening_text||!data.hook||!data.script||!data.video_prompt||data.scenes.length<5)throw new Error('O modelo não conseguiu montar os campos essenciais do primeiro vídeo. Tente novamente.');
    if(!data.opening_text_2||!data.hook_2||!data.script_2||!data.video_prompt_2||data.scenes_2.length<5)throw new Error('O modelo não conseguiu montar os campos essenciais do segundo vídeo. Tente novamente.');
    const norm=v=>cleanText(v).toLocaleLowerCase('pt-BR').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    if(norm(data.hook)===norm(data.hook_2)||norm(data.script)===norm(data.script_2))data.variation_warning='O modelo repetiu parte das ideias; revise o segundo conceito antes de publicar.';
    const generic=/^(descubra como|aproveite|conheça|transforme sua cozinha)/i;
    if(generic.test(data.hook)||generic.test(data.hook_2))throw new Error('O gancho ficou genérico. Tente gerar novamente com uma abertura mais específica.');
    const parts=(Array.isArray(data.hashtags)?data.hashtags.join(' '):String(data.hashtags||'')).match(/#?[\p{L}\p{N}_]+/gu)||[];
    data.hashtags=[...new Set(parts.map(t=>'#'+t.replace(/^#+/,'')))].join(' ');
    return data;
  }
  function parseSingleVideoResponse(result, number) {
    const raw=String(result?.message?.content||'').trim();
    if(!raw)throw new Error('O Ollama não retornou conteúdo para o vídeo '+number+'.');
    const cleaned=raw.replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,'');
    const first=cleaned.indexOf('{'),last=cleaned.lastIndexOf('}');
    let data;
    for(const candidate of [cleaned,first>=0&&last>first?cleaned.slice(first,last+1):'']){
      if(!candidate)continue;
      try{data=JSON.parse(candidate);break;}catch{}
    }
    if(!data)throw new Error('O JSON do vídeo '+number+' veio incompleto. Gere novamente esta etapa.');
    const root=data.video||data.concept||data.conceito||data.result||data;
    const pick=(...values)=>values.find(v=>v!==undefined&&v!==null&&String(v).trim()!=='');
    const text=v=>String(v??'').trim();
    const opening=text(pick(root.opening_text,root.opening,root.abertura,root.texto_abertura,root.on_screen_hook));
    const hook=text(pick(root.hook,root.gancho,root.opening_hook));
    const script=text(pick(root.script,root.narration,root.narracao,root.roteiro,root.voiceover,root.fala));
    const cta=text(pick(root.cta,root.call_to_action,root.chamada_acao));
    const prompt=text(pick(root.video_prompt,root.prompt_video,root.prompt_create_youtube,root.create_youtube_prompt,root.prompt));
    let scenes=pick(root.scenes,root.cenas,root.storyboard,root.shots,root.sequence,root.sequencia)||[];
    if(typeof scenes==='string'){
      try{scenes=JSON.parse(scenes);}catch{scenes=scenes.split(/\n+|(?=\bcena\s*\d+\s*[:.-])/i).filter(Boolean);}
    }
    if(!Array.isArray(scenes)&&scenes&&typeof scenes==='object')scenes=Object.values(scenes);
    if(!Array.isArray(scenes))scenes=[];
    scenes=scenes.map((scene,index)=>{
      if(typeof scene==='string')return {time:String(index+1),visual:scene.trim(),on_screen_text:''};
      if(Array.isArray(scene))return {time:text(scene[0]||index+1),visual:text(scene[1]||scene[0]),on_screen_text:text(scene[2])};
      return {time:text(scene?.time||scene?.duration||scene?.tempo||index+1),visual:text(scene?.visual||scene?.action||scene?.description||scene?.shot||scene?.cena),on_screen_text:text(scene?.on_screen_text||scene?.text||scene?.overlay||scene?.texto)};
    }).filter(scene=>scene.visual);
    const missing=[];
    if(opening.length<5)missing.push('abertura específica');
    if(hook.length<12)missing.push('gancho falado');
    if(script.split(/\s+/).filter(Boolean).length<35)missing.push('narração completa (mínimo de 35 palavras)');
    if(scenes.length!==5)missing.push('exatamente cinco cenas concretas');
    if(scenes.some(scene=>scene.visual.length<35))missing.push('descrição específica em cada cena (mínimo de 35 caracteres)');
    if(new Set(scenes.map(scene=>scene.visual.toLocaleLowerCase('pt-BR').replace(/[^a-z0-9áéíóúâêôãõç]+/gi,' ').trim())).size!==scenes.length)missing.push('cinco cenas sem repetição');
    if(prompt.length<500)missing.push('prompt Create YouTube detalhado (mínimo de 500 caracteres)');
    const generic=/^(mostrar o produto|mostrar a situação|destacar visualmente|apresentar o produto|fazer um close|encerrar com|mostrar em uso|cena de abertura)/i;
    if(scenes.some(scene=>generic.test(scene.visual)))missing.push('cenas específicas, sem preenchimento genérico');
    const english=/\b(the|and|with|your|this|that|are|you|how|shop|discover|ultimate|kitchen|introducing|imagine|game changer|showcase|product|video)\b/i;
    if([opening,hook,script,...scenes.map(x=>x.visual),prompt].some(value=>english.test(value)))missing.push('português brasileiro em todos os campos');
    if(missing.length)throw new Error('Vídeo '+number+' reprovado na revisão: '+missing.join('; ')+'. A etapa será considerada incompleta.');
    return {opening_text:opening,hook,script,scenes,cta,video_prompt:prompt,
      strategy:text(root.strategy||root.estrategia),strategy_reason:text(root.strategy_reason||root.strategy_explanation||root.motivo_estrategia),caption:text(root.caption||root.legenda),hashtags:text(root.hashtags||root.tags)};
  }

  function singleVideoPrompt(payload, number, previous=null) {
    const p=payload.product||{};
    const angle=number===1
      ?'CONCEITO 1: comece por uma situação cotidiana, curiosidade específica ou quebra de padrão. Não apresente o produto como catálogo.'
      :'CONCEITO 2: crie uma abordagem realmente diferente da primeira. Escolha outra motivação, dúvida ou característica confirmada. Não reutilize abertura, gancho, narração, cenas, argumento nem CTA do vídeo anterior.';
    return [
      'Você é diretor criativo de vídeos curtos de afiliados no Brasil. Seu trabalho é criar um vídeo que interrompa a rolagem, mantenha atenção e gere curiosidade legítima para clicar.',
      'IDIOMA: português brasileiro natural em absolutamente todos os campos. Responda somente JSON válido.',
      'PRODUTO: '+JSON.stringify({name:p.name,category:p.category,price:p.price,notes:p.notes,details:payload.details||''}),
      'OBJETIVO: '+(payload.goal||'clicks')+'. TOM: '+(payload.tone||'balanced')+'. Intensidade: '+(payload.intensity||3)+'/5.',
      angle,
      previous?'IDEIA JÁ USADA NO VÍDEO 1 (não copiar nem parafrasear): '+JSON.stringify({opening:previous.opening_text,hook:previous.hook,script:previous.script,scenes:previous.scenes.map(x=>x.visual),strategy:previous.strategy}):'',
      'FIDELIDADE: use apenas fatos presentes nos dados e na foto. Não invente funções, materiais, acessórios, avaliações, resultados, descontos, estoque, urgência ou depoimentos. Se algo não estiver confirmado, não afirme.',
      'ABERTURA NA TELA: 3 a 8 palavras, específica e curiosa. Não repetir o gancho falado.',
      'GANCHO: primeira frase falada, natural e forte; deve complementar a abertura.',
      'NARRAÇÃO: entre 35 e 65 palavras, coloquial, frases curtas. Não descreva câmera nem repita o gancho. Faça uma pequena história: identificação, desenvolvimento, demonstração verdadeira e convite.',
      'CENAS: exatamente cinco cenas filmáveis, cada uma com tempo, ação concreta, objetos visíveis, participação real do produto, enquadramento/movimento quando útil e avanço narrativo. Evite "mostrar o produto", "fazer um close" ou qualquer instrução vaga. Inclua texto curto na tela quando útil.',
      'PROMPT CREATE YOUTUBE: no mínimo 500 caracteres, autossuficiente, vertical 9:16, duração 15–25 segundos, descreva ambiente plausível, as cinco cenas em ordem, enquadramentos, movimentos, ritmo, cortes, iluminação, continuidade e uso da foto como referência obrigatória. Não peça narração, diálogos ou textos legíveis gerados. Preserve fielmente aparência, cor, proporção, materiais aparentes, peças e logotipo. Não invente funções nem acessórios.',
      'CTA: convite natural para conferir detalhes/preço/opções no anúncio, sem falsa urgência.',
      'LEGENDA: crie uma legenda curta e natural, sem copiar a narração. HASHTAGS: gere de 3 a 6 hashtags específicas, em português, relacionadas ao produto e à categoria; não use tags genéricas aleatórias.',
      'Não use frases genéricas como "Descubra como", "Conheça essa novidade", "Transforme sua rotina", "o melhor produto" ou "compre agora". Não comece pelo nome completo do produto.',
      'Retorne objeto JSON com as chaves: strategy, strategy_reason, opening_text, hook, script, scenes (array com cinco objetos time, visual, on_screen_text), cta, video_prompt, caption, hashtags.'
    ].filter(Boolean).join('\n\n');
  }

  async function requestSingleOllamaVideo(payload, number, vision=false, previous=null) {
    const endpoint=(cfg.OLLAMA_URL||'http://localhost:11434').replace(/\/$/,'');
    const model=vision?(cfg.OLLAMA_VISION_MODEL||'qwen2.5vl:3b'):(cfg.OLLAMA_MODEL||'meu-assistente');
    const basePrompt=singleVideoPrompt(payload,number,previous)+(vision?'\n\nAnalise a imagem anexada. Identifique o produto e use somente detalhes visíveis ou legíveis. A imagem é a referência visual obrigatória.':'');
    const images=vision&&payload.referenceImage?[payload.referenceImage.includes(',')?payload.referenceImage.split(',')[1]:payload.referenceImage]:undefined;
    const send=async(messages,maxTokens)=>{
      const result=await requestOllamaJson(endpoint+'/api/chat',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({model,messages,format:'json',stream:false,keep_alive:'5m',
          options:{temperature:number===1?0.55:0.65,num_ctx:4096,num_predict:maxTokens}})
      });
      return result;
    };
    const message={role:'user',content:basePrompt};
    if(images)message.images=images;
    const firstResult=await send([message],1800);
    try {
      return parseSingleVideoResponse(firstResult,number);
    } catch(firstError) {
      const raw=String(firstResult?.message?.content||'').slice(0,10000);
      const repairMessage={
        role:'user',
        content:[
          'REVISÃO E CORREÇÃO OBRIGATÓRIA DO VÍDEO '+number+'. A primeira resposta foi reprovada pelo validador.',
          'MOTIVOS EXATOS: '+firstError.message,
          'Não explique nem peça desculpas. Corrija somente os problemas apontados, preserve as partes boas e devolva o objeto JSON COMPLETO com todas as chaves obrigatórias.',
          'Regras: português brasileiro; exatamente cinco cenas diferentes e específicas; narração com 35 a 65 palavras; prompt Create YouTube autossuficiente com pelo menos 500 caracteres. Cada cena precisa descrever uma ação diferente e avançar a história. Não repita a mesma frase com palavras trocadas.',
          'Mantenha fidelidade absoluta aos fatos e ao produto. Não invente funções, acessórios, materiais ou resultados. Se não houver informação suficiente para uma demonstração, construa cenas de apresentação visual fiel e contexto cotidiano, sem atribuir funções desconhecidas.',
          'JSON ORIGINAL PARA CORRIGIR:',
          raw,
          'Retorne somente JSON válido com: strategy, strategy_reason, opening_text, hook, script, scenes (cinco objetos time, visual, on_screen_text), cta, video_prompt, caption, hashtags.'
        ].join('\n\n')
      };
      if(images)repairMessage.images=images;
      const repaired=await send([repairMessage],2000);
      try {
        return parseSingleVideoResponse(repaired,number);
      } catch(repairError) {
        throw new Error(firstError.message+' A tentativa automática de correção também falhou: '+repairError.message);
      }
    }
  }

  async function generateLocalCampaign(payload, vision=false) {
    const first=await requestSingleOllamaVideo(payload,1,vision,null);
    const second=await requestSingleOllamaVideo(payload,2,vision,first);
    const normalize=value=>String(value||'').toLocaleLowerCase('pt-BR').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    if(normalize(first.hook)===normalize(second.hook)||normalize(first.script)===normalize(second.script))
      throw new Error('A revisão detectou repetição entre os dois vídeos. Gere novamente para obter conceitos realmente diferentes.');
    return {
      identified_product_name:payload.product?.name||'',
      strategy:first.strategy||'Dois conceitos criativos complementares',
      strategy_reason:first.strategy_reason||'O primeiro vídeo trabalha uma situação de identificação; o segundo explora uma motivação diferente.',
      recommended_strategy:first.strategy||'Curiosidade + demonstração',
      alternative_strategy:second.strategy||'Outra abordagem: dúvida de compra ou demonstração específica',
      opening_text:first.opening_text,hook:first.hook,script:first.script,scenes:first.scenes,cta:first.cta,video_prompt:first.video_prompt,
      opening_text_2:second.opening_text,hook_2:second.hook,script_2:second.script,scenes_2:second.scenes,cta_2:second.cta,video_prompt_2:second.video_prompt,
      caption:first.caption||'Confira os detalhes do produto e veja as informações disponíveis no anúncio.',
      hashtags:(first.hashtags||'#Shopee #Achadinhos #DicasDeCompra').split(/\s+/).filter(Boolean).map(tag=>tag.startsWith('#')?tag:'#'+tag).join(' ')
    };
  }

  async function callOllamaCampaign(payload) {
    return generateLocalCampaign(payload,false);
  }

  async function callOllamaVisionCampaign(payload) {
    if(!payload.referenceImage)throw new Error('Selecione uma foto para usar o modelo de visão.');
    return generateLocalCampaign(payload,true);
  }

  async function describeProductWithLocalVision(payload) {
    if(!payload.referenceImage) return '';
    const endpoint=(cfg.OLLAMA_URL||'http://localhost:11434').replace(/\/$/,'');
    const model=cfg.OLLAMA_VISION_MODEL||'qwen2.5vl:3b';
    const image=payload.referenceImage.includes(',')?payload.referenceImage.split(',')[1]:payload.referenceImage;
    const prompt=[
      'Você é um analista visual de produtos. Sua única tarefa é descrever com precisão o produto da foto para outro assistente criar uma campanha.',
      'Responda em português brasileiro, em JSON válido, sem criar propaganda ou ideias de vídeo.',
      'Informe: identificacao_provavel, aparencia, cores_e_formato, componentes_visiveis, detalhes_que_podem_ser_afirmados, duvidas_ou_limites.',
      'Descreva apenas o que está realmente visível ou legível. Não deduza materiais, marca, funções, medidas, conteúdo da embalagem ou acessórios que não estejam claros.',
      'Se não tiver certeza, escreva "não identificável na imagem". Seja específico e conciso.'
    ].join('\n');
    const result=await requestOllamaJson(endpoint+'/api/chat',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model,messages:[{role:'user',content:prompt,images:[image]}],format:'json',stream:false,keep_alive:'5m',options:{temperature:0.2,num_ctx:4096,num_predict:700}})
    },120000);
    const raw=String(result?.message?.content||'').trim();
    if(!raw)throw new Error('A IA local não conseguiu descrever a foto.');
    const cleaned=raw.replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,'');
    try {
      const parsed=JSON.parse(cleaned);
      return Object.entries(parsed).map(([key,value])=>key+': '+(Array.isArray(value)?value.join(', '):String(value??''))).join('\n');
    } catch {
      if(raw.length<30)throw new Error('A descrição visual retornada pela IA local ficou incompleta.');
      return raw.slice(0,5000);
    }
  }

  async function callOnlineCampaign(payload) {
    const {data:{session}}=await client.auth.getSession();
    if(!session?.access_token)throw new Error('Sua sessão expirou. Entre novamente para usar a IA online.');
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),60000);
    let response,result;
    try {
      response=await fetch(`${cfg.SUPABASE_URL}/functions/v1/generate-campaign-content`,{
        method:'POST',
        headers:{'Content-Type':'application/json','Authorization':`Bearer ${session.access_token}`,'apikey':cfg.SUPABASE_ANON_KEY},
        body:JSON.stringify(payload),
        signal:controller.signal
      });
      result=await response.json();
    } catch(error) {
      if(error.name==='AbortError')throw new Error('A IA online de reserva demorou mais de 60 segundos. Tente novamente ou selecione o modo local.');
      if(error instanceof TypeError)throw new Error('Não foi possível conectar à IA online. Confira sua internet e tente novamente.');
      throw error;
    } finally {
      clearTimeout(timer);
    }
    if(!response.ok)throw new Error(result.error||`Falha na IA online (${response.status}).`);
    if(!result.campaign)throw new Error('A IA online não retornou uma campanha completa.');
    return result.campaign;
  }

  async function generateCampaignWithAI() {
    const button=$('#generateContentAI');
    if(button.disabled)return;
    button.disabled=true;
    button.textContent='Diretor Criativo trabalhando…';
    const photoStatus=()=>$('#studioPhotoPreview p');
    if(photoStatus())photoStatus().textContent='Preparando a foto para análise…';
    const mode=$('#aiProvider')?.value||'local';
    const p=selectedProduct();
    const photoFile=$('#studioReferenceImage').files?.[0];
    const name=p?.name||$('#freeProductName').value.trim();
    const format='Shopee Video vertical 9:16';

    try {
      if(!photoFile&&!name)throw new Error('Envie uma foto ou informe o nome do produto a partir de um link.');
      if(photoFile&&photoFile.size>4*1024*1024)throw new Error('A foto deve ter no máximo 4 MB.');
      const payload={
        product:{name:name||'Identifique o produto pela imagem enviada',category:p?.category||'',price:p?.price??null,notes:p?.notes||''},
        details:$('#studioDetail').value.trim(),strategy:$('#studioStrategy').value,
        goal:$('#studioGoal').value,tone:$('#studioTone').value,
        platform:$('#studioPlatform').value,format,
        intensity:Number($('#studioIntensity').value),variation:studioVariation,
        referenceImage:photoFile?await fileToDataUrl(photoFile):null
      };
      let d,provider;
      if(mode==='chatgpt') {
        const handoffPayload={...payload};
        delete handoffPayload.referenceImage;
        if(photoFile) {
          if(photoStatus())photoStatus().textContent='IA local analisando visualmente o produto…';
          handoffPayload.product.visual_analysis=await describeProductWithLocalVision(payload);
          if(photoStatus())photoStatus().textContent='Descrição local concluída. Preparando pedido para o ChatGPT…';
        }
        const prompt=campaignPrompt(handoffPayload)+"\\n\\nANÁLISE VISUAL FEITA PELA IA LOCAL: use-a como apoio, não como verdade absoluta. A foto original será anexada pelo usuário nesta conversa. Confira a imagem e a descrição em conjunto; se houver divergência, priorize o que estiver claramente visível. Não invente características ausentes. Retorne somente o objeto JSON completo, sem bloco Markdown, para importar no Radar.";
        $('#chatgptResponse').value='';
        $('#chatgptHandoff').classList.remove('hidden');
        $('#studioPreview').innerHTML='<div class="callout"><b>Pedido preparado.</b><p>Copie o pedido, envie nesta conversa e anexe a foto do produto se tiver uma. Depois cole a resposta JSON no campo abaixo para importar.</p></div>';
        $('#copyChatGPTPrompt').onclick=()=>copyText(prompt);
        $('#chatgptHandoff').scrollIntoView({behavior:'smooth',block:'nearest'});
        await copyText(prompt);
        if(photoStatus())photoStatus().textContent='Pedido preparado e copiado. Anexe a foto nesta conversa, se houver.';
        toast('Pedido do ChatGPT copiado. Envie-o nesta conversa e depois importe a resposta.');
        return;
      }
      $('#chatgptHandoff').classList.add('hidden');
      if(mode==='online') {
        try {
          d=await callOnlineCampaign(payload);
          provider=photoFile?'IA online com visão':'IA online';
        } catch(onlineError) {
          if(mode==='online'||/revisão criativa reprovou|conceitos repetidos|cenas primeiro|cenas segundo|prompt Create YouTube/i.test(onlineError.message||''))throw onlineError;
          try {
            d=photoFile?await callOllamaVisionCampaign(payload):await callOllamaCampaign(payload);
            provider=photoFile?'Qwen 2.5-VL local (reserva)':'Ollama local (reserva)';
            toast('A IA online não ficou disponível. Foi usada a geração local como reserva.');
          } catch(localError) {
            throw new Error(`IA online: ${onlineError.message} | Ollama local: ${localError.message}`);
          }
        }
      } else {
        try {
          d=photoFile?await callOllamaVisionCampaign(payload):await callOllamaCampaign(payload);
          provider=photoFile?'Qwen 2.5-VL local':'Ollama local';
        } catch(localError) {
          throw new Error(`Falha na geração local: ${localError.message} Nenhum serviço online foi chamado.`);
        }
      }
      const previous=activeCampaign||{};
      const finalName=name||d.identified_product_name||'Produto identificado pela foto';
      if(!name&&d.identified_product_name)$('#freeProductName').value=d.identified_product_name;
      activeCampaign={...d,title:`${finalName} — Shopee Video`,style:format,product_id:p?.id||null,platform:'Shopee Video',goal:'clicks',tone:payload.tone,intensity:payload.intensity,id:previous.id,image_path:previous.image_path};
      ['copyStudio','downloadStudio','saveStudio'].forEach(id=>$('#'+id).disabled=false);
      renderStudioPreview(activeCampaign);
      if(photoStatus())photoStatus().textContent='Análise concluída. Foto pronta.';
      $('#imageResult').classList.add('hidden');
      toast(`Pacote criado com ${provider}! A imagem promocional é opcional e pode ser gerada separadamente.`);
    } catch(err) {
      if(photoStatus())photoStatus().textContent='A análise não foi concluída: '+(err.message||'erro desconhecido')+' Você pode tentar novamente pelo botão.';
      toast(err.message||'Não foi possível criar a campanha com IA.');
    } finally {
      button.disabled=false;
      button.textContent='✦ Criar pacote Shopee Video';
    }
  }

  function fileToDataUrl(file) {
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(new Error('Não foi possível ler a foto de referência.'));
      reader.readAsDataURL(file);
    });
  }

  async function generateCampaignImage() {
    if(!activeCampaign)return;

    const button=$('#generateImageBtn');
    button.disabled=true;
    button.textContent='Gerando imagem…';
    $('#imageResult').classList.remove('hidden');
    $('#imageStatus').textContent='Preparando direção de arte…';

    try {
      const {data:{session}}=await client.auth.getSession();
      if(!session?.access_token)throw new Error('Sua sessão expirou. Entre novamente.');

      const file=$('#studioReferenceImage').files?.[0];
      if(file&&file.size>4*1024*1024)throw new Error('A foto de referência deve ter no máximo 4 MB.');

      const referenceImage=file?await fileToDataUrl(file):null;

      const response=await fetch(`${cfg.SUPABASE_URL}/functions/v1/generate-campaign-image`,{
        method:'POST',
        headers:{'Content-Type':'application/json','Authorization':`Bearer ${session.access_token}`,'apikey':cfg.SUPABASE_ANON_KEY},
        body:JSON.stringify({prompt:activeCampaign.image_prompt,referenceImage})
      });

      const result=await response.json();
      if(!response.ok)throw new Error(result.error||`Falha na geração (${response.status}).`);

      const binary=atob(result.imageBase64);
      const bytes=new Uint8Array(binary.length);
      for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);

      const blob=new Blob([bytes],{type:result.mimeType||'image/png'});
      const objectUrl=URL.createObjectURL(blob);

      $('#generatedCampaignImage').src=objectUrl;
      $('#imageStatus').textContent='Imagem gerada';

      const path=`${currentUser.id}/${crypto.randomUUID()}.png`;
      const {error:uploadError}=await client.storage.from('campaign-assets').upload(path,blob,{contentType:'image/png',upsert:false});

      if(uploadError) {
        toast(`Imagem gerada, mas não foi arquivada: ${uploadError.message}`);
      } else {
        if(activeCampaign.image_path)await client.storage.from('campaign-assets').remove([activeCampaign.image_path]);
        activeCampaign.image_path=path;

        if(activeCampaign.id) {
          const {error}=await client.from('campaigns').update({image_path:path}).eq('id',activeCampaign.id).eq('user_id',currentUser.id);
          if(error)toast(`Imagem gerada, mas não vinculada à campanha: ${error.message}`);
        }

        toast('Imagem gerada e salva no armazenamento privado!');
      }

      $('#downloadGeneratedImage').onclick=()=>{
        const a=document.createElement('a');
        a.href=objectUrl;
        a.download='radar-campanha.png';
        a.click();
      };

    } catch(err) {
      $('#imageStatus').textContent='Não foi possível gerar';
      toast(err.message||'Erro ao gerar imagem.');
    } finally {
      button.disabled=false;
      button.textContent='✦ Gerar imagem publicitária';
    }
  }

  function campaignText(c) {
    let sceneData=c.scenes||[];
    if(typeof sceneData==='string'){try{sceneData=JSON.parse(sceneData)}catch{sceneData=[]}}
    const scenes=Array.isArray(sceneData)?sceneData.map(s=>Array.isArray(s)?`${s[0]} — ${s[1]}`:`${s.time} — ${s.visual}${s.on_screen_text?`\nTexto na tela: ${s.on_screen_text}`:''}`).join('\n'):String(sceneData||'');
    const scenes2=Array.isArray(c.scenes_2)?c.scenes_2.map(s=>`${s.time||''} — ${s.visual||''}${s.on_screen_text?`\nTexto na tela: ${s.on_screen_text}`:''}`).join('\n'):'';
    return `${c.title}\n\nESTRATÉGIA\n${c.strategy||''}\n${c.strategy_reason||''}\n\nVÍDEO 1 — ABERTURA NA TELA\n${c.opening_text||''}\n\nGANCHO FALADO\n${c.hook||''}\n\nNARRAÇÃO\n${c.script||''}\n\nCENAS\n${scenes}\n\nPROMPT PARA CREATE YOUTUBE\n${c.video_prompt||''}\n\nCTA\n${c.cta||''}\n\nVÍDEO 2 — ABERTURA NA TELA\n${c.opening_text_2||''}\n\nGANCHO FALADO\n${c.hook_2||''}\n\nNARRAÇÃO VÍDEO 2\n${c.script_2||''}\n\nCENAS VÍDEO 2\n${scenes2}\n\nPROMPT PARA CREATE YOUTUBE — VÍDEO 2\n${c.video_prompt_2||''}\n\nCTA VÍDEO 2\n${c.cta_2||''}\n\nLEGENDA\n${c.caption||''}\n\nHASHTAGS\n${c.hashtags||''}`;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast('Copiado!');
    } catch {
      const ta=document.createElement('textarea');
      ta.value=text;
      document.body.append(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      toast('Copiado!');
    }
  }

  async function viewCampaign(id) {
    const c=campaigns.find(x=>x.id===id);
    if(!c)return;
    activeCampaign=c;
    let imageHtml='';

    if(c.image_path) {
      const {data,error}=await client.storage.from('campaign-assets').createSignedUrl(c.image_path,3600);
      if(!error&&data?.signedUrl)imageHtml=`<img class="saved-campaign-image" src="${safe(data.signedUrl)}" alt="Imagem da campanha">`;
    }

    $('#savedCampaignContent').innerHTML=`<span class="tag">${safe(c.strategy||c.style||'Campanha')}</span><h3>${safe(c.title)}</h3>${imageHtml}<pre>${safe(campaignText(c))}</pre><button class="primary" id="copySavedCampaign">Copiar campanha completa</button><button class="secondary" id="downloadSavedCampaign">Baixar .txt</button>`;
    $('#copySavedCampaign').onclick=()=>copyText(campaignText(c));
    $('#downloadSavedCampaign').onclick=()=>downloadText(c.title,campaignText(c));
    $('#savedCampaignDialog').showModal();
  }

  function downloadText(name,content) {
    const blob=new Blob([content],{type:'text/plain;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download=(name||'campanha').replace(/[^a-z0-9-_]+/gi,'-').slice(0,70)+'.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  function renderResults() {
    if(!$('#resultsList'))return;

    const views=metrics.reduce((a,m)=>a+(m.views||0),0);
    const clicks=metrics.reduce((a,m)=>a+(m.clicks||0),0);
    const sales=metrics.reduce((a,m)=>a+(m.sales||0),0);

    $('#totalViews').textContent=views.toLocaleString('pt-BR');
    $('#totalClicks').textContent=clicks.toLocaleString('pt-BR');
    $('#totalSales').textContent=sales.toLocaleString('pt-BR');

    const rate=views?((clicks/views)*100).toFixed(1).replace('.',',')+'%':'—';
    $('#clickRate').textContent=rate;

    const rows=metrics.map(m=>{
      const c=campaigns.find(x=>x.id===m.campaign_id);
      return `<article class="metric-row"><div><b>${safe(c?.title||'Campanha')}</b><small>${new Date(m.recorded_at+'T12:00:00').toLocaleDateString('pt-BR')} · ${m.views??'—'} views · ${m.clicks??'—'} cliques · ${m.sales??'—'} vendas</small></div><button class="delete" data-delete-metric="${safe(m.id)}">Excluir</button></article>`;
    }).join('');

    $('#resultsList').innerHTML=rows||'<p class="muted">Nenhum resultado registrado. Você pode usar o app normalmente sem preencher esses dados.</p>';

    $('#resultsList').querySelectorAll('[data-delete-metric]').forEach(b=>b.addEventListener('click',()=>deleteMetric(b.dataset.deleteMetric)));

    const insight=clicks===0?'Ainda não há dados suficientes para aprender. Registre resultados quando quiser.':sales===0?'Há sinais de interesse, mas ainda não há vendas registradas. Teste outro gancho e observe se os cliques aumentam.':`Já existem ${sales} venda(s) registradas. Compare as campanhas e procure repetir os formatos que trouxeram cliques e vendas.`;

    $('#learningInsight').textContent=insight;
    $('#confidenceLabel').textContent=metrics.length<3?'Confiança inicial — poucos registros':metrics.length<10?'Confiança em desenvolvimento':'Mais dados disponíveis — tendência ainda não é garantia';
  }

  async function deleteMetric(id) {
    const {error}=await client.from('campaign_metrics').delete().eq('id',id).eq('user_id',currentUser.id);
    if(error)return toast(error.message);
    await loadData();
    toast('Registro removido.');
  }

  $('#productForm').addEventListener('submit',async e=>{
    e.preventDefault();
    const v=new FormData(e.currentTarget);
    const ok=await addProduct({name:String(v.get('name')).trim(),product_url:String(v.get('product_url')||'').trim()||null,affiliate_url:String(v.get('affiliate_url')||'').trim()||null,price:v.get('price')?Number(v.get('price')):null,commission_percent:v.get('commission_percent')?Number(v.get('commission_percent')):null,category:String(v.get('category')||'').trim()||null,notes:String(v.get('notes')||'').trim()||null,status:'observando'});
    if(ok){e.currentTarget.reset();$('#productDialog').close();}
  });

  $('#addProductBtn').addEventListener('click',()=>$('#productDialog').showModal());
  $('#addCampaignBtn').addEventListener('click',()=>openStudio());

  ['studioProduct','freeProductName','studioDetail','studioGoal','studioTone','studioPlatform','studioAngle'].forEach(id=>$('#'+id).addEventListener(id==='freeProductName'||id==='studioDetail'?'input':'change',generateStudio));

  $('#studioIntensity').addEventListener('input',()=>{
    $('#persuasionValue').textContent=$('#studioIntensity').value+'/5';
    generateStudio();
  });

  $('#regenerateStudio').addEventListener('click',()=>{
    studioVariation+=1;
    generateStudio();
  });

  $('#studioReferenceImage').addEventListener('change',()=>{
    const file=$('#studioReferenceImage').files?.[0];
    const preview=$('#studioPhotoPreview');
    if(studioPhotoPreviewUrl){URL.revokeObjectURL(studioPhotoPreviewUrl);studioPhotoPreviewUrl=null;}
    preview.innerHTML='';
    preview.classList.add('hidden');
    if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
      $('#studioReferenceImage').value='';
      return toast('Use uma foto JPG, PNG ou WEBP.');
    }
    if(file.size>4*1024*1024){
      $('#studioReferenceImage').value='';
      return toast('A foto deve ter no máximo 4 MB.');
    }
    studioPhotoPreviewUrl=URL.createObjectURL(file);
    preview.innerHTML='<img alt="Prévia da foto enviada"><p class="tiny muted"></p>';
    preview.querySelector('img').src=studioPhotoPreviewUrl;
    preview.querySelector('p').textContent='Foto recebida: '+file.name+' · iniciando análise…';
    preview.classList.remove('hidden');
    generateCampaignWithAI();
  });
  $('#generateContentAI').addEventListener('click',generateCampaignWithAI);
  $('#generateImageBtn').addEventListener('click',generateCampaignImage);
  $('#importChatGPTResponse')?.addEventListener('click',()=>{
    const raw=$('#chatgptResponse').value.trim();
    if(!raw)return toast('Cole primeiro a resposta JSON do ChatGPT.');
    try {
      const data=parseOllamaCampaignResponse({message:{content:raw}});
      const p=selectedProduct();
      const name=p?.name||$('#freeProductName').value.trim()||data.identified_product_name||'Produto';
      activeCampaign={...data,title:`${name} — Shopee Video`,style:'Shopee Video vertical 9:16',product_id:p?.id||null,platform:'Shopee Video',goal:'clicks'};
      ['copyStudio','downloadStudio','saveStudio'].forEach(id=>$('#'+id).disabled=false);
      renderStudioPreview(activeCampaign);
      $('#chatgptHandoff').classList.add('hidden');
      if($('#studioPhotoPreview p'))$('#studioPhotoPreview p').textContent='Campanha importada do ChatGPT. Confira os detalhes antes de publicar.';
      toast('Campanha importada! Agora você pode copiar, baixar ou salvar no Radar.');
    } catch(error) {
      toast('Não foi possível importar: '+(error.message||'JSON inválido. Cole a resposta completa.'));
    }
  });

  $('#saveStudio').addEventListener('click',async()=>{
    if(!activeCampaign)return;
    const ok=await saveCampaign({...activeCampaign,scenes:JSON.stringify(activeCampaign.scenes)});
    if(ok)$('#studioDialog').close();
  });

  $('#copyStudio').addEventListener('click',()=>activeCampaign&&copyText(campaignText(activeCampaign)));
  $('#downloadStudio').addEventListener('click',()=>activeCampaign&&downloadText(activeCampaign.title,campaignText(activeCampaign)));

  $('#metricForm').addEventListener('submit',async e=>{
    e.preventDefault();
    const v=new FormData(e.currentTarget);
    const data={user_id:currentUser.id,campaign_id:v.get('campaign_id'),views:v.get('views')===''?null:Number(v.get('views')),clicks:v.get('clicks')===''?null:Number(v.get('clicks')),sales:v.get('sales')===''?null:Number(v.get('sales')),notes:String(v.get('notes')||'').trim()||null,recorded_at:v.get('recorded_at')||new Date().toISOString().slice(0,10)};
    if(!data.campaign_id)return toast('Escolha uma campanha.');
    const {error}=await client.from('campaign_metrics').insert(data);
    if(error)return toast(`Não foi possível registrar: ${error.message}`);
    e.currentTarget.reset();
    $('#recordedAt').value=new Date().toISOString().slice(0,10);
    await loadData();
    toast('Resultado registrado.');
  });

  async function loadSettings() {
    const {data,error}=await client.from('radar_settings').select('*').eq('user_id',currentUser.id).maybeSingle();
    if(error){toast(error.message);return;}
    if(data){
      $('#radarCategory').value=data.category||'Todas';
      
      
      
    }
  }

  function validRadarUrl(value, allowedHosts) {
    try {
      const url=new URL(value);
      if(url.protocol==='https:'&&allowedHosts.some(host=>url.hostname===host||url.hostname.endsWith('.'+host)))return url.href;
    } catch (_) {}
    return '';
  }

  function radarFallbackAnalysis(p) {
    const name=String(p.product_name||'').toLowerCase();
    const price=Number(p.price)||0, rating=Number(p.rating)||0;
    let click=48,growth=42,purchase=45,quality=35;
    if(/mini|portatil|compact|dobrav|automatic|recarreg|magnet|2 em 1|sem fio/.test(name))click+=12;
    if(/limpeza|organizador|cozinha|pet|led|aspirador|seladora|suporte|massageador/.test(name))click+=10;
    if(/kit|3 em 1|multifunc|dobrav/.test(name))click+=7;
    if(price>0&&price<=60){click+=7;purchase+=12;} else if(price>60&&price<=150)purchase+=7; else if(price>400)purchase-=8;
    if(rating>=4.7){quality+=28;purchase+=10;} else if(rating>=4.4){quality+=19;purchase+=6;} else if(rating>0&&rating<4){quality-=12;purchase-=10;}
    if(!price)quality-=8;if(!rating)quality-=8;
    click=Math.max(20,Math.min(88,click));growth=Math.max(25,Math.min(65,growth));
    purchase=Math.max(20,Math.min(85,purchase));quality=Math.max(10,Math.min(85,quality));
    return {click_score:click,growth_score:growth,purchase_score:purchase,quality_score:quality,
      opportunity_score:Math.round(click*.35+growth*.25+purchase*.25+quality*.15),
      trend_status:'sem_dados_historicos',
      trend_note:'Ainda não há histórico temporal para confirmar crescimento da procura.',
      saturation:'não medida',risk:(!price||!rating)?'Dados incompletos no anúncio':'Confira avaliações recentes, reputação e condições do anúncio.',
      analyst_summary:'Estimativa inicial baseada apenas no nome, preço e avaliação disponíveis. Não representa vendas ou tendência observada.',
      video_idea:'Mostre o produto em uso, destaque um benefício verificável e abra com uma situação cotidiana.',
      confidence:'baixa',analysis_provider:'regras locais'};
  }

  function radarAnalysisPrompt(items) {
    const rules='Você é analista de oportunidades para marketing de afiliados no Brasil. Responda apenas JSON válido no formato {"analyses":[...]} com um item por produto, mantendo o mesmo index. Retorne index, click_score, growth_score, purchase_score, quality_score (inteiros 0-100), trend_status, trend_note, saturation, risk, analyst_summary, video_idea e confidence. Pesos: cliques 35%, potencial de crescimento 25%, intenção de compra 25%, qualidade do anúncio 15%. REGRAS: Não afirme que está em alta, crescendo, viralizando, vendendo muito ou com procura crescente: não recebemos séries históricas nem dados de buscas/redes sociais. trend_status deve ser "sem_dados_historicos". growth_score é potencial hipotético, não tendência medida. Saturação/concorrência não foram medidas; escreva "não medida" ou "hipótese: ..." e confiança baixa. Não invente vendas, buscas, comissão, estoque, desconto, avaliações ou características. Use somente nome, preço, nota e fonte. Dados: ';
    const totalViews=metrics.reduce((n,m)=>n+(Number(m.views)||0),0);
    const totalClicks=metrics.reduce((n,m)=>n+(Number(m.clicks)||0),0);
    const totalSales=metrics.reduce((n,m)=>n+(Number(m.sales)||0),0);
    const learning=totalViews||totalClicks||totalSales
      ? {views:totalViews,clicks:totalClicks,sales:totalSales,click_rate:totalViews?Number((totalClicks/totalViews*100).toFixed(2)):null,sales_per_click:totalClicks?Number((totalSales/totalClicks*100).toFixed(2)):null}
      : 'Ainda não há resultados registrados pelo usuário.';
    return rules+'\nContexto de aprendizagem opcional, agregado e informado manualmente; use apenas como referência geral, sem atribuir desempenho a estes produtos: '+JSON.stringify(learning)+'\nProdutos: '+JSON.stringify(items);
  }

  async function analyzeRadarWithOllama(items) {
    const endpoint=(cfg.OLLAMA_URL||'http://localhost:11434').replace(/\/$/,'');
    const response=await fetch(endpoint+'/api/chat',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model:cfg.OLLAMA_MODEL||'meu-assistente',
        messages:[{role:'user',content:radarAnalysisPrompt(items)}],format:'json',stream:false,
        keep_alive:'5m',options:{temperature:0.2,num_ctx:4096}})
    });
    if(!response.ok)throw new Error('Ollama indisponível para análise.');
    const result=await response.json(),parsed=JSON.parse(result?.message?.content||'{}');
    if(!Array.isArray(parsed.analyses))throw new Error('A IA local retornou análise incompleta.');
    return parsed.analyses;
  }

  async function enrichRadarRecommendations(items) {
    const enriched=items.map(p=>({...p,...radarFallbackAnalysis(p)}));
    if(($('#aiProvider')?.value||'auto')==='online'||!items.length){
      enriched.sort((a,b)=>b.opportunity_score-a.opportunity_score);
      return {items:enriched,provider:'critérios locais (IA local não selecionada)'};
    }
    const batch=items.slice(0,8).map((p,index)=>({index,product_name:p.product_name||'',
      price:p.price??null,rating:p.rating??null,source:p.source||'',listing_url_confirmed:!!p.product_url}));
    try {
      const analyses=await analyzeRadarWithOllama(batch);
      for(const a of analyses){
        const index=Number(a.index);
        if(!Number.isInteger(index)||index<0||index>=Math.min(items.length,8))continue;
        const base=enriched[index],num=(v,f)=>Number.isFinite(Number(v))?Math.max(0,Math.min(100,Number(v))):f;
        const click=num(a.click_score,base.click_score),growth=num(a.growth_score,base.growth_score);
        const purchase=num(a.purchase_score,base.purchase_score),quality=num(a.quality_score,base.quality_score);
        enriched[index]={...base,click_score:click,growth_score:growth,purchase_score:purchase,quality_score:quality,
          opportunity_score:Math.round(click*.35+growth*.25+purchase*.25+quality*.15),
          trend_status:'sem_dados_historicos',trend_note:String(a.trend_note||base.trend_note).slice(0,220),
          saturation:String(a.saturation||'não medida').slice(0,100),risk:String(a.risk||base.risk).slice(0,220),
          analyst_summary:String(a.analyst_summary||base.analyst_summary).slice(0,320),
          video_idea:String(a.video_idea||base.video_idea).slice(0,220),
          confidence:'baixa',analysis_provider:'Ollama local'};
      }
      enriched.sort((a,b)=>b.opportunity_score-a.opportunity_score);
      return {items:enriched,provider:'Ollama local + validação de dados'};
    } catch(error) {
      console.warn('Análise IA local indisponível; usando critérios locais:',error);
      enriched.sort((a,b)=>b.opportunity_score-a.opportunity_score);
      return {items:enriched,provider:'critérios locais (Ollama indisponível)'};
    }
  }

  function renderRadarRecommendations() {
    const el=$('#radarResults');
    if(!el)return;
    const cards=radarRecommendations.length ? radarRecommendations.map((r,index)=>{
      const productUrl=validRadarUrl(r.product_url,['shopee.com.br','mercadolivre.com.br']);
      const imageUrl=validRadarUrl(r.image_url,['shopee.com.br','shopee.sg','alicdn.com','mlstatic.com','mercadolivre.com.br']);
      const price=r.price!=null?money(r.price):'Preço não identificado';
      const rating=r.rating!=null?' · Nota '+Number(r.rating).toFixed(1)+'/5':'';
      return `
        <article class="radar-result-card">
          ${imageUrl?`<img class="radar-product-image" src="${safe(imageUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}
          <div class="radar-result-top">
            <span class="tag">${safe(r.source||'Anúncio público')}</span>
            <span class="potential-score">${Number(r.click_score)||'—'} <small>/ 100 · potencial de clique</small></span>
          </div>
          <h3>${safe(r.product_name||'Produto sem título')}</h3>
          <p class="radar-price">${safe(price)}<span>${safe(rating)}</span></p>
          <div class="radar-analysis">
            <div class="radar-analysis-score"><strong>${Number(r.opportunity_score??r.click_score)||'—'}/100</strong><span>oportunidade estimada</span></div>
            <div class="radar-analysis-grid">
              <span>Cliques <b>${Number(r.click_score)||0}/100</b></span>
              <span>Crescimento potencial <b>${Number(r.growth_score)||0}/100</b></span>
              <span>Intenção de compra <b>${Number(r.purchase_score)||0}/100</b></span>
              <span>Qualidade do anúncio <b>${Number(r.quality_score)||0}/100</b></span>
            </div>
            <p><b>Tendência:</b> ${safe(r.trend_note||'Sem histórico para confirmar crescimento.')}</p>
            <p><b>Saturação/concorrência:</b> ${safe(r.saturation||'Não medida')}</p>
            <p><b>Análise:</b> ${safe(r.analyst_summary||r.click_angle||'Potencial a validar.')}</p>
            <p><b>Risco:</b> ${safe(r.risk||'Confira o anúncio e o vendedor.')}</p>
            <p><b>Ideia de vídeo:</b> ${safe(r.video_idea||'Mostrar o produto em uso.')}</p>
            <p class="tiny muted">Análise: ${safe(r.analysis_provider||'critérios locais')} · Confiança: ${safe(r.confidence||'baixa')}. Crescimento é potencial hipotético, não tendência comprovada.</p>
          </div>
          <div class="radar-source-links">
            ${productUrl?`<a href="${safe(productUrl)}" target="_blank" rel="noopener noreferrer">Abrir anúncio ↗</a>`:'<span class="muted">Link direto não confirmado</span>'}
          </div>
          <div class="radar-result-actions">
            <button class="primary" type="button" data-radar-create="${index}">Criar vídeo com IA</button>
          </div>
        </article>
      `;
    }).join('') : '<p class="muted">Nenhum anúncio pôde ser confirmado automaticamente nesta busca. Use as pesquisas diretas abaixo para conferir os produtos.</p>';
    const shopeeLinks=radarSearchLinks.filter(x=>/shopee/i.test(x.label));
    const mlLinks=radarSearchLinks.filter(x=>/mercado livre/i.test(x.label));
    const searchPanel='<section class="radar-search-panel"><h3>Ampliar a busca nas lojas</h3><p class="tiny muted">A Shopee limita a leitura automática de anúncios. Estes links abrem pesquisas reais na loja; confira o anúncio e o preço antes de usar.</p><div class="radar-search-group"><b>Shopee</b><div class="radar-source-links">'+shopeeLinks.map(x=>'<a href="'+safe(x.url)+'" target="_blank" rel="noopener noreferrer">'+safe(x.query||x.label.replace(/^Shopee:\\s*/i,''))+'</a>').join('')+'</div></div><div class="radar-search-group"><b>Mercado Livre</b><div class="radar-source-links">'+mlLinks.map(x=>'<a href="'+safe(x.url)+'" target="_blank" rel="noopener noreferrer">'+safe(x.query||x.label.replace(/^Mercado Livre:\\s*/i,''))+'</a>').join('')+'</div></div></section>';
    el.innerHTML=cards+searchPanel;
    el.querySelectorAll('[data-radar-create]').forEach(button=>{
      button.addEventListener('click',()=>{
        const item=radarRecommendations[Number(button.dataset.radarCreate)];
        if(!item)return;
        openStudio();
        $('#freeProductName').value=item.product_name||'';
        $('#studioDetail').value=item.price!=null?'Preço observado: '+money(item.price)+'. Confira o valor atual no anúncio.':'';
        generateStudio();
        toast('Produto enviado ao Estúdio de criação!');
      });
    });
  }

  async function discoverOpportunities() {
    const button=$('#runRadarBtn');
    const status=$('#radarStatus');
    const results=$('#radarResults');
    if(!client||!currentUser) {
      toast('Entre na sua conta para usar o Radar.');
      return;
    }
    if(!button||!status||!results) {
      toast('A área do Radar não foi encontrada no HTML.');
      return;
    }
    button.disabled=true;
    button.textContent='Analisando oportunidades...';
    status.textContent=$('#radarSearchTerm')?.value.trim()?'Buscando anúncios relacionados ao termo informado nas lojas…':'Consultando anúncios públicos da categoria. Se as lojas bloquearem a leitura, vou mostrar pesquisas diretas para você conferir.';
    results.innerHTML='';
    try {
      const {data,error}=await client.functions.invoke('discover-product-opportunities',{
        body:{category:$('#radarCategory').value,search_term:$('#radarSearchTerm')?.value.trim()||''}
      });
      if(error) {
        let message=error.message||'Erro ao consultar o Radar.';
        try {
          const details=await error.context?.json();
          if(details?.error)message=details.error;
          if(details?.message)message=details.message;
        } catch (_) {}
        throw new Error(message);
      }
      if(data?.error)throw new Error(data.error);
      radarRecommendations=Array.isArray(data?.recommendations)?data.recommendations:[];
      radarSearchLinks=Array.isArray(data?.search_links)?data.search_links:[];
      radarSourceCounts=data?.source_counts||{};
      status.textContent='Anúncios identificados. A IA está avaliando potencial de clique, crescimento hipotético e intenção de compra...';
      const analysis=await enrichRadarRecommendations(radarRecommendations);
      radarRecommendations=analysis.items;
      renderRadarRecommendations();
      if(!radarRecommendations.length) {
        status.textContent=data?.message||'Nenhum anúncio pôde ser confirmado nesta busca.';
        const links=Array.isArray(data?.search_links)?data.search_links:[];
        results.innerHTML=links.length
          ? '<div class="radar-empty-help"><h3>Vamos continuar a busca</h3><p>As lojas limitaram a leitura automática. Estes links abrem pesquisas reais na própria plataforma; nenhum produto foi contado como encontrado.</p><div class="radar-source-links">'+links.map(item=>'<a href="'+safe(item.url)+'" target="_blank" rel="noopener noreferrer">'+safe(item.label)+'</a>').join('')+'</div></div>'
          : '<p class="muted">Nenhum anúncio foi confirmado. Tente outra categoria ou volte mais tarde.</p>';
        return;
      }
      status.textContent=`${radarRecommendations.length} anúncios identificados (Shopee: ${Number(radarSourceCounts.Shopee)||0} · Mercado Livre: ${Number(radarSourceCounts['Mercado Livre'])||0}). Análise concluída com ${analysis.provider}. Tendências reais ainda dependem de histórico de interesse.`;
      toast('Radar atualizado!');
    } catch(err) {
      console.error('Erro no Radar:',err);
      status.textContent='Não foi possível concluir a análise.';
      toast(err.message||'Erro ao consultar oportunidades.');
    } finally {
      button.disabled=false;
      button.textContent='⌁ Encontrar oportunidades';
    }
  }

  async function analyzeShopeeProductLink() {
    const input=$('#shopeeProductUrl'), button=$('#analyzeShopeeLinkBtn'), output=$('#shopeeLinkResult');
    const url=String(input?.value||'').trim();
    if(!url)return toast('Cole o link de um anúncio da Shopee.');
    if(!client||!currentUser)return toast('Entre na sua conta para analisar o anúncio.');
    button.disabled=true; button.textContent='Lendo anúncio…';
    output.innerHTML='<p class="muted">Tentando identificar o anúncio e os dados públicos disponíveis…</p>';
    try {
      const {data,error}=await client.functions.invoke('analyze-shopee-product',{body:{url}});
      if(error) {
        let message=error.message||'Não foi possível analisar o link.';
        try { const details=await error.context?.json(); if(details?.error)message=details.error; } catch (_) {}
        throw new Error(message);
      }
      if(data?.error)throw new Error(data.error);
      const p=data?.product||{};
      if(!p.product_name)throw new Error(data?.message||'Não foi possível confirmar os dados desse anúncio.');
      const price=p.price!=null?money(p.price):'Preço não identificado';
      const themes=Array.isArray(p.review_themes)?p.review_themes:[];
      output.innerHTML=`<article class="shopee-analyzed-card">
        ${p.image_url?`<img src="${safe(p.image_url)}" alt="" referrerpolicy="no-referrer">`:''}
        <div><span class="tag">Shopee · ${safe(p.confidence||'baixa confiança')}</span>
        <h4>${safe(p.product_name)}</h4><p class="radar-price">${safe(price)} ${p.rating!=null?'· Nota '+Number(p.rating).toFixed(1)+'/5':''} ${p.review_count!=null?'· '+Number(p.review_count)+' avaliações':''}</p>
        ${p.seller?'<p><b>Vendedor:</b> '+safe(p.seller)+'</p>':''}
        ${p.description?'<p>'+safe(p.description)+'</p>':''}
        ${themes.length?'<p><b>Temas encontrados nas avaliações:</b> '+themes.map(safe).join(' · ')+'</p>':'<p class="tiny muted">Não foi possível confirmar avaliações públicas suficientes.</p>'}
        ${p.warnings?.length?'<p class="tiny muted">'+p.warnings.map(safe).join(' ')+'</p>':''}
        <p class="tiny muted">Dados públicos observados; podem estar incompletos ou mudar no anúncio.</p>
        <div class="radar-result-actions"><a href="${safe(p.product_url)}" target="_blank" rel="noopener noreferrer">Abrir anúncio ↗</a>
        <button class="primary" id="useAnalyzedShopeeProduct" type="button">Criar conteúdo com este produto</button></div></div></article>`;
      $('#useAnalyzedShopeeProduct')?.addEventListener('click',()=>{
        openStudio();
        $('#freeProductName').value=p.product_name;
        $('#studioDetail').value=[
          p.price!=null?'Preço observado: '+money(p.price)+' (confirmar no anúncio).':'',
          p.description||'',
          themes.length?'Temas de avaliações públicas: '+themes.join('; '):'',
          'Link do anúncio: '+p.product_url,
          'Não inventar características ou depoimentos além dos dados verificados.'
        ].filter(Boolean).join('\n');
        toast('Produto e informações públicas enviados ao Estúdio.');
      });
      if(!p.warnings?.length)toast('Anúncio analisado!');
    } catch(err) {
      output.innerHTML='<p class="muted">'+safe(err.message||'Não foi possível ler o anúncio.')+'</p><p class="tiny muted">A Shopee pode exigir sessão ou limitar a leitura. Se isso acontecer, tente o link direto do produto ou envie uma única foto/print no Estúdio.</p>';
      toast(err.message||'Falha ao analisar anúncio.');
    } finally { button.disabled=false; button.textContent='Analisar anúncio'; }
  }

  $('#radarProductPhoto')?.addEventListener('change',()=>{
    const file=$('#radarProductPhoto').files?.[0];
    $('#radarPhotoName').textContent=file?file.name+' · '+(file.size/1024/1024).toFixed(1)+' MB':'Nenhuma foto selecionada · máximo 4 MB';
  });
  $('#useRadarPhotoBtn')?.addEventListener('click',()=>{
    const file=$('#radarProductPhoto').files?.[0];
    if(!file)return toast('Escolha uma foto do produto primeiro.');
    if(file.size>4*1024*1024)return toast('A foto deve ter no máximo 4 MB.');
    if(!['image/jpeg','image/png','image/webp'].includes(file.type))return toast('Use uma imagem JPG, PNG ou WEBP.');
    openStudio();
    const transfer=new DataTransfer();
    transfer.items.add(file);
    $('#studioReferenceImage').files=transfer.files;
    $('#studioPreview').innerHTML='<div class="empty-state">Foto carregada. Clique em Criar pacote Shopee Video para a IA analisar o produto e montar o conteúdo.</div>';
    toast('Foto enviada ao Estúdio. Agora clique em Criar pacote Shopee Video.');
  });
  $('#analyzeShopeeLinkBtn')?.addEventListener('click',analyzeShopeeProductLink);
  $('#searchRadarTermBtn')?.addEventListener('click',()=>{
    const term=$('#radarSearchTerm')?.value.trim();
    if(!term)return toast('Digite um termo para pesquisar.');
    discoverOpportunities();
  });
  $('#radarSearchTerm')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#searchRadarTermBtn')?.click();}});

  $('#shopeeProductUrl')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();analyzeShopeeProductLink();}});

  // NOVO: conecta o botão de busca à função do Radar.
  $('#runRadarBtn')?.addEventListener('click',discoverOpportunities);

  $('#saveRadarBtn')?.addEventListener('click',async()=>{
    const {error}=await client.from('radar_settings').upsert(
      {user_id:currentUser.id,category:$('#radarCategory').value},
      {onConflict:'user_id'}
    );
    toast(error?`Erro: ${error.message}`:'Categoria salva!');
  });

  $('#authForm').addEventListener('submit',async e=>{
    e.preventDefault();
    if(!configured)return toast('Configuração do Supabase ausente.');
    const b=$('#loginBtn');
    b.disabled=true;
    b.textContent='Entrando…';

    try {
      const {data,error}=await client.auth.signInWithPassword({email:$('#email').value.trim(),password:$('#password').value});
      if(error)throw error;
      currentUser=data.user;
      showApp();
      await loadData();
      await loadSettings();
    } catch(err) {
      toast(err.message||'Falha no login.');
    } finally {
      b.disabled=false;
      b.textContent='Entrar';
    }
  });

  $('#logoutBtn').addEventListener('click',async()=>{
    if(client)await client.auth.signOut();
    currentUser=null;
    products=[];
    campaigns=[];
    metrics=[];
    radarRecommendations=[];
    showAuth();
    setConnection('Desconectado',true);
  });

  if(!configured) {
    $('#configNotice').textContent='Configuração do Supabase ausente. Confira config.js.';
    $('#configNotice').classList.remove('hidden');
    setConnection('Configuração ausente',true);
  } else {
    client.auth.getSession().then(async({data,error})=>{
      if(error) {
        setConnection('Falha na autenticação',true);
        return toast(error.message);
      }

      if(data.session) {
        currentUser=data.session.user;
        showApp();
        await loadData();
        await loadSettings();
      } else {
        showAuth();
        setConnection('Aguardando login');
      }
    }).catch(e=>toast(e.message));

    client.auth.onAuthStateChange((event,session)=>{
      if(event==='SIGNED_OUT') {
        currentUser=null;
        radarRecommendations=[];
        showAuth();
      } else if(session&&!currentUser) {
        currentUser=session.user;
        showApp();
        setTimeout(()=>{
          loadData();
          loadSettings();
        },0);
      }
    });
  }

  $('#recordedAt').value=new Date().toISOString().slice(0,10);

  window.addEventListener('beforeinstallprompt',e=>{
    e.preventDefault();
    deferredInstall=e;
    $('#installBtn').classList.remove('hidden');
  });

  $('#installBtn').addEventListener('click',async()=>{
    if(!deferredInstall)return;
    deferredInstall.prompt();
    await deferredInstall.userChoice;
    deferredInstall=null;
    $('#installBtn').classList.add('hidden');
  });

  if('serviceWorker' in navigator) {
    window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.warn));
  }

})();
