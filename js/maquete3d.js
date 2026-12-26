/* Maquete 3D do território (Mapa > 3D). Carregado só quando a vista #mapa3d é aberta.
   Relevo: GEM-15 (Google, CC BY 4.0). Hidrografia: IGAM 2021. Uso da terra: MapBiomas via IDE-Sisema.
   Dados gerados pelos scripts do PromoSAT-OP (prep.py, prep2.py, uso.py, rios.py, lin.py); ver assets/maquete3d/meta.json. */
import * as THREE from 'three';
import {OrbitControls} from './lib/three/OrbitControls.js';
import {criarGota} from './gota3d.js?v=1';
import {criarEspelho} from './camadas3d.js?v=2';
import {criarPerto,mapaGeral} from './satelite3d.js?v=2';
const RUAS='https://tile.openstreetmap.org/{z}/{x}/{y}.png';
import {Line2} from './lib/three/lines/Line2.js';
import {LineGeometry} from './lib/three/lines/LineGeometry.js';
import {LineMaterial} from './lib/three/lines/LineMaterial.js';
import {LineSegments2} from './lib/three/lines/LineSegments2.js';
import {LineSegmentsGeometry} from './lib/three/lines/LineSegmentsGeometry.js';

const P='assets/maquete3d/';
const $=id=>document.getElementById(id);

const sw=(c,t)=>`<li><span class="m3-sw" style="background:${c}"></span>${t}</li>`, ln=(c,t,x='')=>`<li><span class="m3-ln" style="border-color:${c};${x}"></span>${t}</li>`;
const FLEG={ // legenda compacta sobre o mapa
 ruas:['Ruas',''],
 relevo:['Altitude',`<div class="m3-bar" style="background:linear-gradient(90deg,#ffffe9,#feeeb0,#fec663,#f28c3b,#c25f29,#7d462b)"></div><div class="m3-ends"><span>600 m</span><span>1.950 m</span></div>`],
 declividade:['Declividade',`<ul>${[['#edf8e9','Plano, 0–3%'],['#c7e9c0','Suave, 3–8%'],['#ffeda0','Ondulado, 8–20%'],['#fdae61','Forte, 20–45%'],['#d73027','Montanhoso, 45–75%'],['#67000d','Escarpado, >75%']].map(([c,t])=>sw(c,t)).join('')}</ul>`],
 bacias:['Bacias',`<ul>${sw('#78aad7','São Francisco')}${sw('#78c8a0','Doce')}</ul>`],
 subbacias:['Sub-bacias',''], neutro:['Relevo neutro','']};
const LEG={
 ruas:'Ruas, estradas e nomes do OpenStreetMap. Aproxime para ver mais detalhes.',
 relevo:`<div class="m3-bar" style="background:linear-gradient(90deg,#ffffe9,#feeeb0,#fec663,#f28c3b,#c25f29,#7d462b)"></div><div class="m3-ends"><span>600 m</span><span>1.150 m</span><span>1.950 m</span></div>`,
 declividade:`<ul>${[['#edf8e9','Plano (0 a 3%)'],['#c7e9c0','Suave ondulado (3 a 8%)'],['#ffeda0','Ondulado (8 a 20%)'],['#fdae61','Forte ondulado (20 a 45%)'],['#d73027','Montanhoso (45 a 75%)'],['#67000d','Escarpado (acima de 75%)']].map(([c,t])=>`<li><span class="m3-sw" style="background:${c}"></span>${t}</li>`).join('')}</ul><p>Classes de relevo da Embrapa.</p>`,
 bacias:`<ul><li><span class="m3-sw" style="background:#78aad7"></span>Bacia do rio São Francisco (rio das Velhas)</li><li><span class="m3-sw" style="background:#78c8a0"></span>Bacia do rio Doce</li></ul><p>A chuva de um lado da divisa segue para o São Francisco; a do outro, para o rio Doce.</p>`,
 subbacias:`<p>As 28 sub-bacias (ottobacias do IGAM) da área mostrada, 23 delas no município, cada uma com uma cor e o nome no mapa. Clique no relevo para ver em qual você está. A ficha de cada uma está no tema <button class="linkbtn lk" type="button" data-goto="bacias">Rios e bacias</button>.</p>`,
 neutro:`<p>Só o sombreado do relevo, bom para ler as camadas por cima.</p>`
};


// UTM 23S (SIRGAS 2000/GRS80) <-> lat/lon, para combinar a vista 3D com o mapa 2D
const UA=6378137, UF=1/298.257222101, UE2=UF*(2-UF), UK0=0.9996, UL0=-45*Math.PI/180, UEP=UE2/(1-UE2);
const ll2utm=(lat,lon)=>{const p=lat*Math.PI/180, l=lon*Math.PI/180-UL0, N=UA/Math.sqrt(1-UE2*Math.sin(p)**2), T=Math.tan(p)**2, C=UEP*Math.cos(p)**2, A=Math.cos(p)*l;
 const Mm=UA*((1-UE2/4-3*UE2**2/64-5*UE2**3/256)*p-(3*UE2/8+3*UE2**2/32+45*UE2**3/1024)*Math.sin(2*p)+(15*UE2**2/256+45*UE2**3/1024)*Math.sin(4*p)-(35*UE2**3/3072)*Math.sin(6*p));
 return [500000+UK0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*UEP)*A**5/120), 10000000+UK0*(Mm+N*Math.tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*UEP)*A**6/720))];};
const utm2ll=(x,y)=>{const Mm=(y-10000000)/UK0, mu=Mm/(UA*(1-UE2/4-3*UE2**2/64-5*UE2**3/256)), e1=(1-Math.sqrt(1-UE2))/(1+Math.sqrt(1-UE2));
 const p1=mu+(3*e1/2-27*e1**3/32)*Math.sin(2*mu)+(21*e1*e1/16-55*e1**4/32)*Math.sin(4*mu)+(151*e1**3/96)*Math.sin(6*mu);
 const N1=UA/Math.sqrt(1-UE2*Math.sin(p1)**2), T1=Math.tan(p1)**2, C1=UEP*Math.cos(p1)**2, R1=UA*(1-UE2)/(1-UE2*Math.sin(p1)**2)**1.5, D=(x-500000)/(N1*UK0);
 const lat=p1-(N1*Math.tan(p1)/R1)*(D*D/2-(5+3*T1+10*C1-4*C1*C1-9*UEP)*D**4/24+(61+90*T1+298*C1+45*T1*T1-252*UEP-3*C1*C1)*D**6/720);
 const lon=UL0+(D-(1+2*T1+C1)*D**3/6+(5-2*C1+28*T1-3*C1*C1+8*UEP+24*T1*T1)*D**5/120)/Math.cos(p1); return [lat*180/Math.PI, lon*180/Math.PI];};

export async function iniciar(){
 const view=$('m3View'), prog=$('m3Prog'), sec=$('v-mapa3d'); let linkAt=-1e9;
 const M=await (await fetch(P+'meta.json?v=2')).json();
 const L=await (await fetch(P+'rotulos.json?v=3')).json();
 const CL=await (await fetch(P+'uso_classes.json')).json();
 const SBJ=await (await fetch(P+'subbacias.json?v=1')).json();
 const dentroPol=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
 const subDe=(x,y)=>{const s=SBJ.find(o=>o.g.some(r=>dentroPol(x,y,r)));return s?s.n:'';};
 // altura: PNG RGB, R = byte alto, G = byte baixo, em décimos de metro acima de zmin
 const r=await fetch(P+'altura.png'); const tot=+r.headers.get('Content-Length')||0;
 const rd=r.body.getReader(); const parts=[]; let got=0;
 for(;;){const {done,value}=await rd.read(); if(done)break; parts.push(value); got+=value.length; prog.textContent=tot?Math.round(100*got/tot)+'%':Math.round(got/1024)+' KB';}
 const bmp=await createImageBitmap(new Blob(parts,{type:'image/png'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
 const hc=document.createElement('canvas'); hc.width=M.W; hc.height=M.H; const hx=hc.getContext('2d',{willReadFrequently:true}); hx.drawImage(bmp,0,0);
 const px=hx.getImageData(0,0,M.W,M.H).data; const Z=new Uint16Array(M.W*M.H); for(let k=0;k<Z.length;k++)Z[k]=px[4*k]<<8|px[4*k+1];
 const zat=(i,j)=>M.zmin+Z[j*M.W+i]*M.zscale;
 const base=M.zmin-150, km=1/1000, S=2;
 const nx=Math.floor((M.W-1)/S)+1, ny=Math.floor((M.H-1)/S)+1, Wk=(M.W-1)*M.res*km, Hk=(M.H-1)*M.res*km;
 const pos=new Float32Array(nx*ny*3), uv=new Float32Array(nx*ny*2);
 for(let b=0;b<ny;b++)for(let a=0;a<nx;a++){const i=a*S,j=b*S,k=b*nx+a;
  pos[3*k]=i*M.res*km-Wk/2; pos[3*k+1]=(zat(i,j)-base)*km; pos[3*k+2]=j*M.res*km-Hk/2;
  uv[2*k]=i/(M.W-1); uv[2*k+1]=1-j/(M.H-1);}
 const idx=new Uint32Array((nx-1)*(ny-1)*6); let p=0;
 for(let b=0;b<ny-1;b++)for(let a=0;a<nx-1;a++){const k=b*nx+a; idx.set([k,k+nx,k+1,k+1,k+nx,k+nx+1],p); p+=6;}
 const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setIndex(new THREE.BufferAttribute(idx,1)); g.computeVertexNormals();
 // entorno: relevo do Copernicus GLO-30 (300 m) por ~30 km em volta do recorte, para dar horizonte
 const E=M.entorno, eb=await createImageBitmap(await (await fetch(P+'entorno_altura.png')).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
 const ec=document.createElement('canvas'); ec.width=E.W; ec.height=E.H; const ecx=ec.getContext('2d',{willReadFrequently:true}); ecx.drawImage(eb,0,0);
 const ep=ecx.getImageData(0,0,E.W,E.H).data, EZ=new Float32Array(E.W*E.H); for(let k=0;k<EZ.length;k++)EZ[k]=E.zmin+(ep[4*k]<<8|ep[4*k+1])*E.zscale;
 const wx=X=>(X-M.x0)*km-Wk/2, wz=Y=>(M.y1-Y)*km-Hk/2;
 const ezat=(X,Y)=>{const i=Math.min(E.W-1,Math.max(0,Math.round((X-E.x0)/E.res-.5))), j=Math.min(E.H-1,Math.max(0,Math.round((E.y1-Y)/E.res-.5))); return EZ[j*E.W+i];};
 const inIn=(X,Y,m)=>X>M.x0+m&&X<M.x1-m&&Y>M.y0+m&&Y<M.y1-m;
 const ePos=new Float32Array(E.W*E.H*3), eUv=new Float32Array(E.W*E.H*2);
 for(let j=0;j<E.H;j++)for(let i=0;i<E.W;i++){const k=j*E.W+i, X=E.x0+(i+.5)*E.res, Y=E.y1-(j+.5)*E.res;
  ePos[3*k]=wx(X); ePos[3*k+1]=(EZ[k]-base-(inIn(X,Y,0)?40:0))*km; ePos[3*k+2]=wz(Y); eUv[2*k]=(i+.5)/E.W; eUv[2*k+1]=1-(j+.5)/E.H;}
 const eIdx=[]; for(let j=0;j<E.H-1;j++)for(let i=0;i<E.W-1;i++){const X=E.x0+(i+1)*E.res, Y=E.y1-(j+1)*E.res;
  if(inIn(X,Y,E.res))continue; const k=j*E.W+i; eIdx.push(k,k+E.W,k+1,k+1,k+E.W,k+E.W+1);}
 const eg=new THREE.BufferGeometry(); eg.setAttribute('position',new THREE.BufferAttribute(ePos,3)); eg.setAttribute('uv',new THREE.BufferAttribute(eUv,2)); eg.setIndex(eIdx); eg.computeVertexNormals();

 const scene=new THREE.Scene();
 const ren=new THREE.WebGLRenderer({canvas:$('m3Canvas'),antialias:true}); ren.setPixelRatio(Math.min(devicePixelRatio,2)); ren.outputColorSpace=THREE.SRGBColorSpace;
 const bgc=()=>ren.setClearColor(new THREE.Color(getComputedStyle(view).backgroundColor||'#f2f3f3'));
 bgc(); new MutationObserver(bgc).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class']});
 const cam=new THREE.PerspectiveCamera(35,1,0.1,2000);
 // céu e névoa no horizonte (acompanham o tema claro/escuro)
 const fog=new THREE.Fog(0xdfe7ee,95,240); scene.fog=fog;
 const sky=document.createElement('canvas'); sky.width=2; sky.height=512; const skx=sky.getContext('2d'); const skyT=new THREE.CanvasTexture(sky); skyT.colorSpace=THREE.SRGBColorSpace; 
 const ceu=new THREE.Mesh(new THREE.SphereGeometry(900,24,48),new THREE.MeshBasicMaterial({map:skyT,side:THREE.BackSide,fog:false,depthWrite:false})); ceu.renderOrder=-10; scene.add(ceu); // cúpula: o horizonte fica no meio da textura e acompanha a câmera
 const tema=()=>{const c=(getComputedStyle(view).backgroundColor.match(/\d+/g)||[255,255,255]).slice(0,3).map(Number), dark=c[0]+c[1]+c[2]<300;
  const top=dark?'#141a22':'#6f9fce', hor=dark?'#2a323b':'#f0e2cf'; const gr=skx.createLinearGradient(0,0,0,512); gr.addColorStop(0,top); gr.addColorStop(.45,top); gr.addColorStop(.497,hor); gr.addColorStop(1,hor); skx.fillStyle=gr; skx.fillRect(0,0,2,512); skyT.needsUpdate=true; fog.color.set(hor);};
 tema(); new MutationObserver(tema).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class']});
 // sol baixo a noroeste, luz levemente quente: destaca as serras
 scene.add(new THREE.HemisphereLight(0xffffff,0x8a7a66,1.35)); const sun=new THREE.DirectionalLight(0xffe6c4,2.3); sun.position.set(-60,40,-34); scene.add(sun);
 const mat=new THREE.MeshLambertMaterial({color:0xffffff});
 const grp=new THREE.Group(); scene.add(grp);
 const terr=new THREE.Mesh(g,mat); grp.add(terr);
 const oc=document.createElement('canvas'), ocx=oc.getContext('2d'); oc.width=1; oc.height=1; ocx.fillStyle='#7d8571'; ocx.fillRect(0,0,1,1);
 const etx=new THREE.CanvasTexture(oc); etx.colorSpace=THREE.SRGBColorSpace; etx.anisotropy=ren.capabilities.getMaxAnisotropy();
 const chao=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),new THREE.MeshLambertMaterial({color:0x55614a})); chao.rotation.x=-Math.PI/2; chao.position.y=(E.zmin-30-base)*km; grp.add(chao);
 const outer=new THREE.Mesh(eg,new THREE.MeshLambertMaterial({map:etx,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2})); grp.add(outer);
 const ctl=new OrbitControls(cam,ren.domElement); ctl.enableDamping=true; ctl.maxPolarAngle=Math.PI*0.47; ctl.minDistance=0.5; ctl.maxDistance=210;
 ctl.screenSpacePanning=false; ctl.enablePan=true; ctl.panSpeed=0.8; ctl.zoomToCursor=true;
 const lim=[wx(E.x0)+8,wx(E.x1)-8,wz(E.y1)+8,wz(E.y0)-8];
 ctl.addEventListener('change',()=>{const t=ctl.target, cx=Math.min(lim[1],Math.max(lim[0],t.x)), cz=Math.min(lim[3],Math.max(lim[2],t.z)); if(cx!==t.x||cz!==t.z){cam.position.x+=cx-t.x; cam.position.z+=cz-t.z; t.x=cx; t.z=cz;} t.y=Math.max(0,t.y);});
 const home=()=>{const f=Math.min(1.9,Math.max(1,1.25/(cam.aspect||1))); cam.position.set(-10*f,66*f,82*f); ctl.target.set(0,0.4,2); ctl.update();};
 const topv=()=>{cam.position.set(0,95,0.01); ctl.target.set(0,0,0); ctl.update();};
 $('m3Top').onclick=topv;
 // voo suave da câmera até um ponto (atalho para os distritos)
 let voo=null; const voar=(X,Y,dd)=>{const zz=zMesh(X,Y)*ex, a=50*Math.PI/180, t=new THREE.Vector3(wx(X),zz,wz(Y)), az=ctl.getAzimuthalAngle();
  voo={t0:performance.now(),p0:cam.position.clone(),g0:ctl.target.clone(),g1:t,p1:new THREE.Vector3(t.x+dd*Math.sin(a)*Math.sin(az),zz+dd*Math.cos(a),t.z+dd*Math.sin(a)*Math.cos(az))};};
 const DST=L.filter(o=>o.k==='sede'||o.k==='dist').sort((a,b)=>a.k==='sede'?-1:b.k==='sede'?1:a.n.localeCompare(b.n,'pt-BR'));
 $('m3Ir').insertAdjacentHTML('beforeend',DST.map((o,i)=>`<option value="${i}"></option>`).join('')); DST.forEach((o,i)=>{$('m3Ir').options[i+1].textContent=o.n;});
 $('m3Ir').addEventListener('change',e=>{const o=DST[+e.target.value]; e.target.value=''; if(!o)return; voar(o.x,o.y,o.k==='sede'?10:12); ro.textContent=o.n+(o.k==='dist'?' (distrito). Abra a ficha em Temas › Território › Distritos.':'.');});
 $('m3Comp').onclick=()=>{const t=ctl.target, d=cam.position.distanceTo(t), ph=ctl.getPolarAngle(); voo={t0:performance.now(),p0:cam.position.clone(),g0:t.clone(),g1:t.clone(),p1:new THREE.Vector3(t.x,t.y+d*Math.cos(ph),t.z+d*Math.sin(ph))};};
 const NICE=[0.05,0.1,0.2,0.5,1,2,5,10,20,50]; let escK='';
 const escala=()=>{const h=view.clientHeight, d=cam.position.distanceTo(ctl.target), kmpx=2*d*Math.tan(cam.fov*Math.PI/360)/h; // km por pixel no centro (1 unidade = 1 km)
  const alvo=kmpx*90, n=NICE.reduce((b,v)=>v<=alvo?v:b,NICE[0]), px=Math.round(n/kmpx), k=n+'|'+px; if(k===escK)return; escK=k;
  const sc=$('m3Scale'); sc.firstChild.style.width=px+'px'; sc.lastChild.textContent=n<1?Math.round(n*1000)+' m':n.toLocaleString('pt-BR')+' km';};
 const bussola=()=>{$('m3CompS').style.transform=`rotate(${ctl.getAzimuthalAngle()*180/Math.PI}deg)`;};
 // tela cheia sem a API de tela cheia, que o iPhone não tem
 const m3=view.parentElement;
 const cheia=on=>{m3.classList.toggle('m3-full',on); $('m3Full').setAttribute('aria-pressed',on); $('m3Full').setAttribute('aria-label',on?'Mostrar o menu do painel':'Tela cheia, sem o menu do painel'); $('m3Full').title=$('m3Full').getAttribute('aria-label'); document.body.classList.toggle('m3-fullb',on);};
 $('m3Full').onclick=()=>cheia(!m3.classList.contains('m3-full'));
 addEventListener('keydown',e=>{if(e.key!=='Escape')return; if(m3.classList.contains('m3-full')&&!$('mpRol').classList.contains('open'))cheia(false);});
 $('m3RoX').onclick=()=>{$('m3RoBox').hidden=true;};
 new MutationObserver(()=>{$('m3RoBox').hidden=false;}).observe($('m3Readout'),{childList:true,characterData:true,subtree:true});

 // composição das imagens: fundo + camadas por cima
 const on=CL.map(()=>true); let ano='2025', fundo='neutro', geral=null;
 const cache={}, dataCache={};
 const img=async u=>cache[u]||(cache[u]=await createImageBitmap(await (await fetch(P+u)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}));
 const data=async u=>{ if(dataCache[u])return dataCache[u]; const b=await img(u); const c=document.createElement('canvas'); c.width=b.width; c.height=b.height; const x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(b,0,0); return dataCache[u]=x.getImageData(0,0,b.width,b.height).data;};
 const tc=document.createElement('canvas'); tc.width=M.tex[0]; tc.height=M.tex[1]; const tcx=tc.getContext('2d',{willReadFrequently:true});
 tcx.fillStyle='#d9d6d0'; tcx.fillRect(0,0,tc.width,tc.height);
 const tx=new THREE.CanvasTexture(tc); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=ren.capabilities.getMaxAnisotropy(); mat.map=tx;
 // camadas por cima (MapBiomas, rios, limites) numa textura transparente, desenhada acima da imagem de satélite
 const vc=document.createElement('canvas'); vc.width=tc.width; vc.height=tc.height; const vcx=vc.getContext('2d',{willReadFrequently:true});
 const vtx=new THREE.CanvasTexture(vc); vtx.colorSpace=THREE.SRGBColorSpace; vtx.anisotropy=ren.capabilities.getMaxAnisotropy();
 // declividade de 15 m dentro do município (f_declividade15.webp), carregada ao aproximar; mistura com o satélite como o fundo de 30 m
 let d15=null, d15U=null, d15Pedida=false;
 const carregaD15=async()=>{d15Pedida=true; const J=await (await fetch(P+'f_declividade15.json?v=1')).json(), bm=await createImageBitmap(await (await fetch(P+'f_declividade15.webp?v=1')).blob(),{premultiplyAlpha:'none'});
  const sb=await createImageBitmap(await (await fetch(P+'cbers/base30.jpg')).blob());
  const t=new THREE.Texture(bm); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=ren.capabilities.getMaxAnisotropy(); t.needsUpdate=true;
  const ts=new THREE.Texture(sb); ts.colorSpace=THREE.SRGBColorSpace; ts.needsUpdate=true;
  const Wm=(M.W-1)*M.res, Hm=(M.H-1)*M.res, dW=J.x1-J.x0, dH=J.y1-J.y0;
  const m=new THREE.MeshLambertMaterial({map:t,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  m.onBeforeCompile=sh=>{d15U=sh.uniforms; sh.uniforms.tSat={value:ts}; sh.uniforms.sa={value:satA()}; sh.uniforms.uA={value:new THREE.Vector2(Wm/dW,Hm/dH)}; sh.uniforms.uB={value:new THREE.Vector2((M.x0-J.x0)/dW,(M.y1-Hm-J.y0)/dH)};
   sh.fragmentShader='uniform sampler2D tSat; uniform float sa; uniform vec2 uA; uniform vec2 uB;\n'+sh.fragmentShader.replace('#include <map_fragment>','vec2 ud=vMapUv*uA+uB; if(ud.x<0.0||ud.x>1.0||ud.y<0.0||ud.y>1.0)discard; vec4 dd=texture2D(map,ud); if(dd.a<0.5)discard; diffuseColor.rgb*=mix(dd.rgb,texture2D(tSat,vMapUv).rgb,sa);');};
  m.customProgramCacheKey=()=>'m3d15'; d15=new THREE.Mesh(g,m); d15.renderOrder=0; d15.visible=fundo==='declividade'; grp.add(d15);};
 const ovl=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:vtx,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})); ovl.renderOrder=2; grp.add(ovl);
 const satA=()=>chk('m3Sat')?+$('m3SatOp').value/100:0;
 // imagem CBERS-4A (INPE) em blocos: 16 e 8 m em toda a área; 4 e 2 m dentro do município. Carrega conforme a aproximação.
 const IX=await (await fetch(P+'cbers/indice.json?v=1')).json(), tem={}; for(const s in IX.niveis)tem[s]=new Set(IX.niveis[s]);
 const cellM=M.res*S, gp=g.attributes.position.array, gn=g.attributes.normal.array, zmaxK=(M.zmin+Z.reduce((m,v)=>v>m?v:m,0)*M.zscale-base)*km;
 const tileMat=tex=>{const m=new THREE.MeshLambertMaterial({map:tex,transparent:true,depthWrite:false,opacity:satA(),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','if(vMapUv.x<0.0||vMapUv.x>1.0||vMapUv.y<0.0||vMapUv.y>1.0)discard;\n#include <map_fragment>');}; m.customProgramCacheKey=()=>'m3tile'; return m;};
 const tExt=(s,ix,iy)=>{const sz=512*s, xa=IX.x0+ix*sz, yb=IX.y1-iy*sz; return [xa,yb-sz,xa+sz,yb,sz];};
 const tGeo=(s,ix,iy)=>{const [xa,ya,xb,yb,sz]=tExt(s,ix,iy);
  const a0=Math.max(0,Math.floor((xa-M.x0)/cellM)), a1=Math.min(nx-1,Math.ceil((xb-M.x0)/cellM)), b0=Math.max(0,Math.floor((M.y1-yb)/cellM)), b1=Math.min(ny-1,Math.ceil((M.y1-ya)/cellM));
  if(a1<=a0||b1<=b0)return null; const w=a1-a0+1, h=b1-b0+1, ps=new Float32Array(w*h*3), nm=new Float32Array(w*h*3), u=new Float32Array(w*h*2), id=[];
  for(let b=0;b<h;b++)for(let a=0;a<w;a++){const k=b*w+a, q=(b0+b)*nx+(a0+a); ps.set(gp.subarray(3*q,3*q+3),3*k); nm.set(gn.subarray(3*q,3*q+3),3*k);
   u[2*k]=(M.x0+(a0+a)*cellM-xa)/sz; u[2*k+1]=(M.y1-(b0+b)*cellM-ya)/sz;}
  for(let b=0;b<h-1;b++)for(let a=0;a<w-1;a++){const k=b*w+a; id.push(k,k+w,k+1,k+1,k+w,k+w+1);}
  const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.BufferAttribute(ps,3)); ge.setAttribute('normal',new THREE.BufferAttribute(nm,3)); ge.setAttribute('uv',new THREE.BufferAttribute(u,2)); ge.setIndex(id); return ge;};
 const tiles=new Map(), fila=new Set(); let ativos=0, tick=0; const LIM=matchMedia('(pointer:coarse)').matches?48:110;
 const carrega=key=>{ if(tiles.has(key)||fila.has(key)||ativos>=6)return; fila.add(key); ativos++; const [s,r]=key.split('/'), [iy,ix]=r.split('_').map(Number);
  fetch(P+'cbers/'+key+'.webp').then(x=>x.blob()).then(b=>createImageBitmap(b,{imageOrientation:'flipY'})).then(bm=>{
   const ge=tGeo(+s,ix,iy); if(!ge){bm.close&&bm.close(); return;} const t=new THREE.Texture(bm); t.flipY=false; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=ren.capabilities.getMaxAnisotropy(); t.needsUpdate=true;
   const me=new THREE.Mesh(ge,tileMat(t)); me.renderOrder=1; me.visible=false; grp.add(me); tiles.set(key,{me,t,uso:0});}).catch(()=>{}).finally(()=>{fila.delete(key); ativos--; tick=0;});};
 const fr=new THREE.Frustum(), pm=new THREE.Matrix4(), bb=new THREE.Box3(), cw=new THREE.Vector3();
 const dentroRet=(s,ix,iy)=>{const [xa,ya,xb,yb]=tExt(s,ix,iy); return xb>M.x0&&xa<M.x1&&yb>M.y0&&ya<M.y1;};
 const escolher=()=>{ const sa=satA(); if(sa<=0){tiles.forEach(o=>{o.me.visible=false;}); return;}
  pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); cw.copy(cam.position); cw.y/=ex;
  const k=2*Math.tan(cam.fov*Math.PI/360)/(ren.domElement.clientHeight||600), quer=[];
  const visita=(s,ix,iy)=>{ if(!dentroRet(s,ix,iy))return; const key=s+'/'+iy+'_'+ix; if(!tem[s].has(iy+'_'+ix))return;
   const [xa,ya,xb,yb]=tExt(s,ix,iy); bb.min.set(wx(Math.max(xa,M.x0)),0,wz(Math.min(yb,M.y1))); bb.max.set(wx(Math.min(xb,M.x1)),zmaxK*ex,wz(Math.max(ya,M.y0)));
   if(!fr.intersectsBox(bb))return; bb.min.y=0; bb.max.y=zmaxK; const res=bb.distanceToPoint(cw)*1000*k;
   if(s===16&&res>28)return;
   if(s>2&&res<s*0.8){const f=[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>[s/2,ix*2+a,iy*2+b]).filter(c=>dentroRet(...c));
    if(f.every(c=>tem[c[0]].has(c[2]+'_'+c[1]))){f.forEach(c=>visita(...c)); return;}}
   quer.push([s,ix,iy,key,res]);};
  const n16=512*16; for(let iy=0;iy*n16<M.y1-M.y0+n16;iy++)for(let ix=0;ix*n16<M.x1-M.x0+n16;ix++)visita(16,ix,iy);
  quer.sort((a,b)=>b[0]-a[0]||a[4]-b[4]); const mostra=new Set();
  for(const [s,ix,iy,key] of quer){ let ss=s,jx=ix,jy=iy,kk=key;
   while(!tiles.has(kk)){carrega(kk); if(ss===16){kk=null;break;} ss*=2; jx=Math.floor(jx/2); jy=Math.floor(jy/2); kk=ss+'/'+jy+'_'+jx;}
   if(kk)mostra.add(kk);}
  // não desenhar um bloco e o seu "pai" ao mesmo tempo
  for(const kk of [...mostra]){let [s,r]=kk.split('/'), [iy,ix]=r.split('_').map(Number); s=+s; while(s<16){s*=2; ix=Math.floor(ix/2); iy=Math.floor(iy/2); if(mostra.has(s+'/'+iy+'_'+ix)){mostra.delete(kk);break;}}}
  const agora=performance.now(); tiles.forEach((o,kk)=>{o.me.visible=mostra.has(kk); if(o.me.visible){o.uso=agora; o.me.material.opacity=sa;}});
  if(tiles.size>LIM){[...tiles].filter(([kk,o])=>!o.me.visible).sort((a,b)=>a[1].uso-b[1].uso).slice(0,tiles.size-LIM).forEach(([kk,o])=>{grp.remove(o.me); o.me.geometry.dispose(); o.me.material.dispose(); o.t.dispose(); o.t.image.close&&o.t.image.close(); tiles.delete(kk);});}};
 const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
 const chk=id=>$(id).checked;
 const USO=['mascara_moldura.png','uso_1985.png','uso_2025.png'], OV=['o_divisor']; // limite, sub-bacias e rios são linhas vetoriais (ver contornos)
 // contornos vetoriais nítidos (largura em pixels): limite do município e sub-bacias, sobre o relevo
 const LIMV=await (await fetch(P+'limite.json?v=1')).json(), linMats=[];
 const zM=(X,Y)=>{const fx=(X-M.x0)/cellM, fy=(M.y1-Y)/cellM; if(fx<0||fy<0||fx>nx-1||fy>ny-1)return (ezat(X,Y)-base)*km; const a=Math.min(nx-2,Math.floor(fx)), b=Math.min(ny-2,Math.floor(fy)), u=fx-a, v=fy-b, q=b*nx+a, h=k=>gp[3*k+1];
  return (h(q)*(1-u)+h(q+1)*u)*(1-v)+(h(q+nx)*(1-u)+h(q+nx+1)*u)*v;};
 const contorno=(ring,cor,px,ord)=>{const p=[]; for(let k=0;k<ring.length;k++){const [X,Y]=ring[k]; if(k){const [X0,Y0]=ring[k-1], n=Math.ceil(Math.hypot(X-X0,Y-Y0)/40); for(let t=1;t<n;t++){const x=X0+(X-X0)*t/n, y=Y0+(Y-Y0)*t/n; p.push(wx(x),zM(x,y)+0.01,wz(y));}} p.push(wx(X),zM(X,Y)+0.01,wz(Y));}
  const ge=new LineGeometry(); ge.setPositions(p); const m=new LineMaterial({color:cor,linewidth:px,transparent:true,depthWrite:false}); linMats.push(m); const l=new Line2(ge,m); l.computeLineDistances(); l.renderOrder=ord; return l;};
 const gLim=new THREE.Group(), gSub=new THREE.Group();
 for(const r of LIMV){gLim.add(contorno(r,0x1a1405,7,6)); gLim.add(contorno(r,0xffd21f,3.6,7));}
 for(const s of SBJ)for(const r of s.g){gSub.add(contorno(r,0x14202b,3.6,4)); gSub.add(contorno(r,0xffffff,1.6,5));}
 grp.add(gSub); grp.add(gLim);
 // rios traçados pelo relevo de 15 m (assets/maquete3d/rios.json), largura conforme a área drenada; batem com os fundos de vale do relevo e da imagem
 const gRio=new THREE.Group(), rioC=[[],[],[],[]]; grp.add(gRio);
 let RIO=null; const RG=new Map(), rgk=(X,Y)=>Math.floor(X/500)+'_'+Math.floor(Y/500);
 fetch(P+'rios.json?v=2').then(x=>x.json()).then(RJ=>{
  const lk=[]; RJ.c.forEach(tr=>tr.forEach(v=>{let X=RJ.x0+v[0], Y=RJ.y1-v[1]; const p=[[X,Y]]; for(let k=2;k<v.length;k+=2){X+=v[k]; Y-=v[k+1]; p.push([X,Y]);} lk.push(p);}));
  lk.forEach((p,i)=>p.forEach(([X,Y],j)=>{const k=rgk(X,Y); if(!RG.has(k))RG.set(k,[]); RG.get(k).push(i,j);}));
  RIO={lk,d:RJ.d,n:RJ.n,nomes:RJ.nomes};
  const EST=[[0x56b4ff,1.2,0,0],[0x3aa2ff,1.9,0,0],[0x2b93ff,2.8,0x0a2a47,5],[0x1f86ff,3.8,0x0a2a47,6.4]];
  RJ.c.forEach((tr,ci)=>{const p=[];
   for(const v of tr){let X=RJ.x0+v[0], Y=RJ.y1-v[1], zp=zM(X,Y)+0.008;
    for(let k=2;k<v.length;k+=2){const X1=X+v[k], Y1=Y-v[k+1], n=Math.max(1,Math.ceil(Math.hypot(v[k],v[k+1])/60));
     for(let t=1;t<=n;t++){const x=X+(X1-X)*t/n, y=Y+(Y1-Y)*t/n, z=zM(x,y)+0.008; p.push(wx(X+(X1-X)*(t-1)/n),zp,wz(Y-(Y-Y1)*(t-1)/n),wx(x),z,wz(y)); zp=z;}
     X=X1; Y=Y1;}}
   const ge=new LineSegmentsGeometry(); ge.setPositions(p); const fw=view.clientWidth<600?0.75:1, [cor,px0,hc,hpx0]=EST[ci], px=px0*fw, hpx=hpx0*fw;
   if(hc){const mh=new LineMaterial({color:hc,linewidth:hpx,transparent:true,opacity:.85,depthWrite:false}); linMats.push(mh); const lh=new LineSegments2(ge,mh); lh.renderOrder=2; gRio.add(lh); rioC[ci].push(lh);}
   const m=new LineMaterial({color:cor,linewidth:px,transparent:true,depthWrite:false}); linMats.push(m); const l=new LineSegments2(ge,m); l.renderOrder=3; gRio.add(l); rioC[ci].push(l);});
  linMats.forEach(m=>m.resolution.set(view.clientWidth||1,view.clientHeight||1)); contornos();});
 // caminho da água: desce pelo relevo até o córrego mais próximo e segue a rede até sair da área
 const gAg=new THREE.Group(); grp.add(gAg);
 const perto=(X,Y,r)=>{let b=null,bd=r*r; const a0=Math.floor((X-r)/500), a1=Math.floor((X+r)/500), b0=Math.floor((Y-r)/500), b1=Math.floor((Y+r)/500);
  for(let a=a0;a<=a1;a++)for(let c=b0;c<=b1;c++){const q=RG.get(a+'_'+c); if(!q)continue; for(let t=0;t<q.length;t+=2){const [x,y]=RIO.lk[q[t]][q[t+1]], d=(x-X)**2+(y-Y)**2; if(d<bd){bd=d; b=[q[t],q[t+1]];}}} return b;};
 const noLim=(X,Y)=>LIMV.some(r=>dentroPol(X,Y,r));
 // devolve os pontos, os nomes com a posição em que começam (marcas), o ponto de saída do município e a sub-bacia final
 const caminhoAgua=(X,Y)=>{ if(!RIO)return {erro:'A rede de rios ainda está carregando. Tente de novo em instantes.'};
  const pts=[[X,Y]]; let s=null;
  for(let n=0;n<120&&!(s=perto(X,Y,90));n++){let bz=zM(X,Y), bx=null; for(let a=0;a<8;a++){const x=X+60*Math.cos(a*Math.PI/4), y=Y+60*Math.sin(a*Math.PI/4), z=zM(x,y); if(z<bz){bz=z; bx=[x,y];}} if(!bx)break; X=bx[0]; Y=bx[1]; pts.push([X,Y]);}
  if(!s)s=perto(X,Y,800); if(!s)return {erro:'Não encontrei um curso d’água perto deste ponto.'};
  const marcas=[], vis=new Set(); let [k,j]=s, saiuI=null; const dentro=noLim(X,Y);
  while(k>=0&&!vis.has(k)){vis.add(k); const p=RIO.lk[k], nm=RIO.n[k]!=null?RIO.nomes[RIO.n[k]]:null; if(nm&&(!marcas.length||marcas[marcas.length-1].n!==nm))marcas.push({n:nm,i:pts.length});
   for(let t=j;t<p.length;t++){pts.push(p[t]); if(dentro&&saiuI===null&&!noLim(p[t][0],p[t][1]))saiuI=pts.length-1;} k=RIO.d[k]; j=1;}
  marcas.forEach(m=>{m.i=Math.min(m.i,pts.length-1);});
  let sub=null; for(let t=pts.length-1;t>=0&&!sub;t-=5){const [x,y]=pts[t]; sub=SBJ.find(o=>o.g.some(r=>dentroPol(x,y,r)));}
  const [ux,uy]=pts[pts.length-1], borda=!SBJ.some(o=>o.g.some(r=>dentroPol(ux,uy,r)))||Math.min(ux-M.x0,M.x1-ux,uy-M.y0,M.y1-uy)<600;
  return {pts,marcas,nomes:marcas.map(m=>m.n),saiuI,sub,borda};};
 const trilha=pts=>{const l=[contorno(pts,0x3b1300,9,8),contorno(pts,0xff8a1f,5,9)]; l.forEach(x=>{x.frustumCulled=false; gAg.add(x);}); linMats.forEach(m=>m.resolution.set(view.clientWidth||1,view.clientHeight||1)); return l;};
 const limpaAg=()=>{gAg.children.forEach(o=>{o.geometry.dispose(); o.material.dispose(); const i=linMats.indexOf(o.material); if(i>=0)linMats.splice(i,1);}); gAg.clear();};
 // unidades de conservação (assets/maquete3d/ucs.json): contornos e nomes, carregados ao ligar a camada
 const gUc=new THREE.Group(); grp.add(gUc); let UCS=null;
 const ucs=async on=>{ if(on&&!UCS){UCS=(await (await fetch(P+'ucs.json?v=1')).json()).ucs;
   const COR={federal:0x7be37b,estadual:0x3ccf5a,municipal:0xb6f25c,RPPN:0x2fe0c0};
   for(const u of UCS){for(const r of u.g){gUc.add(contorno(r,0x0b2410,5.2,4)); gUc.add(contorno(r,COR[u.e]||0x3ccf5a,2.4,5));}
    const d=document.createElement('div'); d.className='m3-lb m3-uc'; d.textContent=u.n; box.appendChild(d);
    lab.push({d,k:'uc',p:2.8,v:new THREE.Vector3(wx(u.c[0]),zM(u.c[0],u.c[1])+0.03,wz(u.c[1]))});}
   lab.sort((a,b)=>a.p-b.p); linMats.forEach(m=>m.resolution.set(view.clientWidth||1,view.clientHeight||1));}
  gUc.visible=on; if(on)ro.textContent='Unidades de conservação no município: federais, estaduais, municipais e RPPNs. Clique dentro de uma para ver o nome. Fonte: IDE-Sisema (IEF, ICMBio) e Prefeitura (IDE-OP).'; fleg();};
 const ucDe=(X,Y)=>!UCS||!chk('m3_ucs')?'':UCS.filter(u=>u.g.some(r=>dentroPol(X,Y,r))).map(u=>` · ${u.n} (UC ${u.e==='RPPN'?'particular, RPPN':u.e}${u.gr?', '+u.gr.toLowerCase():''})`).join('');
 const contornos=()=>{gLim.visible=chk('m3_limite'); gSub.visible=chk('m3_subbacias'); gRio.visible=chk('m3_rios');};
 const ro=$('m3Readout'); let job=0, fc=null, fcx=null, mask=null;
 let pronto=false, abre=false;
 async function paint(){ const my=++job; ro.textContent='Montando as camadas…';
  // o fundo e as camadas podem mudar enquanto as imagens baixam: guarda o que valia ao começar
  const cores=chk('m3_uso')||chk('m3_urb'), sobre=OV.filter(o=>chk('m3'+o.slice(1)));
  let ruas=null; if(fundo==='ruas'){try{ruas=await (geral||(geral=mapaGeral({url:RUAS,M,w:tc.width,h:tc.height,ll2utm})));}catch(e){geral=null; if(my!==job)return; $('m3Leg').textContent='O mapa de ruas não respondeu. Tente de novo mais tarde.';} if(my!==job)return;}
  const fim=ruas||await img('f_'+(fundo==='ruas'?'neutro':fundo)+'.jpg'); for(const o of sobre)await img(o+'.png');
  if(cores)await Promise.all(USO.map(data));
  if(my!==job)return;
  // fora da moldura das bacias, o mesmo relevo do entorno; dentro, o fundo escolhido
  const eim=await img('entorno_textura.jpg'); if(my!==job)return;
  if(!fc){fc=document.createElement('canvas'); fc.width=tc.width; fc.height=tc.height; fcx=fc.getContext('2d');
   const mb=await img('mascara_moldura.png'), mc=document.createElement('canvas'); mc.width=mb.width; mc.height=mb.height; const mcx=mc.getContext('2d',{willReadFrequently:true}); mcx.drawImage(mb,0,0);
   const md=mcx.getImageData(0,0,mc.width,mc.height); for(let k=0;k<md.data.length;k+=4){md.data[k+3]=md.data[k]>200?255:0;} mcx.putImageData(md,0,0); mask=mc;}
  tcx.drawImage(eim,(M.x0-E.x0)/100,(E.y1-M.y1)/100,(M.x1-M.x0)/100,(M.y1-M.y0)/100,0,0,tc.width,tc.height);
  fcx.globalCompositeOperation='copy'; fcx.drawImage(fim,0,0); fcx.globalCompositeOperation='destination-in'; fcx.drawImage(mask,0,0,fc.width,fc.height);
  tcx.drawImage(fc,0,0); if(ruas)tcx.drawImage(ruas,0,0);
  // satélite por cima do fundo, com a opacidade escolhida (dentro e no entorno)
  const sa=chk('m3Sat')?+$('m3SatOp').value/100:0;
  if(sa>0){const si=await img('cbers/base30.jpg'); if(my!==job)return; tcx.globalAlpha=sa; tcx.drawImage(si,0,0,tc.width,tc.height); tcx.globalAlpha=1;}
  if(oc.width!==eim.width){oc.width=eim.width; oc.height=eim.height; etx.dispose();}
  ocx.drawImage(eim,0,0);
  if(sa>0){const se=await img('entorno_satelite.jpg'); if(my!==job)return; ocx.globalAlpha=sa; ocx.drawImage(se,0,0,oc.width,oc.height); ocx.globalAlpha=1;}
  etx.needsUpdate=true;
  vcx.clearRect(0,0,vc.width,vc.height);
  if(cores){ const im=vcx.createImageData(vc.width,vc.height), q=im.data, A=dataCache[USO[0]], u85=dataCache[USO[1]], u25=dataCache[USO[2]], ua=ano==='1985'?u85:u25;
   const col=[[0,0,0],...CL.map(c=>hex(c.c))], en=[false,...on], U=chk('m3_uso'), R=chk('m3_urb');
   for(let k=0;k<q.length;k+=4){ let c=null; const w=A[k]/255;
    if(R&&u85[k]===6)c=[122,20,16]; else if(R&&u25[k]===6)c=[242,153,46];
    else if(U){const v=ua[k]; if(v&&en[v])c=col[v];}
    if(c){q[k]=c[0]; q[k+1]=c[1]; q[k+2]=c[2]; q[k+3]=Math.round(255*(0.78*w+0.12));}}
   vcx.putImageData(im,0,0);}
  let temOv=cores; for(const o of sobre){vcx.drawImage(cache[o+'.png'],0,0); temOv=true;}
  contornos(); ovl.visible=temOv; vtx.needsUpdate=true; tick=0;
  tx.needsUpdate=true; mat.needsUpdate=true; if(!pronto){pronto=true; const l=$('m3Load'); if(l)l.remove(); if(abre)abertura();}
  if(ro.textContent==='Montando as camadas…')ro.textContent=matchMedia('(pointer:coarse)').matches?'Um dedo gira; dois dedos movem e aproximam. Toque no relevo para ver a altitude.':'Arraste para girar, clique com o botão direito e arraste para mover o mapa, role para aproximar. Clique no relevo para ver a altitude.';}
 const ul=$('m3Cls');
 ul.innerHTML=CL.map((c,i)=>`<li><label><input type="checkbox" id="m3c${i}" checked><span class="m3-sw" style="background:${c.c}"></span><span class="m3-n"></span><span class="m3-km" id="m3k${i}"></span></label></li>`).join('');
 CL.forEach((c,i)=>{ul.children[i].querySelector('.m3-n').textContent=c.n;});
 const kms=()=>CL.forEach((c,i)=>{$('m3k'+i).textContent=c.km2[ano].toLocaleString('pt-BR')+' km²';}); kms();
 ul.addEventListener('change',e=>{on[+e.target.id.slice(3)]=e.target.checked; paint();});
 const setAll=v=>{on.fill(v); CL.forEach((c,i)=>{$('m3c'+i).checked=v;}); paint();};
 $('m3Todas').onclick=()=>setAll(true); $('m3Nenhuma').onclick=()=>setAll(false);
 const setAno=a=>{ano=a; $('m3y2025').setAttribute('aria-pressed',a==='2025'); $('m3y1985').setAttribute('aria-pressed',a==='1985'); kms(); paint();};
 $('m3y2025').onclick=()=>setAno('2025'); $('m3y1985').onclick=()=>setAno('1985');
 const dica=()=>{$('m3Dica').textContent=(chk('m3_uso')||chk('m3_urb'))&&(fundo!=='neutro'||satCobre())?'Dica: com o fundo "Relevo cinza" as cores do MapBiomas ficam mais fáceis de ler.':'';};
 const fleg=()=>{const [t,h]=satCobre()?['Legenda','']:FLEG[fundo], n=$('m3Ovl').querySelectorAll('li:not([hidden]) input:checked').length+$('m3Agua').querySelectorAll('input:checked').length; $('m3SoN').textContent=n?n+' ligada'+(n>1?'s':''):''; const o=[chk('m3_limite')&&ln('#ffd21f','Limite de Ouro Preto','box-shadow:0 1px 0 #1a1405'),(chk('m3_subbacias')||fundo==='subbacias')&&ln('#fff','Sub-bacias','box-shadow:0 0 0 1px #14202b'),chk('m3_rios')&&ln('#2b93ff','Rios','box-shadow:0 0 0 1px #0a2a47'),chk('m3_ucs')&&ln('#3ccf5a','Unidades de conservação','box-shadow:0 0 0 1px #0b2410'),chk('m3_cor')&&ln('#2fa8ff','Córregos com nome')+ln('#ff2d2d','Provavelmente cobertos')].filter(Boolean).join('');
  $('m3FLeg').hidden=satCobre()&&!n; $('m3FLegT').textContent=t; $('m3FLegB').innerHTML=h+(o?(h?'<hr>':'')+'<ul>'+o+'</ul>':'');};
 if(matchMedia('(max-width:860px)').matches)$('m3FLeg').open=false;
 // o satélite é um fundo como os outros; por baixo dele fica o relevo cinza, mais leve que a declividade. A mistura dos dois está em "Ajustes do 3D"
 const satCobre=()=>satA()>=.6;
 const marcaFundo=()=>{const k=satCobre()?'satelite':fundo; document.querySelectorAll('#m3Fundo button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k)); $('m3Leg').innerHTML=satCobre()?'':LEG[fundo]; dica(); fleg();};
 const setFundo=k=>{fundo=k; marcaFundo(); paint();};
 const setSat=v=>{$('m3Sat').checked=v>0; if(v>0)$('m3SatOp').value=v; $('m3SatV').textContent=$('m3SatOp').value+'%';};
 $('m3Fundo').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return; if(b.dataset.k==='satelite'){setSat(90); setFundo('neutro');} else{setSat(0); setFundo(b.dataset.k);}});
 let satT=0; $('m3SatOp').addEventListener('input',e=>{$('m3SatV').textContent=e.target.value+'%'; if(!chk('m3Sat'))$('m3Sat').checked=true; marcaFundo(); clearTimeout(satT); satT=setTimeout(paint,60);});
 $('m3Sat').addEventListener('change',()=>{marcaFundo(); paint();});
 $('m3Ovl').addEventListener('change',fleg);
 $('m3Ovl').addEventListener('change',e=>{ if(e.target.id==='m3_ucs'){ucs(e.target.checked); return;} if(e.target.id==='m3_uso'){$('m3Uso').hidden=!e.target.checked; } dica(); paint();});
 let ex=1.5; const setEx=v=>{ex=v; grp.scale.y=v; $('m3Exv').textContent=v.toFixed(1).replace('.',',')+'×';};
 $('m3Ex').addEventListener('input',e=>setEx(+e.target.value)); setEx(1.5);

 // rótulos
 const box=$('m3Labels'); let showL=true;
 const lab=L.map(o=>{const i=(o.x-M.x0)/M.res, j=(M.y1-o.y)/M.res, dentro=!(i<0||j<0||i>M.W-1||j>M.H-1);
  if(!dentro&&(o.x<E.x0||o.x>E.x1||o.y<E.y0||o.y>E.y1))return null;
  const d=document.createElement('div'); d.className='m3-lb m3-'+o.k; d.textContent=o.n; box.appendChild(d);
  const zz=dentro?zat(Math.round(i),Math.round(j)):ezat(o.x,o.y);
  return {d,k:o.k,p:{sede:0,dist:1,pico:2,sub:2.5,viz:3,rio:3.6-(o.o||0)*0.05,alto:4,baixo:4}[o.k],v:new THREE.Vector3(wx(o.x),(zz-base)*km,wz(o.y))};}).filter(Boolean).sort((a,b)=>a.p-b.p);
 // Córregos da Sede (dados/corregos_sede.json): linhas sobre o relevo, nomes e trechos provavelmente cobertos
 let COR=null, corG=null, corQ=false, corVoa=false, corVivo=false; // corQ: ligada ou não; a câmera só voa até a Sede quando a pessoa liga a camada já no 3D ou vem da aba Córregos da Sede
  const corF=[];
 const zMesh=(X,Y)=>{const fx=(X-M.x0)/cellM, fy=(M.y1-Y)/cellM, a=Math.max(0,Math.min(nx-2,Math.floor(fx))), b=Math.max(0,Math.min(ny-2,Math.floor(fy))), u=fx-a, v=fy-b, q=b*nx+a;
  const h=(k)=>gp[3*k+1]; return (h(q)*(1-u)+h(q+1)*u)*(1-v)+(h(q+nx)*(1-u)+h(q+nx+1)*u)*v;};
 // faixa plana sobre o relevo (largura em metros), mais visível que uma linha de 1 pixel
 const corLinha=(g,mat,w)=>{const pts=[]; let ant=null;
  for(const [lon,lat] of g){const [X,Y]=ll2utm(lat,lon); if(ant){const n=Math.ceil(Math.hypot(X-ant[0],Y-ant[1])/20); for(let t=1;t<n;t++){const x=ant[0]+(X-ant[0])*t/n, y=ant[1]+(Y-ant[1])*t/n; pts.push([wx(x),zMesh(x,y)+0.012,wz(y)]);}}
   pts.push([wx(X),zMesh(X,Y)+0.012,wz(Y)]); ant=[X,Y];}
  const n=pts.length, ps=new Float32Array(n*6), id=[], h=w/2000;
  for(let k=0;k<n;k++){const a=pts[Math.max(0,k-1)], c=pts[Math.min(n-1,k+1)]; let tx=c[0]-a[0], tz=c[2]-a[2]; const l=Math.hypot(tx,tz)||1; tx/=l; tz/=l;
   const p=pts[k]; ps.set([p[0]-tz*h,p[1],p[2]+tx*h,p[0]+tz*h,p[1],p[2]-tx*h],6*k); if(k)id.push(2*k-2,2*k-1,2*k,2*k-1,2*k+1,2*k);}
  const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.BufferAttribute(ps,3)); ge.setIndex(id);
  const me=new THREE.Mesh(ge,mat); me.renderOrder=3; return me;};
 const fita=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
 async function corregos(on,voa){
  if(on&&!COR){ro.textContent='Carregando os córregos da Sede…'; COR=await (await fetch('dados/corregos_sede.json?v=1')).json();
   corG=new THREE.Group(); const mN=fita(0x2fa8ff,1), mS=fita(0xe3f4ff,.8), mK=fita(0xff2d2d,1);
   for(const f of COR.f){corG.add(corLinha(f.g,f.i>=0?mN:mS,f.i>=0?14:7)); corF.push({i:f.i,p:f.g.map(([lo,la])=>ll2utm(la,lo))});}
   for(const k of COR.k){const m=corLinha(k.g,mK,9); m.renderOrder=4; corG.add(m);}
   grp.add(corG);
   for(const [i,lo,la] of COR.lab){const [X,Y]=ll2utm(la,lo), d=document.createElement('div'); d.className='m3-lb m3-cor'; d.textContent=COR.c[i].n; box.appendChild(d);
    lab.push({d,k:'cor',p:3.5,v:new THREE.Vector3(wx(X),zMesh(X,Y)+0.02,wz(Y))});}
   lab.sort((a,b)=>a.p-b.p);
   ro.textContent='Córregos da Sede: azul = com nome nas fontes; branco = nome a confirmar; vermelho = provavelmente coberto ou canalizado (estimativa). Clique num córrego para ver o nome e a fonte.';}
  if(corG)corG.visible=on;
  if(corG)corG.visible=on=corQ; if(on&&voa&&!(performance.now()-linkAt<8000)){const t=ctl.target, [X,Y]=ll2utm(-20.3855,-43.5045), d=cam.position.distanceTo(t); if(d>30||Math.hypot(t.x-wx(X),t.z-wz(Y))>6){const zz=zMesh(X,Y)*ex, a=50*Math.PI/180, dd=9; ctl.target.set(wx(X),zz,wz(Y)); cam.position.set(wx(X),zz+dd*Math.cos(a),wz(Y)+dd*Math.sin(a)); ctl.update();}}}
 const FN={pmrr:'Prefeitura, PMRR 2024',zap:'Prefeitura, hidrografia ZAP 2024',igam:'IGAM',ana:'ANA'};
 const corPerto=(X,Y)=>{ if(!corG||!corG.visible)return ''; let best=null, bd=45;
  for(const f of corF)for(let k=1;k<f.p.length;k++){const [ax,ay]=f.p[k-1], [bx,by]=f.p[k], dx=bx-ax, dy=by-ay, L2=dx*dx+dy*dy||1, t=Math.max(0,Math.min(1,((X-ax)*dx+(Y-ay)*dy)/L2)), d=Math.hypot(X-ax-t*dx,Y-ay-t*dy); if(d<bd){bd=d; best=f;}}
  if(!best)return ''; if(best.i<0)return ' · Córrego sem nome nas fontes (nome a confirmar)';
  const c=COR.c[best.i]; return ` · ${c.n} (nome: ${c.f.map(k=>FN[k]).join('; ')}${c.h?'; nome histórico citado em 1809/1888':''})`;};
 // Água e saneamento (dados/agua_3d.json): pontos clicáveis por camada
 const pinBox=$('m3Pins'), pins=[], AG=await (await fetch('dados/agua_3d.json?v=1')).json();
 $('m3Agua').innerHTML=AG.camadas.map(c=>`<li><label><input type="checkbox" data-ag="${c.id}"><span class="m3-pin" style="background:${c.cor}"></span><span class="m3-n"></span> <span class="m3-km">${c.itens.length}</span></label></li>`).join('');
 AG.camadas.forEach((c,i)=>{$('m3Agua').children[i].querySelector('.m3-n').textContent=c.nome;
  for(const [lo,la,n,det] of c.itens){const [X,Y]=ll2utm(la,lo); const d=document.createElement('button'); d.type='button'; d.className='m3-pt'; d.style.background=c.cor; d.hidden=true;
   d.title=n; d.setAttribute('aria-label',n); d.onclick=()=>{ro.textContent=`${c.nome.replace(/ \(.*\)$/,'')}: ${n}${det?' · '+det:''}`;}; pinBox.appendChild(d);
   const dentro=X>M.x0&&X<M.x1&&Y>M.y0&&Y<M.y1; pins.push({d,c:c.id,v:new THREE.Vector3(wx(X),(dentro?zMesh(X,Y):(ezat(X,Y)-base)*km)+0.015,wz(Y))});}});
 const agOn=new Set();
 $('m3Agua').addEventListener('change',e=>{const k=e.target.dataset.ag; if(!k)return; e.target.checked?agOn.add(k):agOn.delete(k); fleg();
  pins.forEach(o=>{if(o.c===k)o.d.hidden=!e.target.checked;});
  if(e.target.checked)ro.textContent='Clique num ponto para ver o nome e os dados. Fonte: '+AG.fontes+'.';});
 $('m3Tg').onclick=()=>{showL=!showL; $('m3Tg').setAttribute('aria-pressed',showL); box.style.display=showL?'':'none';};
 // altitude no clique
 // perfil do terreno entre dois pontos (altitude do GEM-15 em células de 60 m, interpolada)
 const zb=(X,Y)=>{const fx=Math.min(M.W-1.001,Math.max(0,(X-M.x0)/M.res)), fy=Math.min(M.H-1.001,Math.max(0,(M.y1-Y)/M.res)), i=Math.floor(fx), j=Math.floor(fy), u=fx-i, v=fy-j;
  return (zat(i,j)*(1-u)+zat(i+1,j)*u)*(1-v)+(zat(i,j+1)*(1-u)+zat(i+1,j+1)*u)*v;};
 const gPf=new THREE.Group(); grp.add(gPf); let perfOn=false, pA=null; const pfLab=[];
 const pfLimpa=()=>{gPf.children.forEach(o=>{o.geometry.dispose(); o.material.dispose(); const i=linMats.indexOf(o.material); if(i>=0)linMats.splice(i,1);}); gPf.clear();
  pfLab.forEach(o=>{o.d.remove(); const i=lab.indexOf(o); if(i>=0)lab.splice(i,1);}); pfLab.length=0;};
 const pfMarca=(X,Y,t)=>{const d=document.createElement('div'); d.className='m3-lb m3-pf'; d.textContent=t; box.appendChild(d); const o={d,k:'pf',p:-1,v:new THREE.Vector3(wx(X),zM(X,Y)+0.03,wz(Y))}; lab.unshift(o); pfLab.push(o);};
 const perfil=(A,B)=>{const D=Math.hypot(B[0]-A[0],B[1]-A[1]), n=Math.max(2,Math.min(400,Math.ceil(D/30))), zs=[];
  for(let k=0;k<=n;k++)zs.push(zb(A[0]+(B[0]-A[0])*k/n,A[1]+(B[1]-A[1])*k/n));
  let sobe=0, desce=0; for(let k=1;k<zs.length;k++){const dz=zs[k]-zs[k-1]; if(dz>0)sobe+=dz; else desce-=dz;}
  const mn=Math.min(...zs), mx=Math.max(...zs), pad=Math.max(10,(mx-mn)*0.1), lo=mn-pad, hi=mx+pad, X=k=>(k/n*400).toFixed(1), Y=z=>(118-(z-lo)/(hi-lo)*112).toFixed(1);
  const pl=zs.map((z,k)=>X(k)+','+Y(z)).join(' ');
  $('m3PerfS').innerHTML=`<polygon points="0,120 ${pl} 400,120" fill="rgba(122,47,208,.18)"/><polyline points="${pl}" fill="none" stroke="#7a2fd0" stroke-width="2" vector-effect="non-scaling-stroke"/>`
   +`<text x="4" y="12" font-size="11" fill="currentColor">${Math.round(mx).toLocaleString('pt-BR')} m</text><text x="4" y="114" font-size="11" fill="currentColor">${Math.round(mn).toLocaleString('pt-BR')} m</text>`;
  const f=v=>Math.round(v).toLocaleString('pt-BR');
  $('m3PerfT').textContent=`${(D/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})} km em linha reta · de ${f(zs[0])} m a ${f(zs[zs.length-1])} m · sobe ${f(sobe)} m e desce ${f(desce)} m no caminho. Altitude do GEM-15 (células de 60 m); serve para leitura, não para projeto.`;
  gPf.add(contorno([A,B],0x22073d,6,10)); gPf.add(contorno([A,B],0xc59bff,3,11)); linMats.forEach(m=>m.resolution.set(view.clientWidth||1,view.clientHeight||1));
  $('m3Perf').hidden=false; view.parentElement.classList.add('m3-perfon');};
 const perfModo=on=>{perfOn=on; pA=null; $('m3PerfB').setAttribute('aria-pressed',on); if(on){pfLimpa(); $('m3Perf').hidden=true; view.parentElement.classList.remove('m3-perfon'); ro.textContent='Perfil do terreno: toque no ponto inicial (A).';}};
 $('m3PerfB').onclick=()=>perfModo(!perfOn);
 $('m3PerfX').onclick=()=>{pfLimpa(); $('m3Perf').hidden=true; view.parentElement.classList.remove('m3-perfon'); if(perfOn)perfModo(false);};
 const ray=new THREE.Raycaster(), mv=new THREE.Vector2(); let down=null;
 ren.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});
 ren.domElement.addEventListener('pointerup',e=>{ if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
  const rc=ren.domElement.getBoundingClientRect(); mv.set((e.clientX-rc.left)/rc.width*2-1,-(e.clientY-rc.top)/rc.height*2+1);
  ray.setFromCamera(mv,cam); const hit=ray.intersectObjects([terr,outer])[0]; if(!hit)return;
  if(hit.object===outer){const X=E.x0+hit.uv.x*E.W*E.res, Y=E.y1-(1-hit.uv.y)*E.H*E.res; ro.textContent=`Fora da área estudada. Altitude: cerca de ${Math.round(ezat(X,Y)).toLocaleString('pt-BR')} m (Copernicus, células de 300 m)`; return;}
  if(GOTA.esperando()){GOTA.soltar(M.x0+hit.uv.x*(M.W-1)*M.res,M.y1-(1-hit.uv.y)*(M.H-1)*M.res); return;}
  const i=Math.round(hit.uv.x*(M.W-1)), j=Math.round((1-hit.uv.y)*(M.H-1));
  if(!perfOn)ESP.clique(e.clientX-rc.left,e.clientY-rc.top,M.x0+hit.uv.x*(M.W-1)*M.res,M.y1-(1-hit.uv.y)*(M.H-1)*M.res);
  if(perfOn){const P2=[M.x0+hit.uv.x*(M.W-1)*M.res, M.y1-(1-hit.uv.y)*(M.H-1)*M.res];
   if(!pA){pA=P2; pfMarca(P2[0],P2[1],'A'); ro.textContent='Perfil do terreno: agora toque no ponto final (B).';}
   else{pfMarca(P2[0],P2[1],'B'); perfil(pA,P2); perfModo(false); $('m3PerfB').setAttribute('aria-pressed',false); ro.textContent='Perfil pronto. Para medir outro, toque de novo no botão do perfil.';}
   return;}
  const sb=subDe(M.x0+i*M.res,M.y1-j*M.res), Xc=M.x0+hit.uv.x*(M.W-1)*M.res, Yc=M.y1-(1-hit.uv.y)*(M.H-1)*M.res; ro.textContent=`Altitude neste ponto: cerca de ${Math.round(zat(i,j)).toLocaleString('pt-BR')} m (GEM-15, média em células de 60 m)`+(sb?` · ${sb}`:'')+corPerto(Xc,Yc)+ucDe(Xc,Yc); acao=[Xc,Yc];});
 // satélite mais nítido ao chegar perto (só com chave): ver js/satelite.js e js/satelite3d.js
 const blocosDe=o=>criarPerto({THREE,grp,ren,cam,M,gp,gn,nx,ny,cellM,wx,wz,zM,utm2ll,ll2utm,...o});
 const PERTO=blocosDe({url:window.PSSat&&PSSat.url,zMin:16,z1:18,topo:1.7,fino:true}), VIAS=blocosDe({url:RUAS,zMin:13,z1:18,topo:26});
 const cred=t=>{const c=$('m3Cred'); if(c.dataset.t===t)return; c.dataset.t=t; c.hidden=!t; c.textContent=t;};
 // camadas do painel único (js/webgis.js) aplicadas sobre o relevo: ver js/camadas3d.js
 const ESP=criarEspelho({THREE,g,grp,ren,cam,ctl,view,M,Wm:(M.W-1)*M.res,Hm:(M.H-1)*M.res,wx,wz,zM,ex:()=>ex,ll2utm,utm2ll,dentroPol,aviso:t=>{ro.textContent=t;}});
 const PARES=[['lim','m3_limite'],['rv','m3_rios'],['bac','m3_subbacias'],['cds','m3_cor']]; let pend=null, estreou=false;
 const espelha=()=>{const P2=window.PSMapa; if(!P2)return; if(pend){const f=pend; pend=null; f(P2);} PARES.forEach(([a,b])=>{$(b).checked=P2.tem(a);}); {const q=chk('m3_cor'), a=sec.classList.contains('on'); if(q!==corQ){corQ=q; corregos(q,corVoa||(a&&corVivo));} corVoa=false; if(a)corVivo=true;} contornos(); fleg(); if(sec.classList.contains('on'))ESP.refaz();};
 const noPronto=f=>{if(window.PSMapa){f(window.PSMapa); espelha();} else pend=f;};
 document.addEventListener('pscamadas',espelha);
 // ir a um endereço, ponto ou distrito escolhido na busca
 let alvo=null; const marcaAlvo=(X,Y,t)=>{if(!alvo){const d=document.createElement('div'); d.className='m3-lb m3-sede m3-alvo'; box.appendChild(d); alvo={d,k:'alvo',p:-2,v:new THREE.Vector3()}; lab.unshift(alvo);} alvo.d.textContent=t; alvo.w=0; alvo.v.set(wx(X),zM(X,Y)+0.03,wz(Y));};
 document.addEventListener('psvai',e=>{const q=e.detail; if(q.distrito){const o=DST.find(x=>q.distrito==='Sede'?x.k==='sede':x.n===q.distrito); if(o){voar(o.x,o.y,o.k==='sede'?10:12); ro.textContent=o.n+'.'; return;}}
  const [X,Y]=ll2utm(q.la,q.lo); if(!(X>M.x0&&X<M.x1&&Y>M.y0&&Y<M.y1)){ro.textContent='Este ponto fica fora da área do mapa.'; return;}
  paraGiro(); voar(X,Y,q.distrito?12:3.5); marcaAlvo(X,Y,q.nome||q.distrito||'Ponto escolhido'); ro.textContent=(q.nome||'Ponto escolhido')+`. Altitude: cerca de ${Math.round(zb(X,Y)).toLocaleString('pt-BR')} m.`; acao=[X,Y];});
 $('m3Gps').onclick=()=>{if(window.PSMapa)window.PSMapa.onde($('m3Gps'));};
 // ações do ponto clicado: Ficha do Lugar (no 2D) e caminho da água
 let acao=null, pto=null; new MutationObserver(()=>{$('m3Acts').hidden=!acao; pto=acao; acao=null;}).observe(ro,{childList:true,characterData:true,subtree:true});
 $('m3Fx').onclick=()=>{if(!pto)return; const [la,lo]=utm2ll(pto[0],pto[1]); location.hash=`#mapa?c=${la.toFixed(5)},${lo.toFixed(5)},16&f=${la.toFixed(5)},${lo.toFixed(5)}`;};
 $('m3Agua2').onclick=()=>{if(pto)GOTA.soltar(pto[0],pto[1]);};
 // Siga a gota: a viagem da água com a câmera junto (js/gota3d.js)
 // o centro fica deslocado porque o cartão cobre o canto de baixo da vista
 const enquadrar=p=>{let a=1e9,b=-1e9,c=1e9,d=-1e9; for(const [x,y] of p){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y);} const X=(a+b)/2, Y=(c+d)/2, r=Math.max(3,Math.hypot(b-a,d-c)/2000), k=1.35*r/Math.tan(cam.fov*Math.PI/360)/Math.min(1,cam.aspect), cel=view.clientWidth<700, t=new THREE.Vector3(wx(X)-(cel?0:r*.75),0,wz(Y)+r*(cel?1.1:.6));; voo={t0:performance.now(),ms:1800,p0:cam.position.clone(),g0:ctl.target.clone(),g1:t,p1:new THREE.Vector3(t.x,k*.95,t.z+k*.6)};};
 const GOTA=criarGota({THREE,cam,ctl,view,scene,M,wx,wz,zM,altBase:base,ex:()=>ex,caminho:caminhoAgua,trilha,limpaTrilha:limpaAg,agua:AG,ll2utm,utm2ll,lugares:DST,limite:LIMV,dentroPol,enquadrar});
 const size=()=>{const w=view.clientWidth,h=view.clientHeight; if(!w||!h)return; ren.setSize(w,h,false); linMats.forEach(m=>m.resolution.set(w,h)); cam.aspect=w/h; cam.updateProjectionMatrix();};
 new ResizeObserver(size).observe(view); size(); home();
 setFundo('neutro'); setTimeout(()=>{const l=$('m3Load'); if(l)l.remove();},9000); // sai quando as camadas ficam prontas (paint); 9 s é o limite
 const v3=new THREE.Vector3();
  // abertura: na primeira visita, a câmera desce do alto até uma vista oblíqua da serra e gira devagar até o primeiro toque
 const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const vistaSerra=()=>cam.aspect<1?{g:new THREE.Vector3(3,0.5,2),p:new THREE.Vector3(27,74,102)}:{g:new THREE.Vector3(3,0.6,0),p:new THREE.Vector3(23,17,50).multiplyScalar(Math.max(1,1.3/cam.aspect))};
 $('m3Reset').onclick=()=>{const o=vistaSerra(); voo={t0:performance.now(),ms:calmo?1:1400,p0:cam.position.clone(),g0:ctl.target.clone(),g1:o.g,p1:o.p};};
 const pedeAbertura=()=>{if(pronto)abertura(); else abre=true;};
 const paraGiro=()=>{ctl.autoRotate=false;};
 function abertura(){abre=false; const o=vistaSerra(); if(calmo){cam.position.copy(o.p); ctl.target.copy(o.g); ctl.update(); return;}
  home(); voo={t0:performance.now()+500,ms:4200,p0:cam.position.clone(),g0:ctl.target.clone(),g1:o.g,p1:o.p}; ctl.autoRotateSpeed=-0.35; ctl.autoRotate=true; setTimeout(paraGiro,45000);}
 for(const e of ['pointerdown','wheel','keydown'])view.addEventListener(e,()=>{abre=false; if(ctl.autoRotate){paraGiro(); voo=null; ctl.enableDamping=true;}},{capture:true,passive:true});
 // troca 2D <-> 3D: mesmo centro e escala (window.PSVista é escrito pelo mapa 2D e por esta vista)
 const tg=Math.tan(cam.fov*Math.PI/360); let v2t=0;
 const pub3d=()=>{ if(!sec.classList.contains('on'))return; const t=ctl.target, X=M.x0+(t.x+Wk/2)/km, Y=M.y1-(t.z+Hk/2)/km, [lat,lon]=utm2ll(X,Y);
  const H=2*cam.position.distanceTo(t)*tg*1000, h=(window.PSVista&&window.PSVista.h)||Math.round(innerHeight*0.7);
  window.PSVista={src:'3d',t:Date.now(),lat,lng:lon,z:Math.log2(156543.03*Math.cos(lat*Math.PI/180)*h/H),h};};
 const aplica2d=()=>{ const v=window.PSVista; if(!v||v.src!=='2d'||v.t<=v2t){if(!v2t){v2t=1; pedeAbertura();} return;} const pri=!v2t; v2t=v.t; if(pri&&v.z<11.8){pedeAbertura(); return;}
  let [X,Y]=ll2utm(v.lat,v.lng); X=Math.min(E.x1-500,Math.max(E.x0+500,X)); Y=Math.min(E.y1-500,Math.max(E.y0+500,Y));
  const i=Math.round((X-M.x0)/M.res), j=Math.round((M.y1-Y)/M.res), zz=(i>=0&&j>=0&&i<M.W&&j<M.H)?zat(i,j):ezat(X,Y);
  const H=156543.03*Math.cos(v.lat*Math.PI/180)/2**v.z*(v.h||600), d=Math.min(190,Math.max(0.6,H/1000/(2*tg))), a=30*Math.PI/180;
  ctl.target.set(wx(X),(zz-base)*km*ex,wz(Y)); cam.position.set(wx(X),(zz-base)*km*ex+d*Math.cos(a),wz(Y)+d*Math.sin(a)); ctl.update();};
 ctl.addEventListener('change',()=>{clearTimeout(pub3d.t); pub3d.t=setTimeout(pub3d,200);});
 const pedidoCor=()=>{if(window.PSCorregos3D){window.PSCorregos3D=false; noPronto(P2=>{corVoa=true; if(P2.tem('cds'))corQ=false; P2.liga('cds',true);});}
  const ag=window.PSAgua3D; if(ag){window.PSAgua3D=null; ag.forEach(k=>{const i=$('m3Agua').querySelector(`[data-ag="${k}"]`); if(i&&!i.checked){i.checked=true; i.dispatchEvent(new Event('change',{bubbles:true}));}});}}; // vindo do tema Bacias e água
 // link da vista: câmera, fundo, satélite, camadas e exagero no endereço (#mapa3d?v=...)
 const OVL=[...$('m3Ovl').querySelectorAll('input[id^="m3_"]')];
 $('m3Link').onclick=async()=>{const t=ctl.target, p=cam.position, sa=chk('m3Sat')?$('m3SatOp').value:'0';
  const ls=OVL.filter(i=>i.checked).map(i=>i.id.slice(3)).concat([...$('m3Agua').querySelectorAll('input:checked')].map(i=>'a.'+i.dataset.ag));
  const h=`#mapa3d?v=${[t.x,t.y,t.z,p.x,p.y,p.z].map(n=>n.toFixed(2)).join(',')}&f=${fundo}&s=${sa}&l=${ls.join(',')}&e=${ex.toFixed(1)}`+(window.PSMapa?'&m='+(PSMapa.tem('dis')?['dis']:[]).concat(PSMapa.ativas().filter(o=>o.id!=='rv'&&o.id!=='bac'&&o.id!=='cds').map(o=>o.id+(o.L.ano&&o.L.ano!==2025?'~'+o.L.ano:'')+(o.vis<1?'.'+Math.round(o.vis*100):''))).join(','):'');
  try{history.replaceState(null,'',h);}catch(e){} const url=location.origin+location.pathname+h;
  try{await navigator.clipboard.writeText(url); ro.textContent='Link desta vista copiado. Quem abrir o link verá o mesmo ângulo e as mesmas camadas.';}
  catch(e){ro.textContent='Copie o link desta vista: '+url;}};
 let linkT='';
 const aplicaLink=()=>{const h=location.hash, i=h.indexOf('?'); if(i<0||h.slice(1,i)!=='mapa3d'||h===linkT)return false; linkT=h; linkAt=performance.now();
  const q={}; h.slice(i+1).split('&').forEach(kv=>{const [a,b]=kv.split('='); q[a]=decodeURIComponent(b||'');}); if(q.gota!=null){const c=q.gota.split(',').map(Number), ir=()=>{if(!RIO){setTimeout(ir,200); return;} if(c.length===2&&c.every(isFinite)){const [X,Y]=ll2utm(c[0],c[1]); if(X>M.x0&&X<M.x1&&Y>M.y0&&Y<M.y1){GOTA.soltar(X,Y); return;}} GOTA.convidar();}; ir(); return true;}
  if(!q.v)return false;
  const v=q.v.split(',').map(Number); if(v.length!==6||!v.every(isFinite))return false;
  if(q.l!=null){const L2=new Set(q.l.split(',').filter(Boolean));
   OVL.forEach(inp=>{const on=L2.has(inp.id.slice(3)); if(inp.checked!==on){inp.checked=on; inp.dispatchEvent(new Event('change',{bubbles:true}));}});
   $('m3Agua').querySelectorAll('input[data-ag]').forEach(inp=>{const on=L2.has('a.'+inp.dataset.ag); if(inp.checked!==on){inp.checked=on; inp.dispatchEvent(new Event('change',{bubbles:true}));}});
   const quer=(q.m||'dis').split(',').filter(Boolean).map(x=>{const a=x.split('.'), b=a[0].split('~'); return {id:b[0],ano:+b[1]||0,v:+a[1]||100};});
   estreou=true; noPronto(P2=>{const ids=quer.map(o=>o.id); P2.ativas().forEach(o=>{if(!ids.includes(o.id))P2.liga(o.id,false);}); P2.liga('dis',ids.includes('dis')); PARES.forEach(([a,b])=>P2.liga(a,L2.has(b.slice(3))));
    quer.forEach(o=>{if(o.id==='dis')return; if(o.ano)P2.ano(o.id,o.ano); P2.liga(o.id,true); if(o.v<100)P2.opacidade(o.id,o.v);}); P2.ordem([...ids.filter(k=>k!=='dis'),...P2.ativas().map(o=>o.id).filter(k=>!ids.includes(k))]);});}
  if(q.s!=null&&isFinite(+q.s)){const sv=Math.max(0,Math.min(100,+q.s)); setSat(sv);}
  if(q.e&&isFinite(+q.e)){const e=Math.max(1,Math.min(3,+q.e)); $('m3Ex').value=e; setEx(e);}
  setFundo(q.f&&FLEG[q.f]&&!(q.f==='declividade'&&satCobre())?q.f:fundo);
  ctl.target.set(v[0],v[1],v[2]); cam.position.set(v[3],v[4],v[5]); ctl.update(); return true;};
 new MutationObserver(()=>{if(sec.classList.contains('on')){if(!aplicaLink())aplica2d(); pedidoCor();}}).observe(sec,{attributes:true,attributeFilter:['class']}); if(!aplicaLink())aplica2d(); pedidoCor();
 // primeira visita direta ao 3D: rios ligados; vindo do 2D, valem as camadas que já estavam lá
 if(!estreou&&!(window.PSMapa&&!window.PSMapa.inicio3d))noPronto(P2=>P2.liga('rv',true)); espelha();
 addEventListener('hashchange',()=>{if(sec.classList.contains('on'))aplicaLink();});
 // de perto, o ponto olhado acompanha a altura do terreno (o limite de 0,5 km vale a partir do chão) e a câmera não entra no morro
 const alturaChao=(x,z)=>{const X=M.x0+(x+Wk/2)/km, Y=M.y1-(z+Hk/2)/km; return X>M.x0&&X<M.x1&&Y>M.y0&&Y<M.y1?zMesh(X,Y)*ex:null;};
 const rente=()=>{const t=ctl.target, c=cam.position, d=c.distanceTo(t), nr=d<4?0.03:0.1; if(cam.near!==nr){cam.near=nr; cam.updateProjectionMatrix();} if(d>12)return;
  const h=alturaChao(t.x,t.z); if(h!==null){const dy=(h-t.y)*0.15; if(Math.abs(dy)>1e-5){t.y+=dy; c.y+=dy;}} const hc=alturaChao(c.x,c.z); if(hc!==null&&c.y<hc+0.1)c.y=hc+0.1;};
 ren.setAnimationLoop(()=>{ if(!sec.classList.contains('on'))return; // parado quando a vista está fechada
  if(voo){const u=Math.min(1,Math.max(0,performance.now()-voo.t0)/(voo.ms||700)), e=u<.5?2*u*u:1-(-2*u+2)**2/2; ctl.enableDamping=false; cam.position.lerpVectors(voo.p0,voo.p1,e); ctl.target.lerpVectors(voo.g0,voo.g1,e); if(u>=1){voo=null; queueMicrotask(()=>{ctl.enableDamping=true;});}}
  if(GOTA.ativa()){voo=null; GOTA.quadro();}
  ctl.update(); if(!voo&&!GOTA.ativa())rente(); GOTA.posicionar(); bussola(); escala(); const dd=cam.position.distanceTo(ctl.target);
  if(fundo==='declividade'&&!d15Pedida&&dd<70)carregaD15().catch(e=>console.warn(e));
  if(d15){d15.visible=fundo==='declividade'; if(d15U)d15U.sa.value=satA();}
  { const f=view.clientWidth<600?0.6:1; rioC[0].forEach(o=>o.visible=dd<45*f); rioC[1].forEach(o=>o.visible=dd<(f<1?100:58)); } // córregos pequenos aparecem ao aproximar
  fog.near=Math.max(48,dd*0.85); fog.far=Math.max(118,dd*1.75); ceu.position.copy(cam.position);
  const tn=performance.now(); if(tn-tick>250){tick=tn; escolher(); const comSat=PERTO.quadro(satA(),ex), ruas=fundo==='ruas'; VIAS.quadro(ruas&&!satCobre()?1:0,ex); cred(comSat?PSSat.credito:ruas&&!satCobre()?'© colaboradores do OpenStreetMap':''); ESP.quadro(dd);} ren.render(scene,cam);
  if(agOn.size){const w=ren.domElement.clientWidth,h=ren.domElement.clientHeight;
   for(const o of pins){if(!agOn.has(o.c))continue; v3.copy(o.v); v3.y*=ex; v3.project(cam); const vis=v3.z<1&&Math.abs(v3.x)<1.02&&Math.abs(v3.y)<1.02;
    o.d.style.display=vis?'':'none'; if(vis){o.d.style.left=((v3.x+1)/2*w)+'px'; o.d.style.top=((1-v3.y)/2*h)+'px';}}}
  if(showL){const w=ren.domElement.clientWidth,h=ren.domElement.clientHeight, vr=view.getBoundingClientRect(), taken=[], peq=w<600;
   for(const el of [view.querySelector('.m3-tools'),$('m3RoBox'),$('wgAt'),$('wgFab'),$('wgStart'),$('m3FLeg'),view.querySelector('.m3-nav'),$('m3Perf'),view.querySelector('.m3-gt')]){if(!el)continue; const r=el.getBoundingClientRect(); if(r.width)taken.push([r.left-vr.left-4,r.top-vr.top-4,r.right-vr.left+4,r.bottom-vr.top+4]);}
   const vS=fundo==='subbacias'||chk('m3_subbacias'), vR=chk('m3_nomes'), vC=chk('m3_cor');
   for(const o of lab){v3.copy(o.v); v3.y*=ex; v3.project(cam); let vis=(o.k!=='sub'||(vS&&(fundo==='subbacias'||cam.position.distanceTo(o.v)<75)))&&(o.k!=='rio'||vR)&&(o.k!=='cor'||(vC&&cam.position.distanceTo(o.v)<25))&&(o.k!=='pf'||true)&&(o.k!=='uc'||(gUc.visible&&cam.position.distanceTo(o.v)<70))&&cam.position.distanceTo(o.v)<(peq&&o.p>=2?60:300)&&v3.z<1&&Math.abs(v3.x)<1.05&&Math.abs(v3.y)<1.05;
    if(vis&&(!o.w||o.pq!==peq)){o.d.style.display=''; o.w=o.d.offsetWidth||120; o.hh=o.d.offsetHeight||22; o.pq=peq;}
    if(vis){const x=(v3.x+1)/2*w, y=(1-v3.y)/2*h-4, bw=o.w, rr=[x-bw/2-2,y-o.hh-2,x+bw/2+2,y+2];
     if(taken.some(t=>rr[0]<t[2]&&rr[2]>t[0]&&rr[1]<t[3]&&rr[3]>t[1]))vis=false; else{taken.push(rr); o.d.style.left=x+'px'; o.d.style.top=y+'px';}}
    o.d.style.display=vis?'':'none';}}
 });
}
