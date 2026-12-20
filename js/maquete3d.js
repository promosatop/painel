/* Maquete 3D do território (Mapa > 3D). Carregado só quando a vista #mapa3d é aberta.
   Relevo: GEM-15 (Google, CC BY 4.0). Hidrografia: IGAM 2021. Uso da terra: MapBiomas via IDE-Sisema.
   Dados gerados pelos scripts do PromoSAT-OP (prep.py, prep2.py, uso.py, rios.py, lin.py); ver assets/maquete3d/meta.json. */
import * as THREE from 'three';
import {OrbitControls} from './lib/three/OrbitControls.js';

const P='assets/maquete3d/';
const $=id=>document.getElementById(id);

const LEG={
 relevo:`<div class="m3-bar" style="background:linear-gradient(90deg,#ffffe9,#feeeb0,#fec663,#f28c3b,#c25f29,#7d462b)"></div><div class="m3-ends"><span>600 m</span><span>1.150 m</span><span>1.950 m</span></div>`,
 declividade:`<ul>${[['#edf8e9','Plano (0 a 3%)'],['#c7e9c0','Suave ondulado (3 a 8%)'],['#ffeda0','Ondulado (8 a 20%)'],['#fdae61','Forte ondulado (20 a 45%)'],['#d73027','Montanhoso (45 a 75%)'],['#67000d','Escarpado (acima de 75%)']].map(([c,t])=>`<li><span class="m3-sw" style="background:${c}"></span>${t}</li>`).join('')}</ul><p>Classes de relevo da Embrapa.</p>`,
 bacias:`<ul><li><span class="m3-sw" style="background:#78aad7"></span>Bacia do rio São Francisco (rio das Velhas)</li><li><span class="m3-sw" style="background:#78c8a0"></span>Bacia do rio Doce</li></ul><p>A chuva de um lado da divisa segue para o São Francisco; a do outro, para o rio Doce.</p>`,
 neutro:`<p>Só o sombreado do relevo, bom para ler as camadas por cima.</p>`
};

export async function iniciar(){
 const view=$('m3View'), prog=$('m3Prog');
 const M=await (await fetch(P+'meta.json')).json();
 const L=await (await fetch(P+'rotulos.json')).json();
 const CL=await (await fetch(P+'uso_classes.json')).json();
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
 // laterais e base da maquete
 const edge=[]; for(let a=0;a<nx;a++)edge.push(a); for(let b=1;b<ny;b++)edge.push(b*nx+nx-1); for(let a=nx-2;a>=0;a--)edge.push((ny-1)*nx+a); for(let b=ny-2;b>=0;b--)edge.push(b*nx);
 const sp=[],si=[]; edge.forEach(k=>sp.push(pos[3*k],pos[3*k+1],pos[3*k+2],pos[3*k],0,pos[3*k+2]));
 for(let n=0;n<edge.length-1;n++){const a=2*n; si.push(a,a+1,a+2,a+2,a+1,a+3);}
 const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3)); sg.setIndex(si); sg.computeVertexNormals();

 const scene=new THREE.Scene();
 const ren=new THREE.WebGLRenderer({canvas:$('m3Canvas'),antialias:true}); ren.setPixelRatio(Math.min(devicePixelRatio,2)); ren.outputColorSpace=THREE.SRGBColorSpace;
 const bgc=()=>ren.setClearColor(new THREE.Color(getComputedStyle(view).backgroundColor||'#f2f3f3'));
 bgc(); new MutationObserver(bgc).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class']});
 const cam=new THREE.PerspectiveCamera(35,1,0.1,1000);
 scene.add(new THREE.HemisphereLight(0xffffff,0x8a7a66,1.6)); const sun=new THREE.DirectionalLight(0xffffff,1.3); sun.position.set(-40,60,-30); scene.add(sun);
 const mat=new THREE.MeshLambertMaterial({color:0xffffff});
 const grp=new THREE.Group(); scene.add(grp);
 const terr=new THREE.Mesh(g,mat); grp.add(terr);
 grp.add(new THREE.Mesh(sg,new THREE.MeshLambertMaterial({color:0x8b6a4c,side:THREE.DoubleSide})));
 const bot=new THREE.Mesh(new THREE.PlaneGeometry(Wk,Hk),new THREE.MeshLambertMaterial({color:0x5e4632})); bot.rotation.x=Math.PI/2; grp.add(bot);
 const ctl=new OrbitControls(cam,ren.domElement); ctl.enableDamping=true; ctl.maxPolarAngle=Math.PI*0.48; ctl.minDistance=4; ctl.maxDistance=180;
 const home=()=>{const f=Math.max(1,1.25/(cam.aspect||1)); cam.position.set(-10*f,66*f,82*f); ctl.target.set(0,0.4,2); ctl.update();};
 const topv=()=>{cam.position.set(0,95,0.01); ctl.target.set(0,0,0); ctl.update();};
 $('m3Reset').onclick=home; $('m3Top').onclick=topv;

 // composição das imagens: fundo + camadas por cima
 const on=CL.map(()=>true); let ano='2025', fundo='relevo';
 const cache={}, dataCache={};
 const img=async u=>cache[u]||(cache[u]=await createImageBitmap(await (await fetch(P+u)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}));
 const data=async u=>{ if(dataCache[u])return dataCache[u]; const b=await img(u); const c=document.createElement('canvas'); c.width=b.width; c.height=b.height; const x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(b,0,0); return dataCache[u]=x.getImageData(0,0,b.width,b.height).data;};
 const tc=document.createElement('canvas'); tc.width=M.tex[0]; tc.height=M.tex[1]; const tcx=tc.getContext('2d',{willReadFrequently:true});
 tcx.fillStyle='#d9d6d0'; tcx.fillRect(0,0,tc.width,tc.height);
 const tx=new THREE.CanvasTexture(tc); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=ren.capabilities.getMaxAnisotropy(); mat.map=tx;
 const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
 const chk=id=>$(id).checked;
 const USO=['mascara_moldura.png','uso_1985.png','uso_2025.png'], OV=['o_rios','o_divisor','o_limite'];
 const ro=$('m3Readout'); let job=0;
 async function paint(){ const my=++job; ro.textContent='Montando as camadas…';
  const cores=chk('m3_uso')||chk('m3_urb');
  await img('f_'+fundo+'.jpg'); for(const o of OV)if(chk('m3'+o.slice(1)))await img(o+'.png');
  if(cores)await Promise.all(USO.map(data));
  if(my!==job)return;
  tcx.drawImage(cache['f_'+fundo+'.jpg'],0,0);
  if(cores){ const im=tcx.getImageData(0,0,tc.width,tc.height), q=im.data, A=dataCache[USO[0]], u85=dataCache[USO[1]], u25=dataCache[USO[2]], ua=ano==='1985'?u85:u25;
   const col=[[0,0,0],...CL.map(c=>hex(c.c))], en=[false,...on], U=chk('m3_uso'), R=chk('m3_urb');
   for(let k=0;k<q.length;k+=4){ let c=null; const w=A[k]/255;
    if(R&&u85[k]===6)c=[122,20,16]; else if(R&&u25[k]===6)c=[242,153,46];
    else if(U){const v=ua[k]; if(v&&en[v])c=col[v];}
    if(c){const al=0.78*w+0.12, s=0.55+0.45*(q[k]+q[k+1]+q[k+2])/705;
     q[k]=q[k]*(1-al)+c[0]*s*al; q[k+1]=q[k+1]*(1-al)+c[1]*s*al; q[k+2]=q[k+2]*(1-al)+c[2]*s*al;}}
   tcx.putImageData(im,0,0);}
  for(const o of OV)if(chk('m3'+o.slice(1)))tcx.drawImage(cache[o+'.png'],0,0);
  tx.needsUpdate=true; mat.needsUpdate=true; ro.textContent='Arraste para girar, role ou faça pinça para aproximar. Clique no relevo para ver a altitude.';}
 const ul=$('m3Cls');
 ul.innerHTML=CL.map((c,i)=>`<li><label><input type="checkbox" id="m3c${i}" checked><span class="m3-sw" style="background:${c.c}"></span><span class="m3-n"></span><span class="m3-km" id="m3k${i}"></span></label></li>`).join('');
 CL.forEach((c,i)=>{ul.children[i].querySelector('.m3-n').textContent=c.n;});
 const kms=()=>CL.forEach((c,i)=>{$('m3k'+i).textContent=c.km2[ano].toLocaleString('pt-BR')+' km²';}); kms();
 ul.addEventListener('change',e=>{on[+e.target.id.slice(3)]=e.target.checked; paint();});
 const setAll=v=>{on.fill(v); CL.forEach((c,i)=>{$('m3c'+i).checked=v;}); paint();};
 $('m3Todas').onclick=()=>setAll(true); $('m3Nenhuma').onclick=()=>setAll(false);
 const setAno=a=>{ano=a; $('m3y2025').setAttribute('aria-pressed',a==='2025'); $('m3y1985').setAttribute('aria-pressed',a==='1985'); kms(); paint();};
 $('m3y2025').onclick=()=>setAno('2025'); $('m3y1985').onclick=()=>setAno('1985');
 const dica=()=>{$('m3Dica').textContent=(chk('m3_uso')||chk('m3_urb'))&&fundo!=='neutro'?'Dica: com o fundo "Relevo neutro" as cores do MapBiomas ficam mais fáceis de ler.':'';};
 const setFundo=k=>{fundo=k; document.querySelectorAll('#m3Fundo button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k)); $('m3Leg').innerHTML=LEG[k]; dica(); paint();};
 $('m3Fundo').addEventListener('click',e=>{const b=e.target.closest('button'); if(b)setFundo(b.dataset.k);});
 $('m3Ovl').addEventListener('change',e=>{ if(e.target.id==='m3_uso'){$('m3Uso').hidden=!e.target.checked; if(e.target.checked&&fundo==='relevo'){setFundo('neutro');return;}} dica(); paint();});
 let ex=1.5; const setEx=v=>{ex=v; grp.scale.y=v; $('m3Exv').textContent=v.toFixed(1).replace('.',',')+'×';};
 $('m3Ex').addEventListener('input',e=>setEx(+e.target.value)); setEx(1.5);

 // rótulos
 const box=$('m3Labels'); let showL=true;
 const lab=L.map(o=>{const i=(o.x-M.x0)/M.res, j=(M.y1-o.y)/M.res; if(i<0||j<0||i>M.W-1||j>M.H-1)return null;
  const d=document.createElement('div'); d.className='m3-lb m3-'+o.k; d.textContent=o.n; box.appendChild(d);
  return {d,p:{sede:0,dist:1,pico:2,alto:3,baixo:3}[o.k],v:new THREE.Vector3(i*M.res*km-Wk/2,(zat(Math.round(i),Math.round(j))-base)*km,j*M.res*km-Hk/2)};}).filter(Boolean).sort((a,b)=>a.p-b.p);
 $('m3Tg').onclick=()=>{showL=!showL; $('m3Tg').setAttribute('aria-pressed',showL); box.style.display=showL?'':'none';};
 // altitude no clique
 const ray=new THREE.Raycaster(), mv=new THREE.Vector2(); let down=null;
 ren.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});
 ren.domElement.addEventListener('pointerup',e=>{ if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
  const rc=ren.domElement.getBoundingClientRect(); mv.set((e.clientX-rc.left)/rc.width*2-1,-(e.clientY-rc.top)/rc.height*2+1);
  ray.setFromCamera(mv,cam); const hit=ray.intersectObject(terr)[0]; if(!hit)return;
  const i=Math.round(hit.uv.x*(M.W-1)), j=Math.round((1-hit.uv.y)*(M.H-1));
  ro.textContent=`Altitude neste ponto: cerca de ${Math.round(zat(i,j)).toLocaleString('pt-BR')} m (GEM-15, média em células de 60 m)`;});
 const size=()=>{const w=view.clientWidth,h=view.clientHeight; if(!w||!h)return; ren.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix();};
 new ResizeObserver(size).observe(view); size(); home();
 setFundo('relevo'); $('m3Load').remove();
 const v3=new THREE.Vector3();
 const sec=$('v-mapa3d');
 ren.setAnimationLoop(()=>{ if(!sec.classList.contains('on'))return; // parado quando a vista está fechada
  ctl.update(); ren.render(scene,cam);
  if(showL){const w=ren.domElement.clientWidth,h=ren.domElement.clientHeight, taken=[];
   for(const o of lab){v3.copy(o.v); v3.y*=ex; v3.project(cam); let vis=v3.z<1&&Math.abs(v3.x)<1.05&&Math.abs(v3.y)<1.05;
    if(vis){const x=(v3.x+1)/2*w, y=(1-v3.y)/2*h-4, bw=o.w||(o.w=o.d.offsetWidth||120), rr=[x-bw/2-2,y-24,x+bw/2+2,y];
     if(taken.some(t=>rr[0]<t[2]&&rr[2]>t[0]&&rr[1]<t[3]&&rr[3]>t[1]))vis=false; else{taken.push(rr); o.d.style.left=x+'px'; o.d.style.top=y+'px';}}
    o.d.style.display=vis?'':'none';}}
 });
}
