(() => {
  const cfg = window.RADAR_CONFIG || {};
  const configured = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);
  let client = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  let currentUser = null, products = [], campaigns = [], deferredInstall = null;
  const $ = s => document.querySelector(s);
  const money = v => v == null || v === "" ? "Preço não informado" : Number(v).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
  const safe = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function toast(msg){ const el=$("#toast"); el.textContent=msg; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),3000); }
  function showAuth(){ $("#authView").classList.remove("hidden"); $("#appView").classList.add("hidden"); }
  function showApp(){ $("#authView").classList.add("hidden"); $("#appView").classList.remove("hidden"); $("#userEmail").textContent=currentUser?.email || ""; }
  function go(page){ document.querySelectorAll(".page").forEach(x=>x.classList.add("hidden")); $("#page-"+page).classList.remove("hidden"); document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x.dataset.page===page)); $("#pageTitle").textContent=({overview:"Visão geral",products:"Meus produtos",campaigns:"Campanhas",radar:"Radar"})[page]; if(page==="products") renderProducts(); if(page==="campaigns") renderCampaigns(); }
  document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.page)));
  document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));

  async function loadData(){
    if(!client || !currentUser) return;
    const [p,c] = await Promise.all([
      client.from("products").select("*").order("created_at",{ascending:false}),
      client.from("campaigns").select("*").order("created_at",{ascending:false})
    ]);
    if(p.error || c.error){ toast("Não foi possível carregar os dados. Confira o SQL de instalação."); console.error(p.error,c.error); return; }
    products=p.data||[]; campaigns=c.data||[]; renderAll();
  }
  function renderAll(){
    $("#statProducts").textContent=products.length;
    $("#statCampaigns").textContent=campaigns.length;
    $("#statWatch").textContent=products.filter(p=>p.status==="observando").length;
    const recent=products.slice(0,3);
    $("#recentProducts").classList.toggle("empty-state",!recent.length);
    $("#recentProducts").innerHTML=recent.length?recent.map(productCard).join(""):"Seus produtos salvos aparecerão aqui.";
    renderProducts(); renderCampaigns(); fillCampaignProducts();
  }
  function productCard(p){return `<article class="product-card"><div class="product-top"><span class="tag">${safe(p.category||"Sem categoria")}</span><span class="score">${safe(p.status||"observando")}</span></div><h4>${safe(p.name)}</h4><p class="muted">${money(p.price)}</p><div class="card-foot">${p.affiliate_url?`<a href="${safe(p.affiliate_url)}" target="_blank" rel="noopener">Abrir link ↗</a>`:"<span>Sem link afiliado</span>"}<button data-delete-product="${p.id}" class="delete">Excluir</button></div></article>`}
  function renderProducts(){ const el=$("#productsList"); if(!el)return; el.classList.toggle("empty-state",!products.length); el.innerHTML=products.length?products.map(productCard).join(""):"Ainda não há produtos cadastrados."; el.querySelectorAll("[data-delete-product]").forEach(b=>b.onclick=()=>deleteProduct(b.dataset.deleteProduct)); }
  function renderCampaigns(){ const el=$("#campaignsList"); if(!el)return; el.classList.toggle("empty-state",!campaigns.length); el.innerHTML=campaigns.length?campaigns.map(c=>`<article class="campaign-card"><div><span class="tag">${safe(c.style||"Campanha")}</span><h4>${safe(c.title)}</h4><p>${safe(c.hook||"Sem gancho definido")}</p><p class="muted">${safe(c.caption||"Sem legenda")}</p></div><button class="delete" data-delete-campaign="${c.id}">Excluir</button></article>`).join(""):"Nenhuma campanha criada ainda."; el.querySelectorAll("[data-delete-campaign]").forEach(b=>b.onclick=()=>deleteCampaign(b.dataset.deleteCampaign)); }
  function fillCampaignProducts(){ const s=$("#campaignProduct"); if(!s)return; s.innerHTML='<option value="">Sem produto vinculado</option>'+products.map(p=>`<option value="${p.id}">${safe(p.name)}</option>`).join("");}
  async function addProduct(data){const {error}=await client.from("products").insert({...data,user_id:currentUser.id}); if(error){toast("Erro ao salvar produto.");console.error(error);return;} toast("Produto salvo!"); await loadData();}
  async function deleteProduct(id){if(!confirm("Excluir este produto?"))return;const {error}=await client.from("products").delete().eq("id",id);if(error){toast("Não foi possível excluir.");return;}await loadData();}
  async function addCampaign(data){const {error}=await client.from("campaigns").insert({...data,user_id:currentUser.id});if(error){toast("Erro ao salvar campanha.");console.error(error);return;}toast("Campanha salva!");await loadData();}
  async function deleteCampaign(id){if(!confirm("Excluir esta campanha?"))return;const {error}=await client.from("campaigns").delete().eq("id",id);if(error){toast("Não foi possível excluir.");return;}await loadData();}

  $("#productForm").addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const data={name:f.get("name").trim(),product_url:f.get("url")||null,affiliate_url:f.get("affiliate_url")||null,price:f.get("price")?Number(f.get("price")):null,commission_percent:f.get("commission")?Number(f.get("commission")):null,category:f.get("category")||null,notes:f.get("notes")||null,status:"observando"};await addProduct(data);e.currentTarget.reset();$("#productDialog").close();});
  $("#campaignForm").addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const data={title:f.get("title"),product_id:f.get("product_id")||null,hook:f.get("hook")||null,style:f.get("style"),caption:f.get("caption")||null};await addCampaign(data);e.currentTarget.reset();$("#campaignDialog").close();});
  $("#addProductBtn").onclick=()=>$("#productDialog").showModal();
  $("#addCampaignBtn").onclick=()=>{$("#campaignProduct").innerHTML='<option value="">Sem produto vinculado</option>'+products.map(p=>`<option value="${p.id}">${safe(p.name)}</option>`).join("");$("#campaignDialog").showModal();};

  $("#saveRadarBtn").onclick=async()=>{
    if(!client){toast("Configure o Supabase primeiro.");return;}
    const settings={category:$("#radarCategory").value,max_price:$("#maxPrice").value?Number($("#maxPrice").value):null,commission_percent:$("#commission").value?Number($("#commission").value):null,frequency:$("#frequency").value};
    const {error}=await client.from("radar_settings").upsert({user_id:currentUser.id,...settings},{onConflict:"user_id"});
    toast(error?"Erro ao salvar preferências.":"Preferências do Radar salvas!");
  };
  async function loadSettings(){const {data}=await client.from("radar_settings").select("*").eq("user_id",currentUser.id).maybeSingle();if(!data)return;$("#radarCategory").value=data.category||"Todas";$("#maxPrice").value=data.max_price??"";$("#commission").value=data.commission_percent??"";$("#frequency").value=data.frequency||"daily";}

  $("#authForm").addEventListener("submit",async e=>{e.preventDefault();if(!configured){toast("Configure URL e chave do Supabase no arquivo config.js.");return;}const {data,error}=await client.auth.signInWithPassword({email:$("#email").value,password:$("#password").value});if(error){toast(error.message);return;}currentUser=data.user;showApp();await loadData();await loadSettings();});
  $("#signupBtn").onclick=async()=>{if(!configured){toast("Configure o Supabase no arquivo config.js.");return;}const {data,error}=await client.auth.signUp({email:$("#email").value,password:$("#password").value});if(error){toast(error.message);return;}toast(data.session?"Conta criada!":"Conta criada. Confira seu e-mail para confirmar o cadastro.");};
  $("#logoutBtn").onclick=async()=>{if(client)await client.auth.signOut();currentUser=null;showAuth();};
  if(!configured){$("#configNotice").textContent="Falta conectar seu projeto Supabase. Abra o arquivo config.js e preencha a URL e a chave publicável do projeto.";$("#configNotice").classList.remove("hidden");$("#connectionText").textContent="Aguardando configuração";$("#connectionText").previousElementSibling.classList.add("offline");}
  else {client.auth.getSession().then(async({data})=>{if(data.session){currentUser=data.session.user;showApp();await loadData();await loadSettings();}else showAuth();});client.auth.onAuthStateChange(async(_event,session)=>{if(session&&!currentUser){currentUser=session.user;showApp();await loadData();await loadSettings();}});$("#connectionText").textContent="Supabase configurado";}

  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("#installBtn").classList.remove("hidden");});
  $("#installBtn").onclick=async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("#installBtn").classList.add("hidden");};
  if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));
})();