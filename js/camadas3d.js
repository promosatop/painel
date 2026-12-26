/* Camadas do painel único aplicadas sobre o relevo 3D (Mapa > 3D). A lista, a ordem e a opacidade vêm do mapa 2D
   (window.PSMapa, em js/webgis.js): áreas, linhas e imagens viram uma textura sobre o relevo; pontos são desenhados à parte.
   Ao aproximar, uma segunda textura, mais nítida, cobre só o trecho visto. Nada é baixado enquanto a camada está desligada.
   Não entram as camadas ao vivo da Prefeitura (o servidor não permite o uso em 3D) nem a do GBIF: o painel avisa. */
export function criarEspelho(o){
 const {THREE,g,grp,ren,cam,ctl,view,M,Wm,Hm,wx,wz,zM,ll2utm,utm2ll,dentroPol}=o;
 const fraco=matchMedia('(pointer:coarse)').matches, LW=fraco?1180:2360, LH=Math.round(LW*Hm/Wm), JW=fraco?1024:1536;
 const TOTAL={x0:M.x0,y1:M.y1,w:Wm,h:Hm}, JANELAS=[4000,8000,16000,32000];
 let base=null, perto=null, job=0, relogio=0, itens=[], pontos=[], nuvem=null, falhou='';
 const imgs=new Map(), LIMITE=fraco?8:20; // imagens recentes, para não pedir de novo
 const pega=(k,url)=>{ if(imgs.has(k)){const p=imgs.get(k); imgs.delete(k); imgs.set(k,p); return p;}
  const p=fetch(url).then(r=>{if(!r.ok||!/^image/.test(r.headers.get('content-type')||''))throw new Error('imagem'); return r.blob();}).then(b=>createImageBitmap(b)); p.catch(()=>imgs.delete(k));
  imgs.set(k,p); while(imgs.size>LIMITE){const [k0,p0]=imgs.entries().next().value; imgs.delete(k0); p0.then(b=>b.close()).catch(()=>{});} return p;};
 const malha=(w,h,janela)=>{const c=document.createElement('canvas'); c.width=w; c.height=h; const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=ren.capabilities.getMaxAnisotropy();
  const u={uA:{value:new THREE.Vector2(1,1)},uB:{value:new THREE.Vector2(0,0)},uJ:{value:new THREE.Vector4(2,2,2,2)}};
  const m=new THREE.MeshLambertMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:janela?-4:-3,polygonOffsetUnits:janela?-8:-6});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u); s.fragmentShader='uniform vec2 uA; uniform vec2 uB; uniform vec4 uJ;\n'+s.fragmentShader.replace('#include <map_fragment>',janela
   ?'vec2 q=vMapUv*uA+uB; if(q.x<0.0||q.x>1.0||q.y<0.0||q.y>1.0)discard; diffuseColor*=texture2D(map,q);'
   :'if(vMapUv.x>uJ.x&&vMapUv.x<uJ.z&&vMapUv.y>uJ.y&&vMapUv.y<uJ.w)discard; diffuseColor*=texture2D(map,vMapUv);');};
  m.customProgramCacheKey=()=>janela?'m3perto':'m3base'; const me=new THREE.Mesh(g,m); me.renderOrder=2; me.visible=false; grp.add(me); return {c,x:c.getContext('2d'),t,u,me,ext:null};};

 /* ---------- desenho ---------- */
 const uv=q=>q._u||(q._u=ll2utm(q.lat,q.lng));
 const partes=l=>{const r=[], f=a=>{if(!a.length)return; if(Array.isArray(a[0]))a.forEach(f); else r.push(a);}; f(l.getLatLngs()); return r;};
 const folhas=(l,f)=>{if(!l)return; if(l.eachLayer)l.eachLayer(x=>folhas(x,f)); else f(l);};
 const traco=(x,l,E,k,esc)=>{const p=l.options, fecha=l instanceof window.L.Polygon; x.beginPath();
  for(const r of partes(l)){r.forEach((q,i)=>{const [X,Y]=uv(q), a=(X-E.x0)*k, b=(E.y1-Y)*k; i?x.lineTo(a,b):x.moveTo(a,b);}); if(fecha)x.closePath();}
  const al=x.globalAlpha; if(fecha&&p.fill!==false&&p.fillOpacity>0){x.globalAlpha=al*p.fillOpacity; x.fillStyle=p.fillColor||p.color; x.fill('evenodd');}
  if(p.stroke!==false&&p.weight){x.globalAlpha=al*(p.opacity==null?1:p.opacity); x.strokeStyle=p.color; x.lineWidth=Math.max(1,p.weight*esc); x.setLineDash(p.dashArray?String(p.dashArray).split(/[ ,]+/).map(n=>+n*esc):[]); x.stroke();} x.globalAlpha=al;};
 // imagem em lat/lon: ajustada por três cantos (desvio de poucas dezenas de metros, menor que o ponto da textura geral)
 const imagem=(x,b,bd,E,k)=>{const P=(la,lo)=>{const [X,Y]=ll2utm(la,lo); return [(X-E.x0)*k,(E.y1-Y)*k];}, n=bd.getNorth(), s=bd.getSouth(), w=bd.getWest(), e=bd.getEast(), a=P(n,w), c=P(n,e), d=P(s,w);
  x.save(); x.setTransform((c[0]-a[0])/b.width,(c[1]-a[1])/b.width,(d[0]-a[0])/b.height,(d[1]-a[1])/b.height,a[0],a[1]); x.drawImage(b,0,0); x.restore();};
 const wmsUrl=(it,E,w,h)=>it.url+'?service=WMS&version=1.1.1&request=GetMap&styles=&srs=EPSG:31983&format=image/png&transparent=true&layers='+encodeURIComponent(it.wms)+`&bbox=${E.x0},${E.y1-E.h},${E.x0+E.w},${E.y1}&width=${w}&height=${h}`;
 async function pinta(alvo,E,meu){const w=alvo.c.width, h=alvo.c.height, k=w/E.w, esc=E===TOTAL?(fraco?.7:1.3):1.3, prep=[];
  for(const it of itens){ if(it.wms){prep.push(pega(it.wms+'|'+[E.x0,E.y1,E.w,w],wmsUrl(it,E,w,h)).then(b=>({it,b})).catch(()=>{falhou=it.n; return {it};})); continue;}
   const im=[]; folhas(it.camada,l=>{if(l instanceof window.L.ImageOverlay)im.push(l);}); prep.push(Promise.all(im.map(l=>(typeof l._url==='string'?pega(l._url,l._url):Promise.resolve(l._url)).then(b=>[b,l.getBounds()]).catch(()=>null))).then(v=>({it,im:v.filter(Boolean)})));}
  const pr=await Promise.all(prep); if(meu!==job)return false; const x=alvo.x; x.globalAlpha=1; x.clearRect(0,0,w,h); x.lineJoin='round';
  for(const {it,b,im} of pr){ if(it.wms){if(b){x.globalAlpha=it.op*it.vis; x.drawImage(b,0,0,w,h);} continue;}
   x.globalAlpha=it.vis*(im&&im.length?it.op:1); (im||[]).forEach(([b2,bd])=>imagem(x,b2,bd,E,k)); x.globalAlpha=it.vis;
   folhas(it.camada,l=>{if(l instanceof window.L.Polyline)traco(x,l,E,k,esc);});}
  x.setLineDash([]); x.globalAlpha=1; alvo.ext=E; alvo.t.needsUpdate=true; return true;}

 /* ---------- pontos ---------- */
 const cor=c=>{const k=new THREE.Color(); k.setStyle(c||'#c2531b',THREE.LinearSRGBColorSpace); return [k.r,k.g,k.b];};
 function fazPontos(){ if(nuvem){grp.remove(nuvem); nuvem.geometry.dispose(); nuvem.material.dispose(); nuvem=null;} pontos=[];
  for(const it of itens)folhas(it.camada,l=>{if(!(l instanceof window.L.CircleMarker)&&!(l instanceof window.L.Marker))return; const q=l.getLatLng(), [X,Y]=ll2utm(q.lat,q.lng); if(X<M.x0||X>M.x0+Wm||Y>M.y1||Y<M.y1-Hm)return;
   const p=l.options; pontos.push({l,X,Y,r:l.getRadius?l.getRadius():6,f:cor(p.fillColor),b:cor(p.fillColor?p.color:'#ffffff'),a:it.vis,v:new THREE.Vector3(wx(X),zM(X,Y)+.05,wz(Y))});});
  if(!pontos.length)return; const n=pontos.length, G=new THREE.BufferGeometry(), A=(nm,t,f)=>{const v=new Float32Array(n*t); pontos.forEach((p,i)=>v.set(f(p),i*t)); G.setAttribute(nm,new THREE.BufferAttribute(v,t));};
  A('position',3,p=>[p.v.x,p.v.y,p.v.z]); A('aF',3,p=>p.f); A('aB',3,p=>p.b); A('aR',2,p=>[p.r,p.a]);
  nuvem=new THREE.Points(G,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{dpr:{value:ren.getPixelRatio()}},
   vertexShader:'attribute vec3 aF; attribute vec3 aB; attribute vec2 aR; uniform float dpr; varying vec3 f; varying vec3 b; varying vec2 r; void main(){f=aF;b=aB;r=aR; vec4 m=modelViewMatrix*vec4(position,1.0); m.xyz*=0.985; /* um pouco à frente, para o relevo não cortar o ponto */ gl_Position=projectionMatrix*m; gl_PointSize=(aR.x*2.0+3.0)*dpr;}',
   fragmentShader:'varying vec3 f; varying vec3 b; varying vec2 r; void main(){float t=r.x*2.0+3.0, d=length(gl_PointCoord-0.5)*t; if(d>t*0.5)discard; float e=t*0.5; gl_FragColor=vec4(mix(f,b,smoothstep(e-2.6,e-1.9,d)),r.y*(1.0-smoothstep(e-0.9,e,d)));}'}));
  nuvem.renderOrder=9; nuvem.frustumCulled=false; grp.add(nuvem);}

 /* ---------- estado ---------- */
 const lista=()=>{const P=window.PSMapa; if(!P||!window.L)return []; const v=P.ativas().filter(i=>!i.so2d&&i.id!=='rv'&&i.id!=='bac'&&i.id!=='cds'); if(P.tem('dis'))v.push({id:'dis',n:'Distritos',camada:P.camada('dis'),vis:1,op:1,wms:'',L:{}}); return v;};
 let assin='';
 // a assinatura evita redesenhar quando nada mudou (as camadas ao vivo mudam de tamanho quando os dados chegam)
 const assina=()=>itens.map(i=>{let n=0; if(!i.wms)folhas(i.camada,()=>{n++;}); return [i.id,i.vis,i.wms,window.L.stamp(i.camada),i.camada.ver||0,n].join(':');}).join('|');
 function refaz(){clearTimeout(relogio); relogio=setTimeout(async()=>{itens=lista(); const a=assina(); if(a===assin)return; assin=a; const meu=++job; falhou=''; fechaInf(); fazPontos();
  if(!itens.length){if(base)base.me.visible=false; if(perto){perto.me.visible=false; perto.ext=null;} if(base)base.u.uJ.value.set(2,2,2,2); return;}
  if(!base)base=malha(LW,LH,false);
  // o trecho nítido que já está à vista é redesenhado junto, para não piscar quando só o ano muda
  const E=perto&&perto.me.visible&&perto.ext; if(E)E.k=E.k.replace(/[^,]*$/,meu);
  if((await Promise.all([pinta(base,TOTAL,meu),E&&pinta(perto,E,meu)]))[0]){base.me.visible=true; if(perto&&!E){perto.ext=null; perto.me.visible=false; base.u.uJ.value.set(2,2,2,2);} if(falhou)o.aviso('A camada "'+falhou+'" não respondeu agora. Desligue e ligue de novo para tentar outra vez.');}},90);}
 // chamado algumas vezes por segundo: decide o trecho nítido conforme a distância da câmera
 let pedida='', quieto=0, ultima='';
 function quadro(dd){ if(!itens.length||!base||!base.me.visible||!base.ext)return; const pos=cam.position.toArray().map(n=>n.toFixed(1)).join(); if(pos!==ultima){ultima=pos; quieto=0; return;} if(++quieto<2)return;
  const quer=dd*1000*1.5, w=JANELAS.find(t=>t>=quer), some=()=>{if(perto&&perto.me.visible){perto.me.visible=false; perto.ext=null; base.u.uJ.value.set(2,2,2,2);}}; if(!w){some(); return;}
  const passo=w/4, X=M.x0+(ctl.target.x-wx(M.x0)), cx=M.x0+(ctl.target.x-wx(M.x0))*1000, cy=M.y1-(ctl.target.z-wz(M.y1))*1000, x0=Math.round((cx-w/2)/passo)*passo, y1=Math.round((cy+w/2)/passo)*passo, k=[x0,y1,w,job].join();
  if(perto&&perto.ext&&perto.ext.k===k||pedida===k)return; pedida=k; const E={x0,y1,w,h:w,k}, meu=job; if(!perto)perto=malha(JW,JW,true); if(w<=16000&&window.PSUso&&window.PSMapa.tem('mb')){const a=utm2ll(x0,y1-w), b=utm2ll(x0+w,y1); PSUso.detalha(a[0],a[1],b[0],b[1]);}
  pinta(perto,E,meu).then(ok=>{if(pedida===k)pedida=''; if(!ok)return; perto.u.uA.value.set(Wm/w,Hm/w); perto.u.uB.value.set((M.x0-x0)/w,(M.y1-Hm-(y1-w))/w);
   base.u.uJ.value.set((x0-M.x0)/Wm,(y1-w-(M.y1-Hm))/Hm,(x0+w-M.x0)/Wm,(y1-(M.y1-Hm))/Hm); perto.me.visible=true;});}

 /* ---------- clique: a mesma informação do 2D para pontos e áreas ---------- */
 let toque=0; const inf=document.getElementById('m3Inf'), fechaInf=()=>{toque++; inf.hidden=true; inf.textContent='';};
 inf.addEventListener('click',e=>{if(e.target.closest('.mp-x'))fechaInf();});
 const texto=l=>{const p=l.getPopup&&l.getPopup(); if(!p)return ''; let c=p.getContent(); if(typeof c==='function')c=c(l); return typeof c==='string'?c:(c&&c.outerHTML)||'';};
 function clique(px,py,X,Y){fechaInf(); if(!itens.length)return; const w=view.clientWidth, h=view.clientHeight, v=new THREE.Vector3(); let m=null, md=1e9;
  for(const p of pontos){v.copy(p.v); v.y*=o.ex(); v.project(cam); if(v.z>1)continue; const d=Math.hypot((v.x+1)/2*w-px,(1-v.y)/2*h-py); if(d<p.r+(fraco?14:6)&&d<md){md=d; m=p;}}
  let t=m?texto(m.l):'';
  if(!t)for(let i=itens.length-1;i>=0&&!t;i--)if(!itens[i].wms)folhas(itens[i].camada,l=>{if(t||!(l instanceof window.L.Polygon))return; let c=false; for(const r of partes(l))if(dentroPol(X,Y,r.map(uv)))c=!c; if(c)t=texto(l);});
  const mostra=()=>{if(t){inf.innerHTML='<button type="button" class="mp-x" aria-label="Fechar">×</button>'+t; inf.hidden=false;}}; mostra();
  if(!m&&window.PSUso){const [la,lo]=utm2ll(X,Y), meu=++toque; PSUso.ponto(la,lo,id=>window.PSMapa.tem(id)).then(h=>{if(h&&meu===toque){t='<div class="wg-pop">'+h+'</div>'+t; mostra();}});}}
 return {refaz,quadro,clique};
}
