(()=>{'use strict';
const $=s=>document.querySelector(s);
const clean=s=>String(s||'').trim().replace(/\s+/g,' ');
const enc=s=>encodeURIComponent(clean(s));
function investigate(raw){
 const q=clean(raw);if(!q)return;
 $('#resultsTitle').textContent=q;
 const links=[
  ['Google Trends · interesse no Brasil','https://trends.google.com/trends/explore?geo=BR&q='+enc(q)],
  ['Google Shopping · intenção de compra','https://www.google.com/search?tbm=shop&q='+enc(q)],
  ['TikTok · vídeos e demonstrações','https://www.tiktok.com/search?q='+enc(q)],
  ['Shopee · produtos e anúncios','https://shopee.com.br/search?keyword='+enc(q)],
  ['Pinterest · tendências e referências','https://trends.pinterest.com/?country=BR']
 ];
 $('#resultLinks').innerHTML=links.map(([label,url])=>'<a href="'+url+'" target="_blank" rel="noopener"><span>'+label+'</span><b>↗</b></a>').join('');
 $('#resultsModal').hidden=false;document.body.classList.add('modal-open');
}
$('#searchForm').addEventListener('submit',e=>{e.preventDefault();investigate($('#topicSearch').value)});
document.querySelectorAll('[data-query]').forEach(b=>b.addEventListener('click',()=>{const q=b.dataset.query;$('#topicSearch').value=q;investigate(q)}));
document.querySelectorAll('[data-investigate]').forEach(b=>b.addEventListener('click',()=>investigate(b.dataset.investigate)));
function close(){ $('#resultsModal').hidden=true;document.body.classList.remove('modal-open') }
$('#closeModal').addEventListener('click',close);
$('#resultsModal').addEventListener('click',e=>{if(e.target.id==='resultsModal')close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#resultsModal').hidden)close()});
const now=new Date();const month=new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(now);
const label=month.charAt(0).toUpperCase()+month.slice(1);
const market=document.querySelector('.market-strip>div:first-child b');if(market)market.textContent='Brasil · '+label;
})();