/* Tema "Campo e alimentação". Dados: dados/campo_*.csv (scripts/gerar_campo.py) e dados/feiras.json.
   Só totais: nunca nome de produtor, de imóvel, código do CAR nem posição de propriedade. */
(function(){
var V=document.getElementById('v-campo');if(!V)return;
var feito=0,MP=null,FE=null;
function $(i){return document.getElementById(i);}
function csv(f){return fetch('dados/'+f,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(f);return r.text();}).then(parseCSV);}
function js(f){return fetch('dados/'+f,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(f);return r.json();});}
/* prato: círculo inteiro = o que as famílias compram; fatia = produção */
function prato(b){var p=Math.min(+b.producao_sobre_compra_pct,100),a=p/100*2*Math.PI,s='<circle cx="50" cy="50" r="47" fill="none" stroke="#fdf4e0" stroke-width="2.5"/><circle cx="50" cy="50" r="37" fill="#fdf4e0" opacity=".14"/>';
 if(p>=100)s+='<circle cx="50" cy="50" r="37" fill="#ffd27a"/>';
 else if(p>0)s+='<path d="M50 50V13A37 37 0 '+(p>50?1:0)+' 1 '+(50+37*Math.sin(a)).toFixed(2)+' '+(50-37*Math.cos(a)).toFixed(2)+'Z" fill="#ffd27a"/>';
 return '<figure class="cppr"><svg viewBox="0 0 100 100" aria-hidden="true">'+s+'</svg><figcaption>'+b.alimento+'<small>'+rot(b)+'</small></figcaption></figure>';}
function rot(b){var p=+b.producao_sobre_compra_pct;return p===0?'0%':p>105?'mais que o total':p>=95?'quase igual':nf(p,0)+'%';}
function barras(id,L,cab,fim){$(id).innerHTML=L.map(function(l){return '<div class="cpb"><span>'+l[0]+'</span><span class="t'+(fim?' sf':'')+'"><i style="width:'+Math.min(l[1],100).toFixed(1)+'%"></i></span><em>'+l[2]+'</em></div>';}).join('');}
function desenhar(B,PR,DT,CA,AG,AQ){
 $('cpPratos').innerHTML=B.map(prato).join('');
 barras('cpBal',B.map(function(b){return [b.alimento,+b.producao_sobre_compra_pct,nf(+b.producao_t,0)+' de '+nf(+b.compra_estimada_t,0)+' t'];}));
 $('cpBal').insertAdjacentHTML('afterbegin','<p class="sub" style="margin:0 0 10px">Barra cheia: o município produz tanto quanto as famílias compram, ou mais. À direita, toneladas produzidas e compradas por ano</p>');
 TABLES.cpBal=function(){return tableHTML(['Alimento','Produção em 2025 (t)','Compra por pessoa (kg por ano)','Compra estimada das famílias (t)','Produção sobre a compra (%)'],B.map(function(b){return [b.alimento,nf(+b.producao_t,0),nf(+b.compra_kg_pessoa_ano,1),nf(+b.compra_estimada_t,0),nf(+b.producao_sobre_compra_pct,0)];}));};
 /* valor em 2025 */
 var U=PR.filter(function(r){return r.ano==='2025'&&+r.valor_mil_reais>0;}).sort(function(a,b){return b.valor_mil_reais-a.valor_mil_reais;}),mx=+U[0].valor_mil_reais;
 var G=U.slice(0,11),o=U.slice(11).reduce(function(s,r){return s+ +r.valor_mil_reais;},0);
 barras('cpVal',G.map(function(r){return [r.produto,r.valor_mil_reais/mx*100,nf(+r.valor_mil_reais,0)];}).concat([['Outros '+(U.length-11),o/mx*100,nf(o,0)]]),0,1);
 TABLES.cpVal=function(){return tableHTML(['Produto','Quantidade','Unidade','Valor (mil R$)'],U.map(function(r){return [r.produto,nf(+r.quantidade,0),r.unidade,nf(+r.valor_mil_reais,0)];}));};
 /* séries */
 $('cpSer').innerHTML=[['Batata-inglesa','Batata','toneladas'],['Tomate','Tomate','toneladas'],['Feijão','Feijão','toneladas'],['Leite','Leite','mil litros']].map(function(s){
  var L=PR.filter(function(r){return r.produto===s[0];}),m=Math.max.apply(null,L.map(function(r){return +r.quantidade;}));
  return '<div><h4>'+s[1]+'</h4><span class="sub">'+s[2]+'</span><svg viewBox="-12 0 294 150" role="img" aria-label="'+s[1]+', '+s[2]+': '+L.map(function(r){return r.ano+', '+nf(+r.quantidade,0);}).join('; ')+'">'+L.map(function(r,i){var q=+r.quantidade,h=q/m*100;
   return '<rect x="'+(i*30+2)+'" y="'+(125-h).toFixed(1)+'" width="26" height="'+Math.max(h,1.5).toFixed(1)+'"><title>'+r.ano+': '+nf(q,0)+' '+s[2]+'</title></rect>'+(i===0||i===8||q===m?'<text x="'+(i*30+15)+'" y="'+(119-h).toFixed(1)+'" text-anchor="middle">'+nf(q,0)+'</text>':'')+(i===0||i===8?'<text x="'+(i*30+15)+'" y="145" text-anchor="middle">'+r.ano+'</text>':'');}).join('')+'</svg></div>';}).join('');
 /* Censo Agropecuário */
 function ag(v,c){return AG.filter(function(r){return r.variavel.indexOf(v)===0&&r.categoria.indexOf(c)===0;}).reduce(function(s,r){return s+ +r.valor;},0);}
 var N='Número de estabelecimentos',A='Área dos';
 barras100('cpFam',[['Agricultura familiar','b-verde'],['Outros','b-cinza']],[{nome:'Estabelecimentos',v:[ag(N,'Agricultura familiar - sim'),ag(N,'Agricultura familiar - não')]},{nome:'Área',v:[ag(A,'Agricultura familiar - sim'),ag(A,'Agricultura familiar - não')]}],'Censo Agropecuário 2017');
 barras100('cpUso',[['Lavouras','b-barro'],['Pasto','b-ocre'],['Mata','b-verde'],['Eucalipto e outras florestas plantadas','b-roxo'],['Outros usos','b-cinza']],[{nome:'Área das propriedades',v:[ag(A,'Lavouras'),ag(A,'Pastagens'),ag(A,'Matas ou florestas - matas'),ag(A,'Matas ou florestas - florestas'),ag(A,'Sistemas')+ag(A,'Lâmina')]}],'Área em 2017');
 /* distritos */
 var by={};DT.forEach(function(d){by[d.distrito]=d;});
 var C=[[400,'#1f5a44','#fff'],[100,'#4f9077','#fff'],[40,'#93bfa9','#1c1b19'],[5,'#cfe0d2','#1c1b19'],[0,'#e9e3d6','#1c1b19']];
 function cor(d){var n=d.cadastros==='<5'?1:+d.cadastros;return C.filter(function(c){return n>=c[0];})[0];}
 var s=$('cpDist');s.setAttribute('viewBox','-10 -10 '+(AQ.W+20)+' '+(AQ.H+20));
 s.innerHTML=AQ.dist.map(function(q){return '<path d="'+q.path+'" fill="'+cor(by[q.n])[1]+'"><title>'+q.n+': '+by[q.n].cadastros+'</title></path>';}).join('')+AQ.dist.map(function(q){return '<text x="'+q.x+'" y="'+(q.y+10)+'" fill="'+cor(by[q.n])[2]+'">'+by[q.n].cadastros.replace('<','&lt;')+'</text>';}).join('');
 function pc(x){return x===''?'poucos dados':x+'%';}
 $('cpDt').innerHTML=DT.map(function(d){var t=d.distrito.indexOf('(')>0,z=d.cadastros==='0';return '<tr'+(t?' style="font-weight:600"':'')+'><td>'+d.distrito+'</td><td>'+(d.cadastros==='<5'?'menos de 5':z?'nenhum':nf(+d.cadastros,0))+'</td><td>'+(z?'':pc(d.esgoto_em_curso_dagua_pct))+'</td><td>'+(z?'':pc(d.agua_superficial_pct))+'</td></tr>';}).join('');
 /* CAR */
 function ca(x){return CA.filter(function(r){return r.item.indexOf(x)===0;})[0];}
 var a=+ca('Situação do cadastro: aguardando').imoveis,e=+ca('Situação do cadastro: em').imoveis,k=+ca('Situação do cadastro: analisado').imoveis,t=a+e+k;
 barras('cpCar',[['Aguardando análise',a/t*100,nf(a,0)+' imóveis'],['Em análise',e/t*100,nf(e,0)+' imóveis'],['Analisado, com pendência',k/t*100,nf(k,0)+' imóveis']]);
 function par(x){return [ca(x+' a recompor: até 4'),ca(x+' a recompor: mais')];}
 var ap=par('APP'),rl=par('Reserva legal');
 barras100('cpRec',[['Até 80 hectares','b-verde'],['Mais de 80 hectares','b-barro']],[{nome:'APP: imóveis',v:[+ap[0].imoveis,+ap[1].imoveis]},{nome:'APP: hectares',v:[+ap[0].hectares,+ap[1].hectares]},{nome:'Reserva legal: imóveis',v:[+rl[0].imoveis,+rl[1].imoveis],forte:0},{nome:'Reserva legal: hectares',v:[+rl[0].hectares,+rl[1].hectares]}],'Medida');
}
/* feiras: da terça ao domingo, com aviso de "Hoje" pela hora de Ouro Preto */
function feiras(d){FE=d.features;var p={};try{new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',weekday:'short',hour:'numeric',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});}catch(e){}
 var h=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday);
 $('cpFl').innerHTML=FE.map(function(f,i){var q=f.properties,c=f.geometry.coordinates;return '<li><span class="d">'+q.dia.replace('-feira','')+(q.dow===h&&+p.hour<q.fim?'<br><small>Hoje</small>':'')+'</span><div><h4>'+(i+1)+'. '+q.nome+'</h4><p><b>'+q.horario+'</b> · '+(q.bairro==='Cachoeira do Campo'?'distrito':'bairro '+q.bairro)+'</p><p>'+q.local+'</p><a class="linkbtn lk" href="https://www.google.com/maps/search/?api=1&query='+c[1]+','+c[0]+'" target="_blank" rel="noopener">Como chegar</a></div></li>';}).join('');}
function carregar(u){return new Promise(function(ok,no){var c=/css$/.test(u),e=document.createElement(c?'link':'script');if(c){e.rel='stylesheet';e.href=u;}else e.src=u;e.onload=ok;e.onerror=no;document.head.appendChild(e);});}
function mapa(){if(!FE)return;if(MP){MP.invalidateSize();return;}
 (window.L&&L.map?Promise.resolve():Promise.all([carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'),carregar('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js')])).then(function(){if(MP)return;
 MP=L.map('cpMapa',{scrollWheelZoom:false});
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,className:'tp-osm',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(MP);
 var B=[];FE.forEach(function(f,i){var c=f.geometry.coordinates,q=f.properties;if(q.bairro!=='Cachoeira do Campo')B.push([c[1],c[0]]); // abre na Sede
  L.marker([c[1],c[0]],{icon:L.divIcon({className:'cp-pin',html:String(i+1),iconSize:[30,30]}),title:q.nome,alt:q.nome}).addTo(MP).bindPopup('<b>'+q.nome+'</b><br>'+q.dia+', '+q.horario+'<br>'+q.local);});
 MP.fitBounds(B,{padding:[45,45]});}).catch(function(){$('cpMapa').innerHTML='<p class="sub" style="padding:16px">O mapa não carregou. Use os links "Como chegar".</p>';});}
function ver(){if(feito||!V.classList.contains('on'))return;feito=1;
 Promise.all([csv('campo_balanco.csv'),csv('campo_producao.csv'),csv('campo_distritos.csv'),csv('campo_car.csv'),csv('campo_censo_agro_2017.csv'),js('arqueologia.json'),js('feiras.json')]).then(function(d){desenhar.apply(null,d);feiras(d[6]);if(!$('cp-feiras').hidden)mapa();})
 .catch(function(e){console.error(e);feito=0;$('cpBal').innerHTML='<p class="sub">Não foi possível carregar agora. Tente recarregar a página.</p>';});}
$('cp-feiras').addEventListener('parte',function(){setTimeout(mapa,30);});
new MutationObserver(ver).observe(V,{attributes:true,attributeFilter:['class']});ver();
})();
