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
function cvTable(T){var t=document.getElementById('cvTable');if(!t)return;T=T.filter(function(r){return /Salário|Empregos|PIB/.test(r.indicador);});
 function f(v){v=+v;return v>=1000?nf(v,0):nf(v,1);}
 var ic={melhora:'<span style="color:var(--good-ink)">↗ melhora</span>',piora:'<span style="color:var(--critical-ink)">↘ piora</span>','ver nota':'<span style="color:var(--text-secondary)">ver nota</span>'};
 t.innerHTML='<table class="data"><thead><tr><th>Indicador</th><th style="text-align:right">Antes</th><th style="text-align:right">Agora</th><th style="text-align:right">Leitura</th></tr></thead><tbody>'+T.map(function(r){return '<tr><td>'+r.indicador+'</td><td class="n">'+f(r.antes)+' <small style="color:var(--text-secondary)">('+r.ano_antes+')</small></td><td class="n"><b>'+f(r.agora)+'</b> <small style="color:var(--text-secondary)">('+r.ano_agora+')</small></td><td class="n">'+(ic[r.leitura]||r.leitura)+'</td></tr>';}).join('')+'</tbody></table>';}
function init(){
 function get(u,cb){fetch(u,{cache:'no-cache'}).then(function(r){return r.text();}).then(function(t){cb(parseCSV(t));});}
 get('dados/socioeconomicos.csv',function(T){var by={};T.forEach(function(r){by[r.indicador]=r;});
  bars('cPopCresc',by,'Crescimento da população desde 2010',function(d){return nf(d.v,1)+'%';});
  bars('cCvAlfa',by,'Taxa de alfabetização (15 anos ou mais)',function(d){return nf(d.v,1)+'%';});
  bars('cCvBolsa',by,'Famílias no Bolsa Família por 100 habitantes',function(d){return nf(d.v,1);});
  bars('cCvIdhm',by,'IDHM',function(d){return nf(d.v,3);});});
 get('dados/populacao_idade_2022.csv',idade);
 get('dados/populacao_cor_raca.csv',cor);
 get('dados/condicoes_vida_op.csv',cvTable);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
