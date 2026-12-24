/* Tema Licenciamento Ambiental Estadual (Temas › Território).
   Dados: dados/licenciamento.json (processos, decisões, distritos) e os polígonos de dados/mapa_mineracao.json. */
(function(){
var NS='http://www.w3.org/2000/svg',feito=0,D,M,P,G={},vb,cheio,sel=null,F={s:{C:1,A:1,N:1,S:1,'?':1},g:'',a:''};
var SLA='https://ecosistemas.meioambiente.mg.gov.br/sla-ui/#/acesso-visitante';
var SIT={C:'Licença concedida',A:'Em análise',N:'Negado ou arquivado',S:'Licença suspensa ou cancelada','?':'Situação não localizada'};
var COR={C:'--s2',A:'--s1',N:'--neutral',S:'--s3','?':'--lic-q'};
var GR={A:'Mineração',B:'Indústria metalúrgica e outras',C:'Indústria química e outras',D:'Indústria alimentícia',E:'Infraestrutura, saneamento e loteamentos',F:'Postos, resíduos e serviços',G:'Agropecuária',H:'Outras atividades'};
var R=[['Deferida','--s2',['Deferida']],['Arquivada','--neutral',['Arquivamento']],['Indeferida','--text-secondary',['Indeferida']],['Suspensa ou cancelada','--s3',['Licença Suspensa','Cancelada']]];
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
function num(v,d){return Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function ha(v){return v?num(v,v<10?2:1):'–';}
function sw(c){return '<i class="lic-sw" style="background:var('+c+')"></i>';}
function leg(l){return l.map(function(r){return '<span>'+sw(r[1])+r[0]+'</span>';}).join('');}
function soma(l){return l.reduce(function(a,r){return a+r[3];},0);}
function caminho(aneis){return aneis.map(function(a){var x=a[0],y=a[1],d='M'+x+','+y;for(var i=2;i<a.length;i+=2){x+=a[i];y+=a[i+1];d+='L'+x.toFixed(1)+','+y.toFixed(1);}return d+'Z';}).join('');}
function caixa(aneis){var b=[1e9,1e9,-1e9,-1e9];aneis.forEach(function(a){var x=a[0],y=a[1];for(var i=0;i<a.length;i+=2){if(i){x+=a[i];y+=a[i+1];}b=[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)];}});return b;}
function onde(p){return p.di||'–';}
function link(p,t){return '<a href="'+esc(p.l||SLA)+'" target="_blank" rel="noopener">'+t+'</a>';}
function barras(linhas,max){return linhas.map(function(l){return '<div class="lic-row"><span>'+l[0]+'</span><span class="lic-bar">'+l[1].filter(function(x){return x[2]>0;}).map(function(x){return '<i title="'+esc(l[0]+': '+x[0]+', '+(x[3]||x[2]))+'" style="width:'+(x[2]/max*100)+'%;background:var('+x[1]+')"></i>';}).join('')+'</span><span>'+l[2]+'</span></div>';}).join('');}
function visiveis(){return P.filter(function(p){return p.x!=null&&F.s[p.s]&&(!F.g||p.g===F.g)&&(!F.a||p.p.slice(-4)===F.a);}).sort(function(a,b){return b.ha-a.ha;});}
function ficha(p){sel=p?p.p:null;
 $('licInfo').innerHTML=p?'<h3>'+esc(p.e)+'</h3><dl><dt>Processo</dt><dd>'+esc(p.p)+'</dd><dt>Situação</dt><dd>'+sw(COR[p.s])+SIT[p.s]+(p.dt?', '+p.dt:'')+'</dd>'+(p.q?'<dt>O que é</dt><dd>'+esc(p.q)+'</dd>':'')+'<dt>Atividade</dt><dd>'+(GR[p.g]||'Não informada')+'</dd>'+(p.m?'<dt>Modalidade</dt><dd>'+esc(p.m)+'</dd>':'')+'<dt>Distrito</dt><dd>'+esc(onde(p))+'</dd><dt>ADA</dt><dd>'+(p.ha?ha(p.ha)+' ha no município':'sem área informada')+'</dd></dl>'+(p.pt?'<p class="sub">O ponto indica só o local aproximado: o contorno não está disponível com precisão.</p>':'')+'<p>'+link(p,p.l?'Abrir o processo no SLA':'Buscar o processo no SLA')+'</p>'
  :'<h3>Escolha uma área</h3><p class="sub">Os dados do processo aparecem aqui, com o link para o sistema do Estado.</p>';}
function desenha(){var m=$('licMapa'),k=vb[2]/Math.max(280,m.clientWidth||600),v=visiveis(),h='',pts='',usados=[];
 m.setAttribute('viewBox',vb.join(' '));
 M.distritos.forEach(function(d,i){h+='<path class="lic-d" data-d="'+i+'" d="'+G['d'+i].d+'"/>';});
 v.forEach(function(p){var c='var('+COR[p.s]+')',on=p.p===sel?' on':'',t='<title>'+esc(p.e+', '+p.p)+'</title>',g=G[p.p];
  if(g&&!p.pt&&Math.sqrt(p.ha*16)/k>9)h+='<path class="lic-a'+on+'" data-p="'+p.p+'" d="'+g.d+'" style="fill:'+c+';stroke:'+c+'">'+t+'</path>';
  else pts+='<circle class="lic-p'+on+'" data-p="'+p.p+'" cx="'+p.x+'" cy="'+p.y+'" r="'+5.5*k+'" style="fill:'+c+'">'+t+'</circle>';});
 h+=pts;
 M.distritos.forEach(function(d,i){var c=G['d'+i].c,w=d.nome.length*7.2*k,b=[c[0]-w/2,c[1]-13*k,c[0]+w/2,c[1]+4*k];
  if(usados.some(function(q){return b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1];}))return;usados.push(b);h+='<text x="'+c[0]+'" y="'+c[1]+'" font-size="'+13*k+'">'+esc(d.nome)+'</text>';});
 m.innerHTML=h;
 $('licCnt').textContent=num(v.length)+' processos no mapa. '+P.filter(function(p){return p.x==null;}).length+' dos '+P.length+' não têm local informado dentro do município.';
 $('licLista').innerHTML=v.map(function(p){return '<tr><td>'+link(p,p.p)+'</td><td>'+esc(p.e)+'</td><td>'+SIT[p.s]+'</td><td>'+esc(onde(p))+'</td><td class="n">'+ha(p.ha)+'</td></tr>';}).join('');}
function controles(){var anos={};P.forEach(function(p){anos[p.p.slice(-4)]=1;});
 $('licCtl').innerHTML=Object.keys(SIT).map(function(k){return '<button type="button" data-s="'+k+'" aria-pressed="true">'+sw(COR[k])+SIT[k]+'</button>';}).join('')
  +'<select id="licG" aria-label="Atividade"><option value="">Todas as atividades</option>'+Object.keys(GR).filter(function(g){return P.some(function(p){return p.g===g;});}).map(function(g){return '<option value="'+g+'">'+GR[g]+'</option>';}).join('')+'</select>'
  +'<select id="licA" aria-label="Ano do processo"><option value="">Todos os anos</option>'+Object.keys(anos).sort().reverse().map(function(a){return '<option>'+a+'</option>';}).join('')+'</select><button type="button" id="licZ">Ver o município todo</button>';
 $('licCtl').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.id==='licZ')vb=cheio.slice();else{var s=b.dataset.s;F.s[s]=F.s[s]?0:1;b.setAttribute('aria-pressed',!!F.s[s]);}desenha();});
 $('licG').onchange=function(){F.g=this.value;desenha();};$('licA').onchange=function(){F.a=this.value;desenha();};
 $('licMapa').addEventListener('click',function(e){var t=e.target.closest('[data-p],[data-d]');if(!t)return;
  if(t.dataset.p){ficha(P.find(function(p){return p.p===t.dataset.p;}));}
  else{var b=G['d'+t.dataset.d].b,w=Math.max(b[2]-b[0],(b[3]-b[1])*cheio[2]/cheio[3])*1.1,h=w*cheio[3]/cheio[2];vb=[(b[0]+b[2]-w)/2,(b[1]+b[3]-h)/2,w,h];}
  desenha();});}
function graficos(){var dec=D.dec,Y={},T={};
 dec.forEach(function(r){(Y[r[0]]=Y[r[0]]||[]).push(r);(T[r[2]]=T[r[2]]||[]).push(r);});
 function partes(l){return R.map(function(r){return [r[0],r[1],soma(l.filter(function(x){return r[2].indexOf(x[1])>=0;}))];});}
 function linhas(o,ks,nome){var mx=Math.max.apply(null,ks.map(function(k){return soma(o[k]);}));return barras(ks.map(function(k){return [nome(k),partes(o[k]),soma(o[k])];}),mx);}
 $('licL1').innerHTML=$('licL2').innerHTML=leg(R);
 $('licAno').innerHTML=linhas(Y,Object.keys(Y).sort(),function(k){return k;});
 $('licAti').innerHTML=linhas(T,Object.keys(T).filter(function(k){return GR[k];}).sort(function(a,b){return soma(T[b])-soma(T[a]);}),function(k){return GR[k];});
 $('licNd').textContent='Semad/Feam, consulta de decisões. Outras '+soma(T['?']||[])+' decisões não informam a atividade.';
 $('licL3').innerHTML=leg([['Licença concedida','--s2'],['Só em análise','--s1']]);
 var ds=D.dist.slice().sort(function(a,b){return b.c+b.a-a.c-a.a;});
 $('licDis').innerHTML=barras(ds.map(function(d){var t=d.c+d.a;return [d.n,[['licença concedida','--s2',d.c,num(d.c,1)+' ha'],['só em análise','--s1',d.a,num(d.a,1)+' ha']],num(t,t<10?1:0)+' ha'];}),ds[0].c+ds[0].a);
 $('licTem').innerHTML=barras(D.tempo.map(function(t){return [t[0]+', '+t[1]+' processos',[['mediana','--s2',t[2],num(t[2])+' dias']],num(t[2])+' dias'];}),Math.max.apply(null,D.tempo.map(function(t){return t[2];})));}
function monta(){P=D.proc;
 M.ada.forEach(function(a){G[a[1]]={d:caminho(a[6])};});
 var b0=caixa(M.municipio),pad=30;cheio=[b0[0]-pad,b0[1]-pad,b0[2]-b0[0]+2*pad,b0[3]-b0[1]+2*pad];vb=cheio.slice();
 M.distritos.forEach(function(d,i){var b=caixa(d.p),n=0,x=0,y=0,px,py;d.p.forEach(function(a){px=a[0];py=a[1];for(var j=0;j<a.length;j+=2){if(j){px+=a[j];py+=a[j+1];}x+=px;y+=py;n++;}});G['d'+i]={d:caminho(d.p),b:b,c:[x/n,y/n]};});
 var an=P.filter(function(p){return p.s==='A';}).sort(function(a,b){return b.ha-a.ha;}),tot=soma(D.dec),def=soma(D.dec.filter(function(r){return r[1]==='Deferida';}));
 function tile(v,l,r){return '<div class="tile"><div class="v">'+v+'</div><div class="l">'+l+'</div><div class="r">'+r+'</div></div>';}
 $('licTiles').innerHTML=tile(P.length,'processos do sistema estadual (SLA) reunidos para Ouro Preto','SLA/Semad')+tile(num(D.un.c)+' ha','de áreas diretamente afetadas (ADAs) com licença concedida no SLA','SLA/Semad; cálculos do PromoSAT')+tile(an.length,'projetos em análise, com '+num(D.un.a)+' ha no município','SLA/Semad; cálculos do PromoSAT')+tile(num(def/tot*100)+'%','das '+tot+' decisões tomadas desde 2016 constam como deferidas','Semad/Feam, consulta de decisões');
 $('licProj').innerHTML=an.map(function(p){return '<tr><td>'+link(p,p.p)+'</td><td>'+esc(p.e)+'</td><td>'+esc(p.q||GR[p.g])+'</td><td>'+esc(onde(p))+'</td><td class="n">'+(p.ha?num(p.ha,1):'–')+'</td></tr>';}).join('');
 $('licPsub').textContent='São '+an.length+' processos formalizados ou em análise em 24/12/2026. Juntas, as áreas cobrem '+num(D.un.a)+' ha no município, sem contar sobreposições, quase tudo em Miguel Burnier.';
 controles();graficos();ficha(an[0]);desenha();
 var w=0;if(window.ResizeObserver)new ResizeObserver(function(){var n=$('licMapa').clientWidth;if(n&&Math.abs(n-w)>8){w=n;desenha();}}).observe($('licCtl'));}
function check(){var s=$('v-licenciamento');if(!s||!s.classList.contains('on')||feito)return;feito=1;
 Promise.all(['dados/licenciamento.json','dados/mapa_mineracao.json'].map(function(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();});})).then(function(r){D=r[0];M=r[1];monta();})
 .catch(function(e){feito=0;console.error(e);$('licTiles').innerHTML='<p class="sub">Não foi possível carregar os dados agora. Tente de novo mais tarde.</p>';});}
var v=$('v-licenciamento');if(v&&window.MutationObserver)new MutationObserver(check).observe(v,{attributes:true,attributeFilter:['class']});
window.addEventListener('load',function(){setTimeout(check,200);});
})();
