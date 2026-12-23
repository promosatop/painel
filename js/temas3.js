/* Abas População e Renda, educação e saúde. Usa funções de painel.js (hbar, tableHTML, TABLES, showTip, hideTip, nf, parseCSV). */
(function(){
var L3=['Ouro Preto','Mariana','Itabirito','Minas Gerais'];
function n1(v,d){return nf(+v,d==null?1:d);}
function bars(id,by,ind,fmt,places){var r=by[ind];if(!r)return;
 var it=(places||L3).filter(function(l){return r[l]!=='';}).map(function(l){return {label:l,v:+r[l],color:l==='Ouro Preto'?'--s1':'--axis'};});
 hbar(id,{items:it,fmt:fmt,tip:function(d){return '<b>'+d.label+'</b><br>'+ind+': <b>'+fmt(d)+'</b> ('+r.ano+')';}});}
function idade(T){var host=document.getElementById('cPopIdade');if(!host)return;
 var g=T.map(function(r){return r.grupo_idade;}),op=T.map(function(r){return +r['Ouro Preto'];}),mg=T.map(function(r){return +r['Minas Gerais'];});
 var so=op.reduce(function(a,b){return a+b;},0),sm=mg.reduce(function(a,b){return a+b;},0);
 // agrupa 80+ para leitura
 var G=[],O=[],M=[];g.forEach(function(x,i){if(i<16){G.push(x.replace(' a ','–'));O.push(op[i]);M.push(mg[i]);}else{O[16]=(O[16]||0)+op[i];M[16]=(M[16]||0)+mg[i];}});G.push('80+');
 var po=O.map(function(v){return v/so*100;}),pm=M.map(function(v){return v/sm*100;});
 function draw(){host.innerHTML='';var W=Math.max(host.clientWidth,260),bh=13,gap=4,l=52,r=48,H=8+G.length*(bh+gap);
  var mx=Math.max.apply(null,po.concat(pm)),X=function(v){return v/mx*(W-l-r);};
  var ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('role','img');svg.setAttribute('aria-label','Moradores de Ouro Preto por faixa de idade em 2022, comparados a Minas Gerais');host.appendChild(svg);
  function e(t,a){var x=document.createElementNS(ns,t);for(var k in a)x.setAttribute(k,a[k]);svg.appendChild(x);return x;}
  var c=css;
  for(var i=G.length-1,k=0;i>=0;i--,k++){var y=4+k*(bh+gap);
   e('text',{x:l-8,y:y+bh-2,'text-anchor':'end','font-size':11.5,fill:c('--text-secondary')}).textContent=G[i];
   e('rect',{x:l,y:y,width:Math.max(X(po[i]),1),height:bh,rx:2,fill:c('--s1')});
   e('line',{x1:l+X(pm[i]),x2:l+X(pm[i]),y1:y-1,y2:y+bh+1,stroke:c('--text-primary'),'stroke-width':2});
   e('text',{x:l+Math.max(X(po[i]),X(pm[i]))+6,y:y+bh-2,'font-size':11.5,fill:c('--text-primary'),'font-variant-numeric':'tabular-nums'}).textContent=nf(po[i],1)+'%';
   (function(i,y){var h=e('rect',{x:0,y:y-gap/2,width:W,height:bh+gap,fill:'transparent'});
    h.addEventListener('mousemove',function(ev){showTip('<b>'+G[i]+' anos</b><br>Ouro Preto: <b>'+nf(O[i],0)+'</b> pessoas ('+nf(po[i],1)+'%)<br>Minas Gerais: '+nf(pm[i],1)+'%',ev,host);});
    h.addEventListener('mouseleave',hideTip);})(i,y);}
 }
 var lw=-1;function maybe(){var w=host.clientWidth;if(w>0&&w!==lw){lw=w;draw();}}
 if(window.ResizeObserver)new ResizeObserver(maybe).observe(host);else window.addEventListener('resize',maybe);maybe();
 TABLES['cPopIdade']=function(){return tableHTML(['Faixa de idade','Ouro Preto','Mariana','Itabirito','Minas Gerais'],T.map(function(r){return [r.grupo_idade+' anos',nf(+r['Ouro Preto'],0),nf(+r['Mariana'],0),nf(+r['Itabirito'],0),nf(+r['Minas Gerais'],0)];}));};
}
function lum(c){var m=c.match(/\d+(\.\d+)?/g);if(!m)return 1;var v=m.slice(0,3).map(function(x){x=x/255;return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4);});return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2];}
function fixInk(box){[].forEach.call(box.querySelectorAll('.cor-bar span'),function(sp){var L=lum(getComputedStyle(sp).backgroundColor);sp.style.color=(1.05/(L+0.05))>=3.2?'#fff':'#1c1b19';});}
document.addEventListener('click',function(e){if(e.target.closest('#themeBtn,.theme-toggle,[data-theme-toggle],button'))setTimeout(function(){var b=document.getElementById('popCor');if(b)fixInk(b);},60);});
function cor(T){var box=document.getElementById('popCor');if(!box)return;
 var K=[['branca','Branca','--cor-b'],['preta','Preta','--cor-p'],['parda','Parda','--cor-d'],['outra','Amarela ou indígena','--cor-o']];
 var rows=T.filter(function(r){return r.ano==='2022';});
 box.innerHTML='<div class="cor-leg">'+K.map(function(k){return '<span><i style="background:var('+k[2]+')"></i>'+k[1]+'</span>';}).join('')+'</div>'+rows.map(function(r){var t=+r.total,v={branca:+r.branca,preta:+r.preta,parda:+r.parda,outra:+r.amarela+ +r.indigena};
  return '<div class="cor-row"><div class="cor-lab">'+r.local+'</div><div class="cor-bar">'+K.map(function(k){var p=v[k[0]]/t*100;return '<span style="width:'+p.toFixed(2)+'%;background:var('+k[2]+')" title="'+k[1]+': '+nf(p,1)+'%">'+(p>=9?nf(p,0)+'%':'')+'</span>';}).join('')+'</div></div>';}).join('');
 fixInk(box);
 TABLES['popCor']=function(){return tableHTML(['Local e ano','Branca','Preta','Parda','Amarela','Indígena','Total'],T.map(function(r){return [r.local+', '+r.ano,nf(+r.branca,0),nf(+r.preta,0),nf(+r.parda,0),nf(+r.amarela,0),nf(+r.indigena,0),nf(+r.total,0)];}));};
}
function ideb(T){var t=document.getElementById('cvIdeb');if(!t)return;
 var v=function(e,r,m,a){var x=T.find(function(l){return l.etapa===e&&l.rede===r&&l.municipio===m&&l.ano===a;});return x?nf(+x.ideb,1):'–';};
 t.innerHTML='<table class="data"><thead><tr><th>Etapa e rede</th><th>Ouro Preto, 2019</th><th>Ouro Preto, 2023</th><th>Ouro Preto, 2025</th><th>Mariana, 2025</th><th>Itabirito, 2025</th></tr></thead><tbody>'+
 [['Anos iniciais do fundamental','Municipal'],['Anos iniciais do fundamental','Estadual'],['Anos finais do fundamental','Municipal'],['Anos finais do fundamental','Estadual'],['Ensino médio','Estadual']].map(function(k){
  return '<tr><td>'+k[0]+', rede '+k[1].toLowerCase()+'</td>'+[['Ouro Preto','2019'],['Ouro Preto','2023'],['Ouro Preto','2025'],['Mariana','2025'],['Itabirito','2025']].map(function(c,i){var x=v(k[0],k[1],c[0],c[1]);return '<td>'+(i===2?'<b>'+x+'</b>':x)+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table>';}
function cvTable(T){var t=document.getElementById('cvTable');if(!t)return;T=T.filter(function(r){return /Salário|Pessoas ocupadas|PIB/.test(r.indicador);});
 function f(v){v=+v;return v>=1000?nf(v,0):nf(v,1);}
 var ic={melhora:'<span style="color:var(--good-ink)">↗ melhora</span>',piora:'<span style="color:var(--critical-ink)">↘ piora</span>','ver nota':'<span style="color:var(--text-secondary)">ver nota</span>'};
 t.innerHTML='<table class="data"><thead><tr><th>Indicador</th><th style="text-align:right">Antes</th><th style="text-align:right">Agora</th><th style="text-align:right">Leitura</th></tr></thead><tbody>'+T.map(function(r){return '<tr><td>'+r.indicador+'</td><td class="n">'+f(r.antes)+' <small style="color:var(--text-secondary)">('+r.ano_antes+')</small></td><td class="n"><b>'+f(r.agora)+'</b> <small style="color:var(--text-secondary)">('+r.ano_agora+')</small></td><td class="n">'+(ic[r.leitura]||r.leitura)+'</td></tr>';}).join('')+'</tbody></table>';}
/* População por distrito (Censos 1991 a 2022): barras com o ganho ou a perda de moradores entre 2010 e 2022 */
function distritos(T){var host=document.getElementById('cPopDist');if(!host)return;
 var A=['1991','2000','2010','2022'],R=T.map(function(r){var o={d:r.distrito,p:{}};A.forEach(function(a){o.p[a]=r['pop_'+a]===''?null:+r['pop_'+a];});o.dv=o.p['2022']-o.p['2010'];o.pc=o.dv/o.p['2010']*100;return o;}).sort(function(a,b){return b.dv-a.dv;});
 function draw(){host.innerHTML='';var W=Math.max(host.clientWidth,280),bh=20,gap=7,l=W<520?150:190,r=W<520?96:120,H=8+R.length*(bh+gap);
  var mx=Math.max.apply(null,R.map(function(o){return Math.abs(o.dv);})),mn=Math.min.apply(null,R.map(function(o){return o.dv;}));
  var span=W-l-r,neg=mn<0?span*(-mn)/(mx-mn):0,x0=l+neg,X=function(v){return v/(mx-mn)*span;};
  var ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('role','img');svg.setAttribute('aria-label','Moradores ganhos ou perdidos por distrito de Ouro Preto entre os Censos de 2010 e 2022');host.appendChild(svg);
  function e(t,a){var x=document.createElementNS(ns,t);for(var k in a)x.setAttribute(k,a[k]);svg.appendChild(x);return x;}
  e('line',{x1:x0,x2:x0,y1:0,y2:H,stroke:css('--axis'),'stroke-width':1});
  R.forEach(function(o,i){var y=4+i*(bh+gap),w=Math.max(Math.abs(X(o.dv)),1.5),pos=o.dv>=0;
   e('text',{x:l-8,y:y+bh/2+4,'text-anchor':'end','font-size':12.5,fill:css('--text-primary')}).textContent=o.d;
   e('rect',{x:pos?x0:x0-w,y:y,width:w,height:bh,rx:3,fill:css(pos?'--s1':'--axis')});
   var t=e('text',{x:pos?x0+w+6:x0+6,y:y+bh/2+4,'font-size':12,'font-weight':600,fill:css('--text-primary'),'font-variant-numeric':'tabular-nums'});
   if(!pos)t.setAttribute('x',Math.max(x0+6,x0+6));
   t.textContent=(o.dv>0?'+':o.dv<0?'−':'')+nf(Math.abs(o.dv),0)+' ('+(o.pc>0?'+':o.pc<0?'−':'')+nf(Math.abs(o.pc),1)+'%)';
   (function(o,y){var h=e('rect',{x:0,y:y-gap/2,width:W,height:bh+gap,fill:'transparent'});
    h.addEventListener('mousemove',function(ev){showTip('<b>'+o.d+'</b><br>'+A.map(function(a){return a+': '+(o.p[a]==null?'distrito ainda não existia':'<b>'+nf(o.p[a],0)+'</b>');}).join('<br>'),ev,host);});
    h.addEventListener('mouseleave',hideTip);})(o,y);});
 }
 var lw=-1;function maybe(){var w=host.clientWidth;if(w>0&&w!==lw){lw=w;draw();}}
 if(window.ResizeObserver)new ResizeObserver(maybe).observe(host);else window.addEventListener('resize',maybe);maybe();
 var tot={};A.forEach(function(a){tot[a]=R.reduce(function(s,o){return s+(o.p[a]||0);},0);});
 TABLES['cPopDist']=function(){return tableHTML(['Distrito','1991','2000','2010','2022','2010 a 2022'],T.map(function(r){var o=R.filter(function(x){return x.d===r.distrito;})[0];return [o.d].concat(A.map(function(a){return o.p[a]==null?'—':nf(o.p[a],0);})).concat([(o.dv>0?'+':'')+nf(o.dv,0)]);}).concat([['<b>Município</b>'].concat(A.map(function(a){return '<b>'+nf(tot[a],0)+'</b>';})).concat(['<b>+'+nf(tot['2022']-tot['2010'],0)+'</b>'])]));};
}
function init(){
 function get(u,cb){fetch(u,{cache:'no-cache'}).then(function(r){return r.text();}).then(function(t){cb(parseCSV(t));});}
 get('dados/socioeconomicos.csv',function(T){var by={};T.forEach(function(r){by[r.indicador]=r;});
  bars('cPopCresc',by,'Crescimento da população desde 2010',function(d){return nf(d.v,1)+'%';});
  bars('cCvAlfa',by,'Taxa de alfabetização (15 anos ou mais)',function(d){return nf(d.v,1)+'%';});
  bars('cCvBolsa',by,'Famílias no Bolsa Família por 100 habitantes',function(d){return nf(d.v,1);});
  bars('cCvIdhm',by,'IDHM',function(d){return nf(d.v,3);});});
 get('dados/populacao_idade_2022.csv',idade);
 get('dados/populacao_cor_raca.csv',cor);
 get('dados/populacao_distritos.csv',distritos);
 get('dados/condicoes_vida_op.csv',cvTable);
 get('dados/ideb.csv',ideb);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
