(() => {
  'use strict';
  const cfg = window.RADAR_CONFIG || window.APP_CONFIG || {};
  const supabaseLib = window.supabase;
  const configured = Boolean(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && supabaseLib?.createClient);
  const client = configured ? supabaseLib.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  let currentUser = null;
  let products = [];
  let campaigns = [];
  let deferredInstall = null;
  const $ = (selector) => document.querySelector(selector);
  const money = (value) => value == null || value === '' ? 'Preço não informado' : Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const safe = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
  const errorMessage = (error) => {
    const msg = error?.message || 'Ocorreu um erro inesperado.';
    console.error(error);
    return msg;
  };
  function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('show');
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => el.classList.remove('show'), 3800);
  }
  function setConnection(text, offline = false) {
    $('#connectionText').textContent = text;
    $('.connection-dot')?.classList.toggle('offline', offline);
  }
  function showAuth() {
    $('#authView').classList.remove('hidden');
    $('#appView').classList.add('hidden');
  }
  function showApp() {
    $('#authView').classList.add('hidden');
    $('#appView').classList.remove('hidden');
    $('#userEmail').textContent = currentUser?.email || '';
  }
  function go(page) {
    document.querySelectorAll('.page').forEach((el) => el.classList.add('hidden'));
    $(`#page-${page}`)?.classList.remove('hidden');
    document.querySelectorAll('.nav-item').forEach((el) => el.classList.toggle('active', el.dataset.page === page));
    $('#pageTitle').textContent = ({ overview:'Visão geral', products:'Meus produtos', campaigns:'Campanhas', radar:'Radar' })[page] || 'Radar';
    if (page === 'products') renderProducts();
    if (page === 'campaigns') renderCampaigns();
  }
  document.querySelectorAll('[data-page]').forEach((button) => button.addEventListener('click', () => go(button.dataset.page)));
  document.querySelectorAll('[data-go]').forEach((button) => button.addEventListener('click', () => go(button.dataset.go)));
  document.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', () => $(`#${button.dataset.close}`).close()));

  function productCard(product) {
    return `<article class="product-card"><div class="product-top"><span class="tag">${safe(product.category || 'Sem categoria')}</span><span class="score">${safe(product.status || 'observando')}</span></div><h4>${safe(product.name)}</h4><p class="muted">${money(product.price)}</p><div class="card-foot">${product.affiliate_url ? `<a href="${safe(product.affiliate_url)}" target="_blank" rel="noopener noreferrer">Abrir link ↗</a>` : '<span>Sem link afiliado</span>'}<button data-delete-product="${safe(product.id)}" class="delete" type="button">Excluir</button></div></article>`;
  }
  function renderProducts() {
    const el = $('#productsList');
    el.classList.toggle('empty-state', products.length === 0);
    el.innerHTML = products.length ? products.map(productCard).join('') : 'Ainda não há produtos cadastrados.';
    el.querySelectorAll('[data-delete-product]').forEach((button) => button.addEventListener('click', () => deleteProduct(button.dataset.deleteProduct)));
  }
  function renderCampaigns() {
    const el = $('#campaignsList');
    el.classList.toggle('empty-state', campaigns.length === 0);
    el.innerHTML = campaigns.length ? campaigns.map((campaign) => `<article class="campaign-card"><div><span class="tag">${safe(campaign.style || 'Campanha')}</span><h4>${safe(campaign.title)}</h4><p>${safe(campaign.hook || 'Sem gancho definido')}</p><p class="muted">${safe(campaign.caption || 'Sem legenda')}</p></div><button class="delete" data-delete-campaign="${safe(campaign.id)}" type="button">Excluir</button></article>`).join('') : 'Nenhuma campanha criada ainda.';
    el.querySelectorAll('[data-delete-campaign]').forEach((button) => button.addEventListener('click', () => deleteCampaign(button.dataset.deleteCampaign)));
  }
  function fillCampaignProducts() {
    const select = $('#campaignProduct');
    select.innerHTML = '<option value="">Sem produto vinculado</option>' + products.map((product) => `<option value="${safe(product.id)}">${safe(product.name)}</option>`).join('');
  }
  function renderAll() {
    $('#statProducts').textContent = products.length;
    $('#statCampaigns').textContent = campaigns.length;
    $('#statWatch').textContent = products.filter((product) => product.status === 'observando').length;
    const recent = products.slice(0, 3);
    $('#recentProducts').classList.toggle('empty-state', recent.length === 0);
    $('#recentProducts').innerHTML = recent.length ? recent.map(productCard).join('') : 'Seus produtos salvos aparecerão aqui.';
    $('#recentProducts').querySelectorAll('[data-delete-product]').forEach((button) => button.addEventListener('click', () => deleteProduct(button.dataset.deleteProduct)));
    renderProducts();
    renderCampaigns();
    fillCampaignProducts();
  }
  async function loadData() {
    if (!client || !currentUser) return;
    setConnection('Carregando dados…');
    const [productResult, campaignResult] = await Promise.all([
      client.from('products').select('*').order('created_at', { ascending: false }),
      client.from('campaigns').select('*').order('created_at', { ascending: false })
    ]);
    if (productResult.error || campaignResult.error) {
      const err = productResult.error || campaignResult.error;
      setConnection('Erro ao carregar dados', true);
      toast(`Falha ao carregar: ${err.message}`);
      console.error('products:', productResult.error, 'campaigns:', campaignResult.error);
      return false;
    }
    products = productResult.data || [];
    campaigns = campaignResult.data || [];
    renderAll();
    setConnection('Conectado');
    return true;
  }
  async function addProduct(data) {
    const { error } = await client.from('products').insert({ ...data, user_id: currentUser.id });
    if (error) { toast(`Erro ao salvar produto: ${error.message}`); console.error(error); return false; }
    toast('Produto salvo!');
    await loadData();
    return true;
  }
  async function deleteProduct(id) {
    if (!window.confirm('Excluir este produto?')) return;
    const { error } = await client.from('products').delete().eq('id', id).eq('user_id', currentUser.id);
    if (error) { toast(`Não foi possível excluir: ${error.message}`); return; }
    toast('Produto excluído.');
    await loadData();
  }
  async function addCampaign(data) {
    const { error } = await client.from('campaigns').insert({ ...data, user_id: currentUser.id });
    if (error) { toast(`Erro ao salvar campanha: ${error.message}`); console.error(error); return false; }
    toast('Campanha salva!');
    await loadData();
    return true;
  }
  async function deleteCampaign(id) {
    if (!window.confirm('Excluir esta campanha?')) return;
    const { error } = await client.from('campaigns').delete().eq('id', id).eq('user_id', currentUser.id);
    if (error) { toast(`Não foi possível excluir: ${error.message}`); return; }
    toast('Campanha excluída.');
    await loadData();
  }
  $('#productForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!client || !currentUser) return toast('Entre na sua conta primeiro.');
    const form = event.currentTarget;
    const values = new FormData(form);
    const data = {
      name: String(values.get('name') || '').trim(),
      product_url: String(values.get('product_url') || '').trim() || null,
      affiliate_url: String(values.get('affiliate_url') || '').trim() || null,
      price: values.get('price') ? Number(values.get('price')) : null,
      commission_percent: values.get('commission_percent') ? Number(values.get('commission_percent')) : null,
      category: String(values.get('category') || '').trim() || null,
      notes: String(values.get('notes') || '').trim() || null,
      status: 'observando'
    };
    const saved = await addProduct(data);
    if (saved) { form.reset(); $('#productDialog').close(); }
  });
  $('#campaignForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!client || !currentUser) return toast('Entre na sua conta primeiro.');
    const form = event.currentTarget;
    const values = new FormData(form);
    const data = {
      title: String(values.get('title') || '').trim(),
      product_id: String(values.get('product_id') || '') || null,
      hook: String(values.get('hook') || '').trim() || null,
      style: String(values.get('style') || '').trim(),
      caption: String(values.get('caption') || '').trim() || null
    };
    const saved = await addCampaign(data);
    if (saved) { form.reset(); $('#campaignDialog').close(); }
  });
  $('#addProductBtn').addEventListener('click', () => $('#productDialog').showModal());
  $('#addCampaignBtn').addEventListener('click', () => { fillCampaignProducts(); $('#campaignDialog').showModal(); });

  async function loadSettings() {
    if (!client || !currentUser) return;
    const { data, error } = await client.from('radar_settings').select('*').eq('user_id', currentUser.id).maybeSingle();
    if (error) { toast(`Erro ao carregar preferências: ${error.message}`); console.error(error); return; }
    if (!data) return;
    $('#radarCategory').value = data.category || 'Todas';
    $('#maxPrice').value = data.max_price ?? '';
    $('#commission').value = data.commission_percent ?? '';
    $('#frequency').value = data.frequency || 'daily';
  }
  $('#saveRadarBtn').addEventListener('click', async () => {
    if (!client || !currentUser) return toast('Entre na sua conta primeiro.');
    const settings = {
      user_id: currentUser.id,
      category: $('#radarCategory').value,
      max_price: $('#maxPrice').value ? Number($('#maxPrice').value) : null,
      commission_percent: $('#commission').value ? Number($('#commission').value) : null,
      frequency: $('#frequency').value
    };
    const { error } = await client.from('radar_settings').upsert(settings, { onConflict: 'user_id' });
    if (error) { toast(`Erro ao salvar preferências: ${error.message}`); console.error(error); }
    else toast('Preferências do Radar salvas!');
  });

  $('#authForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!configured) return toast('Configuração do Supabase ausente. Confira config.js.');
    const button = $('#loginBtn');
    button.disabled = true;
    button.textContent = 'Entrando…';
    try {
      const { data, error } = await client.auth.signInWithPassword({ email: $('#email').value.trim(), password: $('#password').value });
      if (error) { toast(error.message); return; }
      currentUser = data.user;
      showApp();
      await loadData();
      await loadSettings();
    } catch (error) { toast(errorMessage(error)); }
    finally { button.disabled = false; button.textContent = 'Entrar'; }
  });
  $('#signupBtn').addEventListener('click', async () => {
    if (!configured) return toast('Configure o Supabase primeiro.');
    const { data, error } = await client.auth.signUp({ email: $('#email').value.trim(), password: $('#password').value });
    if (error) toast(error.message);
    else toast(data.session ? 'Conta criada!' : 'Cadastro enviado. Confira seu e-mail.');
  });
  $('#logoutBtn').addEventListener('click', async () => {
    if (client) await client.auth.signOut();
    currentUser = null; products = []; campaigns = [];
    showAuth(); setConnection('Desconectado', true);
  });

  if (!configured) {
    $('#configNotice').textContent = 'Não foi possível ler a configuração do Supabase. Confira se config.js declara RADAR_CONFIG com SUPABASE_URL e SUPABASE_ANON_KEY.';
    $('#configNotice').classList.remove('hidden');
    setConnection('Configuração ausente', true);
  } else {
    if (cfg.ALLOW_SIGNUP === true) $('#signupBtn').classList.remove('hidden');
    client.auth.getSession().then(async ({ data, error }) => {
      if (error) { setConnection('Falha na autenticação', true); toast(error.message); return; }
      if (data.session) {
        currentUser = data.session.user; showApp(); await loadData(); await loadSettings();
      } else { showAuth(); setConnection('Aguardando login'); }
    }).catch((error) => { setConnection('Falha na conexão', true); toast(errorMessage(error)); });
    client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') { currentUser = null; showAuth(); }
      else if (session && !currentUser) {
        currentUser = session.user; showApp();
        window.setTimeout(() => { loadData(); loadSettings(); }, 0);
      }
    });
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); deferredInstall = event; $('#installBtn').classList.remove('hidden');
  });
  $('#installBtn').addEventListener('click', async () => {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    await deferredInstall.userChoice;
    deferredInstall = null; $('#installBtn').classList.add('hidden');
  });
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(console.warn));
})();
