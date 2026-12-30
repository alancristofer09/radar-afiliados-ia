(()=>{'use strict';
const $=s=>document.querySelector(s);
const safeUrl=value=>{try{const u=new URL(value);return ['https:'].includes(u.protocol)?u.href:null}catch{return null}};
const fmtDate=value=>{if(!value)return 'Horário não informado';const d=new Date(value);return Number.isNaN(d.getTime())?'Horário não informado':new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(d)};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
function searchLink(label,url,cls){const a=el('a',cls,label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function renderTrends(data,history){
 const list=$('#liveTrends'),status=$('#feedStatus'),updated=$('#feedUpdated');
 list.replaceChildren();
 if(!data||!Array.isArray(data.trends)||!data.trends.length){
  status.classList.add('waiting');status.querySelector('span').textContent='Aguardando primeira coleta';
  list.append(el('div','feed-empty','O coletor ainda não publicou a primeira captura. O GitHub Actions fará a coleta automática; volte em alguns minutos.'));
  return;
 }
 status.classList.remove('waiting');status.querySelector('span').textContent='Feed atualizado';
 updated.textContent='Última coleta: '+fmtDate(data.captured_at)+' · '+data.count+' assuntos encontrados';
 const counts=new Map();
 const now=Date.now();
 const snapshots=history&&Array.isArray(history.snapshots)?history.snapshots:[];
 for(const snap of snapshots){
  const t=Date.parse(snap.captured_at||'');if(!Number.isFinite(t)||now-t>30*86400000)continue;
  const seen=new Set();
  (snap.trends||[]).forEach(item=>{const q=String(item.query||'').trim();const key=q.toLocaleLowerCase('pt-BR');if(!key||seen.has(key))return;seen.add(key);const old=counts.get(key)||{query:q,all:0,week:0};old.all++;if(now-t<=7*86400000)old.week++;counts.set(key,old)});
 }
 data.trends.forEach((item,index)=>{
  const q=String(item.query||'').trim();if(!q)return;
  const card=el('article','live-card');
  const top=el('div','live-card-top');top.append(el('span','live-chip','SINAL DETECTADO'));top.append(el('span','live-position','Feed Google · '+(index+1)));card.append(top);
  card.append(el('h3','',q));
  const meta=el('div','live-statline');if(item.traffic)meta.append(el('span','traffic-pill','Volume aprox. '+item.traffic));meta.append(el('span','trend-date',fmtDate(item.published)));card.append(meta);
  const key=q.toLocaleLowerCase('pt-BR'),c=counts.get(key);
  if(c&&c.week>1)card.append(el('p','repeat-note','Presente em '+c.week+' capturas nos últimos 7 dias'));
  const actions=el('div','live-actions');
  actions.append(searchLink('Ver no Trends ↗','https://trends.google.com/trends/explore?geo=BR&q='+encodeURIComponent(q),'trend-link'));
  actions.append(searchLink('Buscar produtos ↗','https://shopee.com.br/search?keyword='+encodeURIComponent(q),'product-link'));
  card.append(actions);
  const news=Array.isArray(item.news)?item.news:[];
  news.filter(n=>n&&n.title&&safeUrl(n.url)).slice(0,2).forEach(n=>card.append(searchLink('Notícia: '+n.title,safeUrl(n.url),'news-link')));
  list.append(card);
 });
 const recurring=$('#recurringTrends');recurring.replaceChildren();
 const ranked=[...counts.values()].filter(x=>x.all>1).sort((a,b)=>b.week-a.week||b.all-a.all).slice(0,6);
 if(!ranked.length){recurring.append(el('span','recurring-empty','Ainda não há repetições suficientes para destacar assuntos recorrentes. O histórico vai ganhar consistência com as próximas coletas.'));return}
 ranked.forEach(item=>{const row=el('div','recurring-row');row.append(el('b','',item.query));row.append(el('span','',item.week+' capturas · 7 dias'));recurring.append(row)});
}
async function load(){
 const bust='?v='+Date.now();
 try{
  const responses=await Promise.all([fetch('./data/google-trends-br.json'+bust,{cache:'no-store'}),fetch('./data/google-trends-history-br.json'+bust,{cache:'no-store'})]);
  if(!responses[0].ok)throw new Error('feed not ready');
  const data=await responses[0].json();let history={snapshots:[]};
  if(responses[1].ok)history=await responses[1].json();
  renderTrends(data,history);
 }catch(e){
  const status=$('#feedStatus');status.classList.add('waiting');status.querySelector('span').textContent='Coleta em preparação';
  const list=$('#liveTrends');list.replaceChildren(el('div','feed-empty','Ainda não recebemos a primeira coleta. O Radar está configurado para buscar os sinais automaticamente e manter um histórico de 30 dias.'));
 }
}
load();
})();