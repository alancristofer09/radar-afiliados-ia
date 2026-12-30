(()=>{'use strict';
const root=document.querySelector('#productRankingGrid');if(!root)return;
const $=s=>document.querySelector(s);
const clean=s=>String(s||'').trim();
const enc=s=>encodeURIComponent(clean(s));
const products={
 shopee:[
  {name:'Mini seladora de embalagens',category:'Cozinha',score:87,cluster:'cozinha',why:'Resolve um problema cotidiano fácil de reconhecer e rende uma demonstração direta em poucos segundos.',reasons:['Compra por impulso','Uso simples','Demonstração visual'],watch:'Verifique avaliações sobre vedação, durabilidade e compatibilidade com embalagens.'},
  {name:'Organizador de gaveta',category:'Casa e organização',score:86,cluster:'organizacao',why:'O antes e depois deixa o benefício evidente; costuma ser fácil comparar tamanhos e modelos.',reasons:['Utilidade clara','Antes e depois','Preço acessível'],watch:'Confira medidas reais, material e se o conjunto corresponde às fotos.'},
  {name:'Suporte articulado para celular',category:'Acessórios tech',score:84,cluster:'celular',why:'Mostra uma solução prática para chamadas, vídeos e uso diário sem exigir explicação longa.',reasons:['Uso diário','Pequeno e demonstrável','Vários contextos'],watch:'Confira compatibilidade, estabilidade e avaliações do modelo exato.'},
  {name:'Mini ventilador portátil',category:'Verão e mobilidade',score:83,cluster:'ventilacao',why:'A necessidade é fácil de entender em dias quentes e o funcionamento pode ser mostrado em vídeo.',reasons:['Necessidade imediata','Demonstração rápida','Sazonal'],watch:'Compare autonomia, potência informada e avaliações; não prometa desempenho sem teste.'},
  {name:'Escova removedora de pelos',category:'Pets e limpeza',score:82,cluster:'pets',why:'O resultado pode aparecer visualmente e conversa com um problema recorrente de quem tem pets.',reasons:['Problema reconhecível','Resultado visual','Público recorrente'],watch:'Veja se funciona no tipo de tecido anunciado e evite prometer remoção total.'},
  {name:'Organizador de mala',category:'Viagem',score:81,cluster:'viagem',why:'A organização da bagagem rende comparações visuais e tem utilidade clara em viagens.',reasons:['Transformação visual','Compacto','Uso sazonal e recorrente'],watch:'Confira dimensões, quantidade de peças e material do kit.'},
  {name:'Garrafa térmica compacta',category:'Rotina e mobilidade',score:80,cluster:'viagem',why:'Produto de uso cotidiano, fácil de mostrar e com apelo para trabalho, estudo e passeio.',reasons:['Uso frequente','Fácil de demonstrar','Presenteável'],watch:'Não prometa horas de conservação sem especificação e teste confiáveis.'},
  {name:'Escorredor retrátil',category:'Cozinha',score:79,cluster:'cozinha',why:'A característica dobrável cria um benefício visual rápido: guardar ocupando menos espaço.',reasons:['Economia de espaço','Demonstração simples','Utilidade doméstica'],watch:'Confira medidas aberto e fechado e a resistência do material.'},
  {name:'Luz LED recarregável',category:'Casa e tech',score:78,cluster:'celular',why:'A instalação e a iluminação podem ser mostradas em um vídeo curto com resultado imediato.',reasons:['Antes e depois','Uso prático','Visual chamativo'],watch:'Confira forma de recarga, autonomia e modo de fixação.'},
  {name:'Necessaire organizadora',category:'Beleza e viagem',score:77,cluster:'beleza',why:'Permite mostrar como pequenos itens ficam organizados e é simples de comparar por tamanho.',reasons:['Organização visual','Leve','Vários usos'],watch:'Confira dimensões, divisórias e qualidade do zíper.'}
 ],
 viral:[
  {name:'Organizador de gaveta com antes e depois',category:'Transformação · Casa',score:91,cluster:'organizacao',why:'O contraste entre bagunça e organização prende a atenção e entrega uma transformação fácil de entender.',reasons:['Antes e depois','Satisfação visual','Compartilhável'],watch:'O vídeo precisa mostrar uma transformação real, sem exagerar o espaço ganho.'},
  {name:'Escova elétrica de limpeza',category:'Demonstração · Limpeza',score:90,cluster:'limpeza',why:'A sujeira saindo e a comparação entre áreas limpas e sujas criam curiosidade e retenção visual.',reasons:['Satisfying','Resultado visível','Curiosidade'],watch:'Não simule sujeira ou resultado; confirme resistência e uso recomendado.'},
  {name:'Brinquedo interativo para pets',category:'Reação · Pets',score:89,cluster:'pets',why:'Reações espontâneas de animais geram identificação, humor e vontade de compartilhar.',reasons:['Reação espontânea','Humor','Compartilhamento'],watch:'O animal deve interagir naturalmente e com segurança; não force reações.'},
  {name:'Modelador de cabelo sem calor',category:'Transformação · Beleza',score:88,cluster:'beleza',why:'O resultado visual e a passagem do antes para depois funcionam bem em vídeos curtos.',reasons:['Transformação','Curiosidade','Tutorial curto'],watch:'Mostre resultado real e não prometa efeito igual para todos os tipos de cabelo.'},
  {name:'Mini seladora de embalagens',category:'Truque · Cozinha',score:87,cluster:'cozinha',why:'O funcionamento é inesperado para parte do público e pode ser explicado com uma única demonstração.',reasons:['Truque visual','Surpresa','Fácil de entender'],watch:'Demonstre apenas embalagens compatíveis e uso seguro.'},
  {name:'Luminária para setup',category:'Estética · Tecnologia',score:86,cluster:'celular',why:'Uma mudança de iluminação transforma visualmente a mesa e rende conteúdo de setup.',reasons:['Setup makeover','Apelo visual','Identificação'],watch:'Mostre a iluminação real do produto e evite efeitos que escondam o resultado.'},
  {name:'Kit organizador de mala',category:'Hack · Viagem',score:85,cluster:'viagem',why:'O desafio de fazer tudo caber gera curiosidade e permite uma sequência visual satisfatória.',reasons:['Como cabe tudo?','Demonstração','Utilidade'],watch:'Compare a mesma quantidade de itens e mostre o tamanho real do kit.'},
  {name:'Suporte multiângulo para celular',category:'Demonstração · Tech',score:84,cluster:'celular',why:'Ângulos e usos diferentes podem ser mostrados em cortes rápidos, com apelo para criadores e rotina.',reasons:['Vários usos','Demonstração rápida','Identificação'],watch:'Confira estabilidade e compatibilidade com o aparelho.'},
  {name:'Removedor de pelos reutilizável',category:'Satisfying · Casa e pets',score:83,cluster:'limpeza',why:'A remoção visível de pelos em tecido cria um resultado imediato que dá vontade de assistir.',reasons:['Resultado imediato','Satisfying','Problema comum'],watch:'Teste em tecido adequado e mostre o resultado sem cortes enganosos.'},
  {name:'Potes herméticos empilháveis',category:'Organização · Cozinha',score:82,cluster:'cozinha',why:'Encher, empilhar e organizar a despensa rende imagens satisfatórias e inspira compartilhamento.',reasons:['Restock','Organização','Visual satisfatório'],watch:'Confira capacidade, vedação e material; não assuma que todos são herméticos.'}
 ]
};
let mode='shopee',signals=[];
const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const link=(label,url,cls)=>{const a=node('a',cls,label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
function render(){
 const rows=products[mode].map(p=>{
  const c=signals.find(x=>x.id===p.cluster);
  const google=c?.google?.count||0,youtube=c?.youtube?.count_14d||0;
  const observed=google>0||youtube>0;
  const bonus=observed?Math.min(8,Math.round((c?.signal_score||0)*.08)):0;
  return {...p,score:Math.min(99,p.score+bonus),google,youtube,observed,signalLabel:observed?'Sinais públicos complementares encontrados':'Sem sinal público suficiente nesta coleta'};
 }).sort((a,b)=>b.score-a.score);
 root.replaceChildren();
 rows.forEach((p,i)=>{
  const card=node('article','ranking-card');
  const top=node('div','ranking-card-top');top.append(node('span','ranking-position','#'+String(i+1).padStart(2,'0')));const score=node('div','ranking-score');score.append(document.createTextNode(String(p.score)+' '));score.append(node('small','','/ 100 · prioridade'));top.append(score);card.append(top);
  card.append(node('div','ranking-category',p.category));card.append(node('h3','',p.name));card.append(node('p','ranking-why',p.why));
  const reasons=node('div','ranking-reasons');p.reasons.forEach(r=>reasons.append(node('span','',r)));card.append(reasons);
  const signal=node('p','ranking-signal'+(p.observed?' has-signal':''),p.signalLabel+(p.observed?' · Google: '+p.google+' correspondência(s); YouTube: '+p.youtube+' vídeo(s).':''));card.append(signal);
  card.append(node('p','ranking-watch','Atenção: '+p.watch));
  const actions=node('div','ranking-actions');
  actions.append(link('Buscar na Shopee ↗','https://shopee.com.br/search?keyword='+enc(p.name),''));
  actions.append(link('Ver vídeos ↗','https://www.tiktok.com/search?q='+enc(p.name),'social'));
  actions.append(link('Pesquisar no Google ↗','https://trends.google.com/trends/explore?geo=BR&q='+enc(p.name),''));
  card.append(actions);root.append(card);
 });
 const explainer=$('#rankingExplainer');
 if(explainer)explainer.textContent=mode==='shopee'?'Prioridade para itens de compra fácil: preço acessível a confirmar no anúncio, utilidade clara e demonstração rápida. A nota combina critérios editoriais e, quando existem, sinais públicos complementares.':'Prioridade para produtos que rendem curiosidade, surpresa, transformação, humor, identificação ou compartilhamento. Aqui, preço não limita a seleção; a nota é editorial e não prevê visualizações.';
 document.querySelectorAll('[data-ranking-mode]').forEach(b=>{const active=b.dataset.rankingMode===mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
}
document.querySelectorAll('[data-ranking-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.rankingMode;render()}));
fetch('./data/market-signals-br.json',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(d=>{
 signals=d.clusters||[];
 const stamp=$('#rankingUpdated');if(stamp)stamp.textContent='Sinais coletados: '+new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(new Date(d.captured_at));
 render();
}).catch(()=>{const stamp=$('#rankingUpdated');if(stamp)stamp.textContent='Aguardando sinais públicos';render()});
})();