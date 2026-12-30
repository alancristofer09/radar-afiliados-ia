(()=>{'use strict';
const $=s=>document.querySelector(s);
const safeUrl=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:null}catch{return null}};
const fmtDate=value=>{if(!value)return 'Horário não informado';const d=new Date(value);return Number.isNaN(d.getTime())?'Horário não informado':new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(d)};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
function searchLink(label,url,cls){const a=el('a',cls,label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
const productPatterns=[
 ['Casa e cozinha',/air fryer|fritadeira|panela|liquidificador|triturador|cafeteira|garrafa|copo térmico|pote|organizador|utensílio|cozinha|aspirador|limpeza|ventilador|umidificador|luminária|lâmpada|torneira|chuveiro|varal|mop|escova elétrica/i],
 ['Tecnologia e acessórios',/fone|headphone|bluetooth|carregador|power bank|suporte para celular|capinha|smartwatch|relógio inteligente|teclado|mouse|led|câmera|microfone|projetor|tablet|celular|acessório tech/i],
 ['Beleza e cuidados',/maquiagem|skincare|perfume|secador|chapinha|modelador|escova secadora|unha|cabelo|barbeador|depilador|hidratante|necessaire/i],
 ['Moda e acessórios',/bolsa|mochila|tênis|sapato|sandália|roupa|vestido|óculos|relógio|carteira|bijuteria|joia/i],
 ['Pets',/pet|cachorro|gato|ração|bebedouro|coleira|brinquedo para cão|arranhador/i],
 ['Fitness e lazer',/academia|fitness|musculação|garrafa esportiva| bicicleta|bike|camping|praia|piscina|malhação/i],
 ['Bebês e crianças',/bebê|infantil|brinquedo|mamadeira|carrinho de bebê|fralda|lancheira/i]
];
function trafficPoints(v){const n=parseInt(String(v||'').replace(/[^0-9]/g,''),10)||0;return n>=100000?25:n>=50000?22:n>=20000?19:n>=10000?16:n>=5000?13:n>=2000?10:n>=1000?8:n>=500?6:n>=200?4:n>=100?2:0}
function makeStats(history){
 const now=Date.now(),snaps=(history&&Array.isArray(history.snapshots)?history.snapshots:[]).filter(s=>{const t=Date.parse(s.captured_at||'');return Number.isFinite(t)&&now-t<=30*86400000});
 const map=new Map();
 for(const s of snaps){const t=Date.parse(s.captured_at);for(const item of (s.trends||[])){const q=String(item.query||'').trim(),k=q.toLocaleLowerCase('pt-BR');if(!k)continue;let v=map.get(k);if(!v){v={query:q,all:0,recent:0,previous:0};map.set(k,v)}v.all++;const age=(now-t)/86400000;if(age<=7)v.recent++;else if(age<=14)v.previous++}}
 return {map,snapshotCount:snaps.length};
}
function scoreCandidate(item,stats){
 const q=String(item.query||'').trim(),match=productPatterns.find(x=>x[1].test(q));if(!match)return null;
 const v=stats.map.get(q.toLocaleLowerCase('pt-BR'))||{all:0,recent:0,previous:0};
 const repeat=Math.min(35,v.all*2);
 const volume=trafficPoints(item.traffic);
 const score=Math.min(100,35+repeat+volume);
 let movement='Sem histórico suficiente',movementClass='flat';
 if(v.recent>=2&&v.previous===0){movement='Apareceu nesta semana';movementClass='up'}
 else if(v.recent>=2&&v.previous>0&&v.recent>v.previous*1.2){movement='Recorrência acelerando';movementClass='up'}
 else if(v.previous>=2&&v.recent<v.previous*.8){movement='Menos recorrente';movementClass='down'}
 else if(v.recent>=2){movement='Recorrência estável';movementClass='flat'}
 const confidence=v.all>=8?'Média':v.all>=3?'Inicial':'Baixa';
 return {...item,category:match[0],score,repeat:v.all,recent:v.recent,previous:v.previous,movement,movementClass,confidence};
}
function renderProducts(data,stats){
 const root=$('#productTrends');root.replaceChildren();
 const items=(data.trends||[]).map(x=>scoreCandidate(x,stats)).filter(Boolean).sort((a,b)=>b.score-a.score);
 if(!items.length){root.append(el('div','feed-empty','Nenhum assunto claramente ligado a produtos apareceu no feed atual. O Radar não vai inventar achadinhos: use as fontes sociais abaixo para encontrar sinais adicionais e volte a conferir na próxima coleta.'));return}
 items.slice(0,6).forEach((item,i)=>{
  const card=el('article','product-trend-card');
  const top=el('div','product-trend-top');top.append(el('span','product-category',item.category));top.append(el('span','product-rank','#'+(i+1)));card.append(top);
  card.append(el('h4','',item.query));
  const score=el('div','signal-score');score.append(el('strong','',String(item.score)));score.append(el('span','','/ 100 · índice de sinal'));card.append(score);
  const movement=el('span','movement '+item.movementClass,item.movement);card.append(movement);
  const details=el('p','product-evidence',(item.traffic?'Volume aprox. '+item.traffic+' · ':'')+item.repeat+' capturas em 30 dias · confiança '+item.confidence.toLowerCase()+'.');card.append(details);
  const actions=el('div','product-actions');actions.append(searchLink('Pesquisar na Shopee ↗','https://shopee.com.br/search?keyword='+encodeURIComponent(item.query),'product-link'));actions.append(searchLink('Ver interesse ↗','https://trends.google.com/trends/explore?geo=BR&q='+encodeURIComponent(item.query),'trend-link'));card.append(actions);
  root.append(card);
 });
}
function renderTrends(data,stats){
 const list=$('#liveTrends'),status=$('#feedStatus'),updated=$('#feedUpdated');list.replaceChildren();
 if(!data||!Array.isArray(data.trends)||!data.trends.length){status.classList.add('waiting');status.querySelector('span').textContent='Aguardando primeira coleta';list.append(el('div','feed-empty','O coletor ainda não publicou a primeira captura.'));return}
 status.classList.remove('waiting');status.querySelector('span').textContent='Feed atualizado';
 updated.textContent='Última coleta: '+fmtDate(data.captured_at)+' · '+data.count+' assuntos encontrados';
 data.trends.forEach((item,index)=>{
  const q=String(item.query||'').trim();if(!q)return;
  const card=el('article','live-card');const top=el('div','live-card-top');top.append(el('span','live-chip','SINAL DE BUSCA'));top.append(el('span','live-position','Google · '+(index+1)));card.append(top);card.append(el('h3','',q));
  const meta=el('div','live-statline');if(item.traffic)meta.append(el('span','traffic-pill','Volume aprox. '+item.traffic));meta.append(el('span','trend-date',fmtDate(item.published)));card.append(meta);
  const v=stats.map.get(q.toLocaleLowerCase('pt-BR'));if(v&&v.recent>1)card.append(el('p','repeat-note','Presente em '+v.recent+' capturas nos últimos 7 dias'));
  const actions=el('div','live-actions');actions.append(searchLink('Ver no Trends ↗','https://trends.google.com/trends/explore?geo=BR&q='+encodeURIComponent(q),'trend-link'));actions.append(searchLink('Buscar produtos ↗','https://shopee.com.br/search?keyword='+encodeURIComponent(q),'product-link'));card.append(actions);
  (Array.isArray(item.news)?item.news:[]).filter(n=>n&&n.title&&safeUrl(n.url)).slice(0,2).forEach(n=>card.append(searchLink('Notícia: '+n.title,safeUrl(n.url),'news-link')));
  list.append(card);
 });
 const recurring=$('#recurringTrends');recurring.replaceChildren();
 const ranked=[...stats.map.values()].filter(x=>x.all>1).sort((a,b)=>b.recent-a.recent||b.all-a.all).slice(0,6);
 if(!ranked.length){recurring.append(el('span','recurring-empty','O histórico ainda está sendo formado.'));return}
 ranked.forEach(item=>{const row=el('div','recurring-row');row.append(el('b','',item.query));row.append(el('span','',item.all+' capturas em 30 dias · '+item.recent+' nos últimos 7 dias'));recurring.append(row)});
}
async function load(){
 const bust='?v='+Date.now();
 try{
  const responses=await Promise.all([fetch('./data/google-trends-br.json'+bust,{cache:'no-store'}),fetch('./data/google-trends-history-br.json'+bust,{cache:'no-store'})]);
  if(!responses[0].ok)throw new Error('feed indisponível');
  const data=await responses[0].json();let history={snapshots:[]};if(responses[1].ok)history=await responses[1].json();
  const stats=makeStats(history);renderProducts(data,stats);renderTrends(data,stats);
 }catch(e){
  const status=$('#feedStatus');status.classList.add('waiting');status.querySelector('span').textContent='Coleta indisponível';
  $('#liveTrends').replaceChildren(el('div','feed-empty','Não foi possível carregar a última coleta. Consulte as fontes públicas enquanto o feed é atualizado.'));
  $('#productTrends').replaceChildren(el('div','feed-empty','Sem dados suficientes para classificar oportunidades neste momento.'));
 }
}
load();
})();