/* Satélite mais nítido no 3D quando a câmera chega perto: blocos do serviço World Imagery (Esri), pedidos ao vivo e
   aplicados sobre o relevo por cima da imagem CBERS-4A de 2 m, que continua embaixo e aparece se um bloco falhar.
   Só funciona com a chave em js/satelite.js; sem ela, nada é pedido e o 3D fica como antes. */
export function criarPerto(o){
 const {THREE,grp,ren,cam,M,gp,gn,nx,ny,cellM,wx,wz,zM,utm2ll,ll2utm}=o, url=window.PSSat&&window.PSSat.url;
 if(!url)return {quadro(){return false;}};
 const fraco=matchMedia('(pointer:coarse)').matches, MAX=fraco?30:70, GUARDA=fraco?50:130, Z0=14, Z1=18, TOPO=1.7, R=6378137*Math.PI*2;
 const merX=lo=>(lo+180)/360, merY=la=>(1-Math.asinh(Math.tan(la*Math.PI/180))/Math.PI)/2, lat=v=>Math.atan(Math.sinh(Math.PI*(1-2*v)))*180/Math.PI;
 const blocos=new Map(), fr=new THREE.Frustum(), pm=new THREE.Matrix4(), bb=new THREE.Box3(), p=new THREE.Vector3(), carregador=new THREE.TextureLoader(); carregador.setCrossOrigin('anonymous');
 const caixas=new Map();
 const caixa=(z,x,y)=>{const c=z+'/'+x+'/'+y; if(caixas.has(c))return caixas.get(c); const n=2**z, q=[[x,y],[x+1,y],[x,y+1],[x+1,y+1]].map(([a,b])=>ll2utm(lat(b/n),a/n*360-180)), X=q.map(v=>v[0]), Y=q.map(v=>v[1]);
  const r={xa:Math.min(...X),xb:Math.max(...X),ya:Math.min(...Y),yb:Math.max(...Y)}; r.X=(r.xa+r.xb)/2; r.Y=(r.ya+r.yb)/2; r.fora=r.xb<M.x0||r.xa>M.x1||r.yb<M.y0||r.ya>M.y1; caixas.set(c,r); return r;};
 const malha=(z,x,y)=>{const c=caixa(z,x,y), n=2**z, a0=Math.max(0,Math.floor((c.xa-M.x0)/cellM)), a1=Math.min(nx-1,Math.ceil((c.xb-M.x0)/cellM)), b0=Math.max(0,Math.floor((M.y1-c.yb)/cellM)), b1=Math.min(ny-1,Math.ceil((M.y1-c.ya)/cellM));
  if(a1<=a0||b1<=b0)return null; const w=a1-a0+1, h=b1-b0+1, ps=new Float32Array(w*h*3), nm=new Float32Array(w*h*3), u=new Float32Array(w*h*2), id=[];
  for(let b=0;b<h;b++)for(let a=0;a<w;a++){const k=b*w+a, q=(b0+b)*nx+a0+a, [la,lo]=utm2ll(M.x0+(a0+a)*cellM,M.y1-(b0+b)*cellM); ps.set(gp.subarray(3*q,3*q+3),3*k); nm.set(gn.subarray(3*q,3*q+3),3*k); u[2*k]=merX(lo)*n-x; u[2*k+1]=1-(merY(la)*n-y);
   if(a<w-1&&b<h-1)id.push(k,k+w,k+1,k+1,k+w,k+w+1);}
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(ps,3)); g.setAttribute('normal',new THREE.BufferAttribute(nm,3)); g.setAttribute('uv',new THREE.BufferAttribute(u,2)); g.setIndex(id); return g;};
 const material=t=>{const m=new THREE.MeshLambertMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1.5,polygonOffsetUnits:-3});
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','if(vMapUv.x<0.0||vMapUv.x>1.0||vMapUv.y<0.0||vMapUv.y>1.0)discard;\n#include <map_fragment>');}; m.customProgramCacheKey=()=>'m3tile'; return m;};
 let ativos=0, falhas=0;
 const pede=(z,x,y,c)=>{ if(blocos.has(c)||ativos>=8||falhas>=6)return; const b={me:null,uso:performance.now()}; blocos.set(c,b); ativos++;
  carregador.load(url.replace('{z}',z).replace('{y}',y).replace('{x}',x),t=>{ativos--; falhas=0; const g=blocos.get(c)===b&&malha(z,x,y); if(!g){t.dispose(); return;} t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; t.anisotropy=ren.capabilities.getMaxAnisotropy();
   b.me=new THREE.Mesh(g,material(t)); b.me.renderOrder=1.5; b.me.visible=false; b.t=t; grp.add(b.me);},undefined,()=>{ativos--; falhas++;});};
 const solta=(c,b)=>{if(b.me){grp.remove(b.me); b.me.geometry.dispose(); b.me.material.dispose(); b.t.dispose();} blocos.delete(c);};
 /* op: opacidade do satélite (0 a 1); ex: exagero vertical. Devolve true quando há blocos na tela, para mostrar o crédito. */
 function quadro(op,ex){ if(op<=0||falhas>=6){blocos.forEach(b=>{if(b.me)b.me.visible=false;}); return false;}
  pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
  const k=2*Math.tan(cam.fov*Math.PI/360)/(ren.domElement.clientHeight||600)*1000, dpr=Math.min(ren.getPixelRatio(),fraco?1.5:2), quer=[];
  const visita=(z,x,y)=>{const c=caixa(z,x,y); if(c.fora)return; const X=Math.min(M.x1,Math.max(M.x0,c.X)), Y=Math.min(M.y1,Math.max(M.y0,c.Y)), alt=zM(X,Y), lado=(c.xb-c.xa)/2000;
   bb.min.set(wx(c.xa),(alt-lado)*ex,wz(c.yb)); bb.max.set(wx(c.xb),(alt+lado)*ex,wz(c.ya)); if(!fr.intersectsBox(bb))return;
   const res=bb.distanceToPoint(cam.position)*k, ponto=R*Math.cos(20.4*Math.PI/180)/2**z/256; if(res>TOPO)return;
   if(z<16||(z<Z1&&res/dpr<ponto*.8)){for(let i=0;i<4;i++)visita(z+1,2*x+(i&1),2*y+(i>>1)); return;} quer.push([z,x,y,res]);};
  const n=2**Z0, c0=utm2ll(M.x0,M.y1), c1=utm2ll(M.x1,M.y0); for(let y=Math.floor(merY(c0[0])*n);y<=Math.floor(merY(c1[0])*n);y++)for(let x=Math.floor(merX(c0[1])*n);x<=Math.floor(merX(c1[1])*n);x++)visita(Z0,x,y);
  quer.sort((a,b)=>a[3]-b[3]); const agora=performance.now(), mostra=new Set();
  quer.slice(0,MAX).forEach(([z,x,y])=>{let c=z+'/'+x+'/'+y; pede(z,x,y,c); for(;;){const b=blocos.get(c); if(b&&b.me){mostra.add(c); break;} if(--z<16)return; x>>=1; y>>=1; c=z+'/'+x+'/'+y;}});
  let tem=false; blocos.forEach((b,c)=>{const v=mostra.has(c); if(v)b.uso=agora; if(b.me){b.me.visible=v; b.me.renderOrder=1.5+ +c.slice(0,2)/1000; b.me.material.opacity=op; tem=tem||v;}});
  if(blocos.size>GUARDA)[...blocos].filter(([c,b])=>b.me&&!mostra.has(c)).sort((a,b)=>a[1].uso-b[1].uso).slice(0,blocos.size-GUARDA).forEach(([c,b])=>solta(c,b));
  return tem;}
 return {quadro};
}
