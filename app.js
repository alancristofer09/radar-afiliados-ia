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

// Estúdio de publicação: gera rascunhos locais a partir do que o usuário fornece.
let selectedPlatform='instagram',photoUrl='';
const platformInfo={
 instagram:{name:'Instagram',url:'https://www.instagram.com/',tags:'#Achadinhos #DicasDeCompra #OfertaDoDia'},
 tiktok:{name:'TikTok',url:'https://www.tiktok.com/upload',tags:'#Achadinhos #TikTokMeFezComprar #DicaDeProduto'},
 shopee:{name:'Shopee Vídeo',url:'https://shopee.com.br/',tags:'#Shopee #AchadinhosShopee #Oferta'},
 pinterest:{name:'Pinterest',url:'https://www.pinterest.com/pin-creation-tool/',tags:'#Achadinhos #IdeiasDeCompra #Dicas'},
 facebook:{name:'Facebook',url:'https://www.facebook.com/',tags:'#Achadinhos #Dicas #Compartilhe'},
 youtube:{name:'YouTube Shorts',url:'https://www.youtube.com/upload',tags:'#Shorts #Achadinhos #Dicas'}
};
document.querySelectorAll('.platform-option').forEach(btn=>btn.addEventListener('click',()=>{
 selectedPlatform=btn.dataset.platform;
 document.querySelectorAll('.platform-option').forEach(b=>{const active=b===btn;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))});
}));
function inferName(prompt){
 const rules=[/(?:produto|item)\s*[:—-]\s*([^\n.!?]{3,75})/i,/(?:mostrando|demonstrando|apresentando)\s+(?:o|a|um|uma)\s+([^\n,.!?]{3,65})/i];
 for(const re of rules){const m=prompt.match(re);if(m)return clean(m[1]).replace(/\s+(?:sendo utilizado|em uso).*$/i,'')}
 return '';
}
function safeLink(raw){try{const u=new URL(raw);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}}
function makeDraft(){
 const link=safeLink($('#affiliateLink').value),prompt=clean($('#videoPrompt').value),name=clean($('#productName').value)||inferName(prompt)||'esse achadinho';
 if(!link){alert('Cole um link válido do produto antes de preparar a publicação.');return}
 if(!prompt){alert('Cole o prompt do vídeo para o Radar aproveitar as informações disponíveis.');return}
 const p=platformInfo[selectedPlatform],isShopee=selectedPlatform==='shopee';
 const title=isShopee?'Olha esse achadinho que cabe no dia a dia 👀':'Você já tinha visto isso? 👀';
 const script=isShopee?'0–3s: Mostre o produto em uso, sem enrolação.\n3–10s: Demonstre o benefício mais visível com um exemplo real.\n10–15s: Mostre o detalhe que ajuda a decidir e convide a conferir preço, avaliações e frete no anúncio.':'0–2s: Abra com a imagem mais surpreendente ou com o resultado final.\n2–7s: Mostre o produto resolvendo a situação em uma demonstração visual.\n7–12s: Revele o detalhe inesperado ou a transformação.\n12–15s: Termine com uma pergunta curta que incentive comentários e compartilhamentos.';
 let caption='';
 if(selectedPlatform==='instagram')caption='Sabe aquele produto que chama atenção pela praticidade? 👀\n\nConheça '+name+'. Confira as informações, fotos e condições direto no anúncio.\n\n🔗 Acesse pelo link: '+link;
 if(selectedPlatform==='tiktok')caption='Achei esse produto e vim mostrar pra vocês 👀\n\n'+name+' — veja os detalhes no anúncio e confira se faz sentido pra você.\n\nLink do produto: '+link;
 if(selectedPlatform==='shopee')caption=name+'\n\nConfira os detalhes, fotos, preço e avaliações diretamente no anúncio.\nProduto: '+link;
 if(selectedPlatform==='pinterest')caption=name+' | Ideia de achadinho para conhecer. Veja as fotos, detalhes e disponibilidade no anúncio: '+link;
 if(selectedPlatform==='facebook')caption='Olha isso! 👀\n\n'+name+'. Você usaria? Envie para alguém que precisa ver.\n\nConfira os detalhes: '+link;
 if(selectedPlatform==='youtube')caption=name+' em poucos segundos! 👀\n\nO que você achou? Comente e compartilhe com alguém que gostaria de ver.\n\nDetalhes do produto: '+link;
 const tags=p.tags;
 $('#outputPlatform').textContent=p.name+' · '+(isShopee?'foco em compra fácil':'foco em alcance e compartilhamento');
 $('#outScript').value=script;
 $('#outTitle').value=title;
 $('#outCaption').value=caption;
 $('#outHashtags').value=tags;
 $('#outVideo').value=prompt;
 $('#openPlatform').href=p.url;$('#openPlatform').textContent='Abrir '+p.name+' ↗';
 $('#studioOutput').hidden=false;
 $('#studioOutput').scrollIntoView({behavior:'smooth',block:'start'});
}
$('#generatePost').addEventListener('click',makeDraft);
document.querySelectorAll('.copy-field').forEach(btn=>btn.addEventListener('click',async()=>{
 const el=$('#'+btn.dataset.copy);try{await navigator.clipboard.writeText(el.value);const old=btn.textContent;btn.textContent='Copiado!';setTimeout(()=>btn.textContent=old,1400)}catch{el.select();document.execCommand('copy')}
}));
$('#copyAll').addEventListener('click',async()=>{
 const text='ROTEIRO CURTO\n'+$('#outScript').value+'\n\nTÍTULO\n'+$('#outTitle').value+'\n\nLEGENDA\n'+$('#outCaption').value+'\n\nHASHTAGS\n'+$('#outHashtags').value+'\n\nPROMPT DE VÍDEO\n'+$('#outVideo').value;
 try{await navigator.clipboard.writeText(text);$('#copyAll').textContent='Tudo copiado!';setTimeout(()=>$('#copyAll').textContent='Copiar conteúdo completo',1500)}catch{alert('Não foi possível copiar automaticamente neste navegador.')}
});
$('#productPhoto').addEventListener('change',e=>{
 const file=e.target.files&&e.target.files[0];if(!file)return;
 if(!file.type.startsWith('image/')){alert('Selecione um arquivo de imagem.');e.target.value='';return}
 if(photoUrl)URL.revokeObjectURL(photoUrl);photoUrl=URL.createObjectURL(file);
 $('#photoPreviewImg').src=photoUrl;$('#photoPreview').hidden=false;
});
$('#removePhoto').addEventListener('click',()=>{if(photoUrl)URL.revokeObjectURL(photoUrl);photoUrl='';$('#productPhoto').value='';$('#photoPreviewImg').removeAttribute('src');$('#photoPreview').hidden=true});
})();