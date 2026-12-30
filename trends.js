(()=>{'use strict';
const root=document.querySelector('#productTrends');
if(!root)return;
const triggers=[
 {name:'Calor, verão e férias',kind:'SAZONAL · DEZ–FEV',state:'Janela sazonal atual',why:'Calor, praia, piscina e viagens criam necessidades imediatas e produtos fáceis de demonstrar.',need:'Refrescar · transportar · proteger · aproveitar o tempo livre',products:['Ventilador portátil','Garrafa térmica','Bolsa térmica','Capa à prova d’água para celular','Organizador de mala','Acessórios para piscina'],hook:'“3 coisas pequenas que salvam um dia de calor”',terms:'ventilador portátil, garrafa térmica, bolsa térmica, organizador de mala'},
 {name:'Volta às aulas e rotina',kind:'SAZONAL · JAN–FEV',state:'Temporada se aproximando',why:'A retomada de estudos e trabalho aumenta a busca por organização, praticidade e itens de uso diário.',need:'Organizar · economizar tempo · preparar a rotina',products:['Mochila e estojo organizador','Garrafa e copo térmico','Luminária de mesa','Organizador de cabos','Suporte para notebook','Etiquetadora portátil'],hook:'“Deixe sua rotina mais organizada gastando pouco”',terms:'mochila, estojo organizador, luminária de mesa, etiquetadora'},
 {name:'Casa prática e pequenos problemas',kind:'GATILHO · CONVENIÊNCIA',state:'Demanda de necessidade recorrente',why:'Produtos que resolvem uma irritação cotidiana têm demonstração visual clara: antes e depois, economia de espaço ou menos esforço.',need:'Resolver incômodo · ganhar espaço · facilitar limpeza',products:['Organizador de armário',' vedação para portas e janelas','Escova elétrica de limpeza','Mop compacto','Prateleira sem furar','Organizador de pia'],hook:'“Eu não sabia que precisava disso até testar”',terms:'organizador de armário, escova elétrica limpeza, mop, organizador de pia'},
 {name:'Economia e compra inteligente',kind:'GATILHO · CUSTO-BENEFÍCIO',state:'Sempre relevante',why:'A procura por alternativas acessíveis cresce quando o consumidor quer resolver algo sem gastar muito. O preço precisa ser comparado com qualidade e avaliações.',need:'Pagar menos · reutilizar · substituir algo caro',products:['Kit de potes herméticos','Acessórios multiuso','Luzes LED recarregáveis','Mini seladora de embalagens','Kit de ferramentas domésticas','Itens reutilizáveis'],hook:'“Será que esse achadinho realmente vale o preço?”',terms:'mini seladora, luz led recarregável, potes herméticos, kit ferramentas'},
 {name:'Pets dentro da rotina',kind:'GATILHO · CUIDADO',state:'Nicho recorrente',why:'Quem tem pet procura soluções para passeio, higiene, alimentação e enriquecimento. Vídeos de uso real ajudam a mostrar utilidade.',need:'Cuidar · entreter · transportar · limpar',products:['Bebedouro portátil para pets','Tapete coletor de areia','Escova removedora de pelos','Brinquedo interativo','Capa protetora para banco','Comedouro lento'],hook:'“Quem tem pet vai entender por que isso ajuda”',terms:'bebedouro portátil pet, escova tira pelos, brinquedo interativo cachorro, comedouro lento'},
 {name:'Beleza prática e autocuidado',kind:'GATILHO · TRANSFORMAÇÃO',state:'Conteúdo demonstrável',why:'Acessórios com resultado visual e uso simples rendem tutoriais curtos. Evitar promessas milagrosas e alegações sem prova.',need:'Arrumar · cuidar · simplificar · levar na bolsa',products:['Necessaire organizadora','Escova massageadora de couro cabeludo','Organizador de maquiagem','Faixa de skincare','Modelador sem calor','Espelho com iluminação'],hook:'“Um detalhe simples que facilita a rotina”',terms:'necessaire organizadora, organizador maquiagem, modelador sem calor, espelho led'},
 {name:'Viagem, passeio e organização',kind:'GATILHO · MOBILIDADE',state:'Férias e feriados',why:'A preparação para sair de casa favorece itens compactos, dobráveis e que evitam bagunça ou imprevistos.',need:'Ocupar menos espaço · transportar · proteger',products:['Organizador de mala','Frascos de viagem','Necessaire suspensa','Balança portátil de bagagem','Bolsa dobrável','Porta-documentos'],hook:'“Pequenos itens que deixam a mala mais inteligente”',terms:'organizador mala viagem, frascos viagem, necessaire suspensa, bolsa dobrável'}
];
const make=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const link=(label,url,cls)=>{const a=make('a',cls,label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
triggers.forEach((t,i)=>{
 const card=make('article','trigger-card');
 const top=make('div','trigger-top');top.append(make('span','trigger-kind',t.kind));top.append(make('span','trigger-state',t.state));card.append(top);
 card.append(make('h3','',t.name));card.append(make('p','trigger-why',t.why));
 card.append(make('div','trigger-need',t.need));
 card.append(make('h4','','Produtos para garimpar'));
 const list=make('div','trigger-products');t.products.forEach(p=>list.append(make('span','',p)));card.append(list);
 const hook=make('div','trigger-hook');hook.append(make('small','','GANCHO PARA VÍDEO'));hook.append(make('b','',t.hook));card.append(hook);
 const actions=make('div','trigger-actions');
 actions.append(link('Ver interesse no Google ↗','https://trends.google.com/trends/explore?geo=BR&cat=0&q='+encodeURIComponent(t.terms),'trend-link'));
 actions.append(link('Buscar no TikTok ↗','https://www.tiktok.com/search?q='+encodeURIComponent(t.terms.split(',')[0]),'social-link'));
 actions.append(link('Garimpar na Shopee ↗','https://shopee.com.br/search?keyword='+encodeURIComponent(t.products[0]),'product-link'));
 card.append(actions);root.append(card);
});
})();