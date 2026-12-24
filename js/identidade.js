/* Anéis do desmatamento (tema Vegetação): um anel por ano, com a largura proporcional aos hectares desmatados. */
(function(){
var cx=document.getElementById('idAneis');if(!cx)return;
fetch('dados/fluxos_vegetacao_ouro_preto.csv').then(function(r){if(!r.ok)throw 0;return r.text();}).then(function(t){
 var d=t.trim().split(/\r?\n/).slice(1).map(function(l){l=l.split(',');return{a:+l[0],v:+l[1]};}).filter(function(x){return x.a&&x.v>0;});
 if(d.length<5)return;
 var S=480,R0=22,RM=216,tot=0,mx=d[0],mn=d[0],ac=0,h='';
 d.forEach(function(x){tot+=x.v;if(x.v>mx.v)mx=x;if(x.v<mn.v)mn=x;});
 function anel(r){var p='';for(var k=0;k<120;k++){var g=k/120*2*Math.PI,q=r*(1+.035*Math.sin(2*g+.6)+.022*Math.sin(3*g+2)+.012*Math.sin(5*g));p+=(k?'L':'M')+(S/2+q*Math.cos(g)).toFixed(1)+' '+(S/2+q*Math.sin(g)).toFixed(1);}return p+'Z';}
 var nf=function(v){return v.toLocaleString('pt-BR',{maximumFractionDigits:0});};
 d.forEach(function(x){ac+=x.v;x.r=R0+(RM-R0)*ac/tot;x.f=(x.v-mn.v)/((mx.v-mn.v)||1);});
 d.slice().reverse().forEach(function(x){h+='<path d="'+anel(x.r)+'" style="--f:'+Math.round(x.f*100)+'%"><title>'+x.a+': '+nf(x.v)+' hectares</title></path>';});
 document.getElementById('idAneisArte').innerHTML='<svg viewBox="0 0 '+S+' '+S+'" role="img" aria-label="Anéis de desmatamento, de '+d[0].a+' a '+d[d.length-1].a+'">'+h+'<path class="m" d="'+anel(R0)+'"/></svg>';
 document.getElementById('idAneisLer').innerHTML='<b>Como ler o desenho.</b> Cada anel é um ano, de '+d[0].a+', no centro, a '+d[d.length-1].a+', na borda. Quanto mais largo e avermelhado o anel, mais vegetação nativa foi desmatada naquele ano. O mais largo é o de '+mx.a+', com '+nf(mx.v)+' hectares.';
 cx.hidden=false;
}).catch(function(){});
})();
