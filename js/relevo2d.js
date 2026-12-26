/* Relevo e rede de rios para o mapa 2D (mesmos dados do 3D, em assets/maquete3d):
   altitude do GEM-15 em células de 60 m (altura.png), rios traçados pelo relevo de 15 m (rios.json),
   sub-bacias e limite municipal em UTM 23S. Usado pelo "Para onde vai a água?", pelo perfil da régua
   e pela camada de rios do mapa 2D. Carrega tudo só quando alguém usa. */
(function(){
var P='assets/maquete3d/',M=null,Z=null,RIO=null,SBJ=null,LIM=null,pM=null,pR=null;
function utm(la,lo){return proj4('EPSG:4326','EPSG:31983',[lo,la]);}
function geo(X,Y){var p=proj4('EPSG:31983','EPSG:4326',[X,Y]);return [p[1],p[0]];}
function dentroPol(x,y,r){var c=false;for(var i=0,j=r.length-1;i<r.length;j=i++){var a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function js(u){return fetch(P+u).then(function(r){if(!r.ok)throw new Error(u);return r.json();});}
/* altitude: PNG RGB, R = byte alto, G = byte baixo, em décimos de metro acima de zmin */
function relevo(){if(pM)return pM;pM=js('meta.json?v=2').then(function(m){M=m;return fetch(P+'altura.png');}).then(function(r){return r.blob();})
 .then(function(b){return createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});})
 .then(function(bmp){var c=document.createElement('canvas');c.width=M.W;c.height=M.H;var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bmp,0,0);
  var px=x.getImageData(0,0,M.W,M.H).data;Z=new Uint16Array(M.W*M.H);for(var k=0;k<Z.length;k++)Z[k]=px[4*k]<<8|px[4*k+1];
  return Promise.all([js('subbacias.json?v=1'),js('limite.json?v=1')]);}).then(function(d){SBJ=d[0];LIM=d[1];return true;});
 pM.catch(function(){pM=null;});return pM;}
function zat(i,j){return M.zmin+Z[j*M.W+i]*M.zscale;}
function dentroArea(X,Y){return M&&X>=M.x0&&X<=M.x1&&Y>=M.y0&&Y<=M.y1;}
function zb(X,Y){var fx=Math.min(M.W-1.001,Math.max(0,(X-M.x0)/M.res)),fy=Math.min(M.H-1.001,Math.max(0,(M.y1-Y)/M.res)),i=Math.floor(fx),j=Math.floor(fy),u=fx-i,v=fy-j;
 return (zat(i,j)*(1-u)+zat(i+1,j)*u)*(1-v)+(zat(i,j+1)*(1-u)+zat(i+1,j+1)*u)*v;}
/* rede de rios: trechos em UTM, ligação de jusante (d), nomes (n) e grade de busca de 500 m */
var RG={};function rgk(X,Y){return Math.floor(X/500)+'_'+Math.floor(Y/500);}
function rios(){if(pR)return pR;pR=js('rios.json?v=3').then(function(RJ){var lk=[],cl=[];
 RJ.c.forEach(function(tr,ci){tr.forEach(function(v){var X=RJ.x0+v[0],Y=RJ.y1-v[1],p=[[X,Y]];for(var k=2;k<v.length;k+=2){X+=v[k];Y-=v[k+1];p.push([X,Y]);}lk.push(p);cl.push(ci);});});
 lk.forEach(function(p,i){p.forEach(function(q,j){var k=rgk(q[0],q[1]);(RG[k]||(RG[k]=[])).push(i,j);});});
 RIO={lk:lk,cl:cl,d:RJ.d,n:RJ.n,nomes:RJ.nomes,classes:RJ.classes_km2};return RIO;});pR.catch(function(){pR=null;});return pR;}
function perto(X,Y,r){var b=null,bd=r*r,a0=Math.floor((X-r)/500),a1=Math.floor((X+r)/500),b0=Math.floor((Y-r)/500),b1=Math.floor((Y+r)/500);
 for(var a=a0;a<=a1;a++)for(var c=b0;c<=b1;c++){var q=RG[a+'_'+c];if(!q)continue;for(var t=0;t<q.length;t+=2){var p=RIO.lk[q[t]][q[t+1]],d=(p[0]-X)*(p[0]-X)+(p[1]-Y)*(p[1]-Y);if(d<bd){bd=d;b=[q[t],q[t+1],Math.sqrt(d)];}}}return b;}
function noLim(X,Y){return LIM.some(function(r){return dentroPol(X,Y,r);});}
function nome(k){return RIO.n[k]!=null?RIO.nomes[RIO.n[k]]:null;}
/* caminho da água: desce pelo relevo até o córrego mais próximo e segue a rede até sair da área (mesmo método do 3D) */
function agua(la,lo){return Promise.all([relevo(),rios()]).then(function(){var u=utm(la,lo),X=u[0],Y=u[1];
 if(!dentroArea(X,Y))return {erro:'Este ponto fica fora da área com relevo detalhado (Ouro Preto e arredores).'};
 var pts=[[X,Y]],s=null;
 for(var n=0;n<120&&!(s=perto(X,Y,90));n++){var bz=zb(X,Y),bx=null;for(var a=0;a<8;a++){var x=X+60*Math.cos(a*Math.PI/4),y=Y+60*Math.sin(a*Math.PI/4);if(!dentroArea(x,y))continue;var z=zb(x,y);if(z<bz){bz=z;bx=[x,y];}}if(!bx)break;X=bx[0];Y=bx[1];pts.push([X,Y]);}
 if(!s)s=perto(X,Y,800);if(!s)return {erro:'Não encontrei um curso d’água perto deste ponto.'};
 var nomes=[],vis={},k=s[0],j=s[1],saiu=false,saiuPor=null,dentro=noLim(X,Y);
 while(k>=0&&!vis[k]){vis[k]=1;var p=RIO.lk[k],nm=nome(k);if(nm&&nomes[nomes.length-1]!==nm)nomes.push(nm);
  for(var t=j;t<p.length;t++){pts.push(p[t]);if(dentro&&!saiu&&!noLim(p[t][0],p[t][1])){saiu=true;saiuPor=nm||nomes[nomes.length-1]||null;}}k=RIO.d[k];j=1;}
 var km=0;for(t=1;t<pts.length;t++)km+=Math.hypot(pts[t][0]-pts[t-1][0],pts[t][1]-pts[t-1][1]);km/=1000;
 var sbf=null;for(t=pts.length-1;t>=0&&!sbf;t-=5){var q=pts[t];sbf=SBJ.find(function(o){return o.g.some(function(r){return dentroPol(q[0],q[1],r);});});}
 var bac=sbf?(/^SF/.test(sbf.ch)?'do rio São Francisco':/^DO/.test(sbf.ch)?'do rio Doce':''):'';
 var de=function(w){return w.replace(/^(Rio|Ribeirão|Córrego) /,function(m,tp){return tp==='Rio'?'pelo rio ':tp==='Ribeirão'?'pelo ribeirão ':'pelo córrego ';});};
 var txt='Caminho da água (laranja), '+km.toLocaleString('pt-BR',{maximumFractionDigits:0})+' km até a borda da área estudada'+(nomes.length?', por: '+nomes.join(' → ')+'. ':'. Os córregos do caminho não têm nome nas fontes oficiais. ')
  +(saiu?'Sai de Ouro Preto'+(saiuPor?' '+de(saiuPor):''):'Não sai de Ouro Preto dentro da área estudada')+(bac?' e vai para a bacia '+bac+'.':'.');
 return {pts:pts.map(function(q){return geo(q[0],q[1]);}),km:km,nomes:nomes,txt:txt};});}
/* perfil ao longo de uma linha (lista de [lat,lng]): distância acumulada (m) e altitude (m) a cada ~30 m */
function perfil(lls){return relevo().then(function(){var U=lls.map(function(q){return utm(q[0],q[1]);}),out=[],D=0,fora=false;
 for(var i=1;i<U.length;i++){var A=U[i-1],B=U[i],d=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.max(1,Math.ceil(d/30));
  for(var k=(i===1?0:1);k<=n;k++){var x=A[0]+(B[0]-A[0])*k/n,y=A[1]+(B[1]-A[1])*k/n;if(!dentroArea(x,y))fora=true;out.push({d:D+d*k/n,z:zb(x,y),ll:geo(x,y)});}D+=d;}
 if(out.length>800){var st=Math.ceil(out.length/800),o2=[];for(var t=0;t<out.length;t+=st)o2.push(out[t]);if(o2[o2.length-1]!==out[out.length-1])o2.push(out[out.length-1]);out=o2;}
 return {pts:out,fora:fora};});}
/* rio mais próximo de um ponto (para o clique com a camada ligada) */
function rioPerto(la,lo,r){return rios().then(function(){var u=utm(la,lo),s=perto(u[0],u[1],r||150);if(!s)return null;var k=s[0],nm=nome(k);
 for(var g=0;!nm&&g<40&&RIO.d[k]>=0;g++){k=RIO.d[k];nm=nome(k);if(nm)nm='afluente do '+nm.replace(/^(Rio|Ribeirão|Córrego) /,function(m,t){return t.toLowerCase()+' ';});}
 return {dist:s[2],nome:nome(s[0]),jus:nome(s[0])?null:nm,classe:RIO.cl[s[0]]};});}
/* córregos da Sede (dados/corregos_sede.json), os mesmos do 3D e da aba Córregos da Sede */
var pC=null;function corregos(){if(pC)return pC;pC=fetch('dados/corregos_sede.json?v=2').then(function(r){if(!r.ok)throw new Error('corregos');return r.json();});pC.catch(function(){pC=null;});return pC;}
function dSeg(x,y,a,b){var dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/l)):0;return Math.hypot(a[0]+t*dx-x,a[1]+t*dy-y);}
function dLin(u,g){var b=1e9,ant=null;g.forEach(function(q){var p=utm(q[1],q[0]);if(ant)b=Math.min(b,dSeg(u[0],u[1],ant,p));ant=p;});return b;}
function corregoPerto(la,lo,r){return corregos().then(function(C){var u=utm(la,lo),m=(r+50)/1e5,b=null,bd=r,
  longe=function(g){return !g.some(function(q){return Math.abs(q[1]-la)<m+.002&&Math.abs(q[0]-lo)<m+.002;});};
 C.f.forEach(function(f){if(longe(f.g))return;var d=dLin(u,f.g);if(d<bd){bd=d;b=f;}});if(!b)return null;
 var c=b.i>=0?C.c[b.i]:null;return {dist:bd,nome:c?c.n:null,fontes:c?c.f:[],coberto:C.k.some(function(k){return !longe(k.g)&&dLin(u,k.g)<bd+15;})};});}
/* curso d'água mais próximo, na rede do município e nos córregos da Sede: null se não há até r metros, false fora da área */
function cursoPerto(la,lo,r){return Promise.all([rios(),corregoPerto(la,lo,r),js('meta.json?v=2')]).then(function(v){var u=utm(la,lo),X=u[0],Y=u[1],m=v[2],b=null,bd=r;
 if(X<m.x0||X>m.x1||Y<m.y0||Y>m.y1)return false;
 var vis={},R=r+300;for(var a=Math.floor((X-R)/500);a<=Math.floor((X+R)/500);a++)for(var c=Math.floor((Y-R)/500);c<=Math.floor((Y+R)/500);c++)(RG[a+'_'+c]||[]).forEach(function(k,t){if(t%2===0)vis[k]=1;});
 Object.keys(vis).forEach(function(k){var p=RIO.lk[k];for(var t=1;t<p.length;t++){var d=dSeg(X,Y,p[t-1],p[t]);if(d<bd){bd=d;b=+k;}}});
 var o=b===null?null:{dist:bd,nome:nome(b),coberto:false},s=v[1];if(s&&(!o||s.dist<=o.dist+30))return {dist:s.dist,nome:s.nome||(o&&o.nome),coberto:s.coberto};return o;});}
window.PSRelevo={corregos:corregos,corregoPerto:corregoPerto,cursoPerto:cursoPerto,relevo:relevo,rios:rios,agua:agua,perfil:perfil,rioPerto:rioPerto,geo:geo,utm:utm};
})();
