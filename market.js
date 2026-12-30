(()=>{'use strict';
const root=document.querySelector('#marketSignalCards');if(!root)return;
const $=s=>document.querySelector(s);
const fmtDate=s=>{try{return new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(new Date(s))}catch{return '—'}};
const link=(label,url,cls)=>{const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.className=cls||'';return a};
const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const esc=s=>String(s||'');
function render(data){
 const stamp=$('#marketCaptured');if(stamp)stamp.textContent='Última coleta: '+fmtDate(data.captured_at);
 const status=$('#marketSourceStatus');if(status){
  status.replaceChildren();
  [['Google',data.sources.google.status==='ok'?'Coletado':'Indisponível'],['YouTube',data.sources.youtube.status==='ok'?'Coletado':(data.sources.youtube.status==='partial'?'Parcial':'Falhou / indisponível')],['TikTok','Confirmação manual'],['Facebook','Confirmação manual']].forEach(([a,b])=>{const x=node('span','source-pill',a+' · '+b);status.append(x)});
 }
 const summary=$('#marketSignalSummary');
 const totalGoogle=(data.clusters||[]).reduce((n,c)=>n+(c.google?.count||0),0);
 const totalYoutube=(data.clusters||[]).reduce((n,c)=>n+(c.youtube?.count_14d||0),0);
 if(summary){summary.replaceChildren();[[totalGoogle,'tópicos Trending Now relacionados'],[totalYoutube,'vídeos recentes no YouTube'],[(data.clusters||[]).filter(c=>c.confidence==='média').length,'nichos com sinais cruzados']].forEach(([v,l])=>{const box=node('div','signal-metric');box.append(node('b','',String(v)),node('span','',l));summary.append(box)})}
 root.replaceChildren();
 const sorted=[...(data.clusters||[])].sort((a,b)=>b.signal_score-a.signal_score);
 sorted.forEach(c=>{
  const card=node('article','market-signal-card');
  const head=node('div','market-signal-head');head.append(node('span','market-emoji',c.emoji||'✦'));
  const name=node('div','');name.append(node('h3','',c.name),node('small','',c.signal_label));head.append(name);
  const conf=node('span','confidence confidence-'+(c.confidence||'insuficiente'), 'Confiança '+(c.confidence||'insuficiente'));head.append(conf);card.append(head);
  const strategy=node('div','market-strategy-pair');
  const sh=node('div','');sh.append(node('b','','🛍️ Shopee Vídeo'),node('span','',c.shopee_fit||'Priorizar produto acessível e fácil de demonstrar'));
  const vr=node('div','');vr.append(node('b','','🚀 Redes sociais'),node('span','',c.viral_angle||'Avaliar surpresa, transformação e compartilhamento'));
  strategy.append(sh,vr);card.append(strategy);
  const metrics=node('div','signal-metrics');
  const g=node('div','');g.append(node('b','',String(c.google?.count||0)),node('span','','tópicos em alta relacionados'));
  const y=node('div','');y.append(node('b','',String(c.youtube?.count_14d||0)),node('span','','vídeos recentes · 14 dias'));
  metrics.append(g,y);card.append(metrics);
  const bar=node('div','signal-bar');const fill=node('span','');fill.style.width=(c.signal_score||0)+'%';bar.append(fill);card.append(bar);
  if(c.viral_formats?.length){const formats=node('div','viral-format-tags');formats.append(node('b','','Ganchos com potencial social'));c.viral_formats.forEach(x=>formats.append(node('span','',x)));card.append(formats)}
  card.append(node('p','signal-explain','Índice exploratório de sinais públicos; não representa volume de procura, vendas ou previsão. '+(c.google?.count?'Há correspondência em buscas do Google. ':'')+(c.youtube?.count_14d?'Há vídeos recentes relacionados. ':'')+(!c.google?.count&&!c.youtube?.count_14d?'Esta coleta não encontrou sinais suficientes.':'')));
  const actions=node('div','market-signal-links');
  actions.append(link('Google Trends ↗','https://trends.google.com/trends/explore?geo=BR&q='+encodeURIComponent(c.query),''));
  actions.append(link('YouTube ↗','https://www.youtube.com/results?search_query='+encodeURIComponent(c.query),''));
  actions.append(link('TikTok ↗','https://www.tiktok.com/search?q='+encodeURIComponent(c.query),''));
  actions.append(link('Facebook Ads ↗','https://www.facebook.com/ads/library/?active_status=active&ad_type=ALL&country=BR&q='+encodeURIComponent(c.query),''));
  actions.append(link('Shopee ↗','https://shopee.com.br/search?keyword='+encodeURIComponent(c.query),''));
  card.append(actions);
  const videos=(c.youtube?.videos||[]).slice(0,3);
  if(videos.length){const list=node('div','market-video-list');list.append(node('b','','Vídeos públicos recentes'));
   videos.forEach(v=>{const a=link(v.title,v.url,'');const meta=node('small','',(v.channel||'Canal não identificado')+' · '+fmtDate(v.published));const item=node('div','');item.append(a,meta);list.append(item)});card.append(list)}
  const trends=(c.google?.matches||[]).slice(0,3);
  if(trends.length){const list=node('div','market-google-list');list.append(node('b','','Buscas relacionadas detectadas'));
   trends.forEach(t=>list.append(node('span','',t.query+' · '+(t.traffic||'trending'))));card.append(list)}
  root.append(card);
 });
 if(data.errors?.length || data.sources?.youtube?.errors?.length){
  const errors=[...(data.errors||[]),...(data.sources.youtube.errors||[])];
  const note=node('details','market-collection-errors');note.append(node('summary','','Detalhes técnicos da coleta ('+errors.length+')'));
  errors.slice(0,8).forEach(e=>note.append(node('p','',String(e.source||e.query||'Fonte')+': '+String(e.message||'Falha sem detalhe'))));
  root.append(note);
 }
 if(!data.clusters?.length)root.append(node('p','market-empty','Ainda não há coleta disponível. O Radar tentará novamente na próxima execução.'));
}
fetch('./data/market-signals-br.json',{cache:'no-store'})
 .then(r=>{if(!r.ok)throw new Error('Dados ainda não publicados');return r.json()})
 .then(render)
 .catch(()=>{const status=$('#marketSourceStatus');if(status)status.textContent='Aguardando primeira coleta automática';root.replaceChildren(node('p','market-empty','A primeira coleta automática ainda não foi publicada. Tente novamente mais tarde; os links de pesquisa continuam disponíveis.'))});
})();