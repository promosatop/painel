/* Como a neblina se forma na Sede (tema Clima): história em passos sobre o relevo real, em 3D.
   Relevo: GEM-15 (30 m) em assets/clima3d/relevo.png; R e G = altitude (0,1 m acima de 800 m), B = altura acima do piso do vale (2 m).
   Imagem: CBERS-4A (INPE) em chao.webp. Luzes: posições de ruas do CNEFE (IBGE), em dezenas de metros.
   Os três arquivos vêm de scripts/clima3d/preparar.py. A neblina, o vento e as partículas são ILUSTRATIVOS: não são medição nem previsão. */
import * as THREE from 'three';
import {OrbitControls} from './lib/three/OrbitControls.js';

const P='assets/clima3d/', W=384, H=352, RES=30, X0=650400, Y1=7749600, EX=1.5, KM=1/1000, BASE=780;
const LX=(W-1)*RES*KM, LZ=(H-1)*RES*KM;
const wx=X=>(X-X0)*KM-LX/2, wz=Y=>(Y1-Y)*KM-LZ/2, wy=a=>(a-BASE)*KM*EX;
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;

/* Cada passo guarda o texto e o estado da cena. sol: [direção leste, altura, sul]; T: altura da neblina de vale em metros. */
const SEDE=[656200,7745000];
const PASSOS=[
 {q:'Manhã clara',t:'A cidade mora num vale entre duas serras',x:'O centro da Sede fica a cerca de 1.160 metros de altitude. Ao norte está a Serra de Ouro Preto. Ao sul, a Serra do Itacolomi, que passa de 1.700 metros. Esse formato segura o ar, a umidade e o frio.',
  cam:[1.7,5.3,7.4],alvo:[.1,.1,.1],sol:[.55,.75,.35],dia:1,quente:0,T:0,n:0,nuvem:0,p:null,rot:['serra','ita','centro','cruz']},
 {q:'Tarde',t:'De dia, o sol esquenta e a umidade sobe',x:'As matas, os córregos e o solo molhado devolvem água para o ar, na forma de vapor. O vapor é invisível. Aqui não falta água para isso: chove perto de 2.000 milímetros por ano.',
  cam:[3.4,4.6,6.4],alvo:[.1,.3,.1],sol:[-.35,.85,.3],dia:1,quente:.35,T:0,n:0,nuvem:0,p:'vapor',rot:['centro','ita']},
 {q:'Começo da noite',t:'Sem nuvens, o chão perde calor depressa',x:'Depois que o sol se põe, o chão e os telhados soltam o calor do dia. Se o céu está limpo, esse calor escapa para o alto. O ar encostado no chão esfria junto.',
  cam:[-3.6,3.9,6.2],alvo:[0,.35,-.2],sol:[-.9,.12,.2],dia:.62,quente:.8,T:0,n:0,nuvem:0,p:'calor',rot:['serra','centro']},
 {q:'Noite',t:'O ar frio escorre das serras para o vale',x:'O ar frio pesa mais que o ar quente. Por isso ele desce as encostas, devagar, como se fosse água, e se junta nas partes baixas. O fundo do vale vira uma bacia de ar frio.',
  cam:[-2.7,2.8,4.5],alvo:[.2,.35,-.4],sol:[.3,.7,-.5],dia:.1,quente:0,T:14,n:.25,nuvem:0,p:'frio',rot:['serra','fundo']},
 {q:'Madrugada',t:'O vapor vira gotinhas, e o vale enche de neblina',x:'Quanto mais frio o ar, menos vapor ele consegue guardar. Quando chega ao limite, o vapor vira gotas minúsculas. É a neblina: uma nuvem encostada no chão. Os pontos mais altos podem ficar acima dela, com céu limpo.',
  cam:[2.9,2.9,4.6],alvo:[.1,.35,-.1],sol:[.3,.7,-.5],dia:.27,quente:0,T:112,n:1,nuvem:0,p:null,rot:['serra','centro','cruz']},
 {q:'Meio da manhã',t:'O sol esquenta o vale, e a neblina se desfaz',x:'O chão se aquece, as gotas voltam a ser vapor e a neblina vai sumindo. O mesmo céu limpo que esfriou a madrugada deixa a tarde esquentar. Daí vem a grande diferença de temperatura no mesmo dia.',
  cam:[4.2,3.3,4.4],alvo:[.1,.3,-.1],sol:[.85,.32,.25],dia:.9,quente:.25,T:62,n:.42,nuvem:0,p:null,rot:['centro','ita']},
 {q:'A qualquer hora',t:'Há outro caminho: a nuvem que encosta na serra',x:'O vento úmido, que aqui vem mais do sudeste, bate nas serras e é obrigado a subir. Ao subir, o ar esfria e forma nuvem na própria encosta. Essa neblina cobre primeiro os altos, pode trazer garoa e não depende de noite de céu limpo.',
  cam:[6.2,3.6,5.2],alvo:[.3,.55,-.1],sol:[.4,.8,.3],dia:.72,quente:0,T:0,n:0,nuvem:1,p:'vento',rot:['serra','ita','centro']}
];
const LUG={serra:['Serra de Ouro Preto',654400,7747400],ita:['Pico do Itacolomi',659100,7740120],centro:['Centro',656163,7745143],cruz:['Morro do Cruzeiro',655533,7743936],fundo:['Fundo do vale',657500,7744850]};

const RUIDO=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*vn(p)+.27*vn(p*2.1+7.3)+.15*vn(p*4.3+1.7)+.08*vn(p*8.9+3.1);}`;

let API=null;
export const cena=()=>API;

export async function iniciar(host){
 const $=s=>host.querySelector(s), vis=$('.nb-v'), calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const [bmp,luz,tex]=await Promise.all([
  fetch(P+'relevo.png?v=1').then(r=>r.blob()).then(b=>createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})),
  fetch(P+'luzes.json?v=1').then(r=>r.json()), new THREE.TextureLoader().loadAsync(P+'chao.webp?v=1')]);
 const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const cx=cv.getContext('2d',{willReadFrequently:true}); cx.drawImage(bmp,0,0);
 const px=cx.getImageData(0,0,W,H).data, Z=new Float32Array(W*H), R=new Float32Array(W*H);
 for(let k=0;k<W*H;k++){Z[k]=800+(px[4*k]<<8|px[4*k+1])/10; R[k]=px[4*k+2]*2;}
 const am=(A,x,z)=>{const u=cl((x+LX/2)/LX*(W-1),0,W-1.001),v=cl((z+LZ/2)/LZ*(H-1),0,H-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*W+i; return (A[k]*(1-f)+A[k+1]*f)*(1-g)+(A[k+W]*(1-f)+A[k+W+1]*f)*g;};
 const alt=(x,z)=>am(Z,x,z), piso=(x,z)=>am(Z,x,z)-am(R,x,z);

 const ren=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'}); const movel=matchMedia('(pointer:coarse)').matches;
 ren.setPixelRatio(Math.min(devicePixelRatio,movel?1.6:2)); vis.prepend(ren.domElement); ren.domElement.setAttribute('aria-hidden','true');
 const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(38,1,.05,60), ctl=new OrbitControls(cam,ren.domElement);
 ctl.enableZoom=false; ctl.enablePan=false; ctl.enableDamping=!calmo; ctl.minPolarAngle=.35; ctl.maxPolarAngle=1.38; ren.domElement.style.touchAction='pan-y';
 let livre=false; ctl.addEventListener('start',()=>{livre=true;});

 /* ---------- relevo ---------- */
 const pos=new Float32Array(W*H*3), uv=new Float32Array(W*H*2), idx=new Uint32Array((W-1)*(H-1)*6); let q=0;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i; pos[3*k]=i*RES*KM-LX/2; pos[3*k+1]=wy(Z[k]); pos[3*k+2]=j*RES*KM-LZ/2; uv[2*k]=i/(W-1); uv[2*k+1]=1-j/(H-1);
  if(i<W-1&&j<H-1){idx.set([k,k+W,k+1,k+1,k+W,k+W+1],q); q+=6;}}
 const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setIndex(new THREE.BufferAttribute(idx,1)); g.computeVertexNormals();
 tex.colorSpace=THREE.NoColorSpace; tex.anisotropy=4;
 // altitude e piso do vale numa textura, para a neblina encostar no chão sem corte duro
 const mf=new Uint16Array(W*H*4), hf=THREE.DataUtils.toHalfFloat; for(let k=0;k<W*H;k++){mf[4*k]=hf(Z[k]-BASE); mf[4*k+1]=hf(Z[k]-R[k]-BASE); mf[4*k+3]=hf(1);}
 const tz=new THREE.DataTexture(mf,W,H,THREE.RGBAFormat,THREE.HalfFloatType); tz.minFilter=tz.magFilter=THREE.LinearFilter; tz.needsUpdate=true;
 const U={sol:{value:new THREE.Vector3(0,1,0)},dia:{value:1},quente:{value:0},frio:{value:0},T:{value:0},n:{value:0},nuvem:{value:0},t:{value:0},tz:{value:tz},mapa:{value:tex},cor:{value:new THREE.Color()},luz:{value:0}};
 const terra=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,vertexShader:'varying vec2 u;varying vec3 n;void main(){u=uv;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D mapa,tz;uniform vec3 sol;uniform float dia,quente,frio;varying vec2 u;varying vec3 n;
  void main(){vec3 c=texture2D(mapa,u).rgb;float l=max(0.,dot(normalize(n),normalize(sol)));vec2 a=texture2D(tz,vec2(u.x,1.-u.y)).rg;float r=a.x-a.y;
  vec3 d=c*(.42+.95*l)*mix(vec3(1.),vec3(1.12,1.,.84),quente);
  float g=dot(c,vec3(.3,.6,.1));vec3 nt=mix(vec3(g),c,.35)*vec3(.34,.46,.78)*(.5+1.05*l)+vec3(.012,.02,.05);
  vec3 o=mix(nt,d,dia);
  o+=quente*(1.-dia)*vec3(.34,.13,.03)*(.35+g);
  o=mix(o,vec3(.20,.48,.88),frio*.5*smoothstep(110.,0.,r));
  gl_FragColor=vec4(o,1.);}`})); scene.add(terra);
 // laterais do bloco
 {const p=[],c=[],fundo=wy(BASE)-.12, lado=(L)=>{for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1],A=[pos[3*a],pos[3*a+1],pos[3*a+2]],B=[pos[3*b],pos[3*b+1],pos[3*b+2]]; p.push(...A,A[0],fundo,A[2],...B,...B,A[0],fundo,A[2],B[0],fundo,B[2]);}};
  const s=(n,f)=>Array.from({length:n},(_,i)=>f(i)); lado(s(W,i=>(H-1)*W+i)); lado(s(W,i=>W-1-i)); lado(s(H,i=>i*W)); lado(s(H,i=>(H-1-i)*W+W-1));
  const gl=new THREE.BufferGeometry(); gl.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  scene.add(new THREE.Mesh(gl,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:'varying float y;void main(){y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform float dia;varying float y;void main(){float f=step(.5,fract(y*5.));vec3 c=mix(vec3(.50,.29,.17),vec3(.60,.36,.21),f);gl_FragColor=vec4(c*mix(.32,1.,dia),1.);}'})));}

 /* ---------- neblina: folhas empilhadas, transparentes ---------- */
 const camadas=(N,vs,fs,ordem)=>{const pl=new THREE.PlaneGeometry(LX,LZ,120,110); pl.rotateX(-Math.PI/2); const ig=new THREE.InstancedBufferGeometry(); ig.index=pl.index; ig.attributes.position=pl.attributes.position; ig.attributes.uv=pl.attributes.uv;
  ig.instanceCount=N; ig.setAttribute('c',new THREE.InstancedBufferAttribute(Float32Array.from({length:N},(_,i)=>(i+.5)/N),1));
  const m=new THREE.Mesh(ig,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:U,
   vertexShader:`uniform sampler2D tz;uniform float T,t;attribute float c;varying float k,a;varying vec2 u,w;void main(){k=c;u=vec2(uv.x,1.-uv.y);w=position.xz;${vs}
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,a*${(KM*EX).toFixed(5)},position.z,1.);}`,
   fragmentShader:`uniform sampler2D tz;uniform float T,n,nuvem,t;uniform vec3 cor;varying float k,a;varying vec2 u,w;${RUIDO}
    void main(){vec2 z=texture2D(tz,u).rg;float d=a-z.x;if(d<0.)discard;float o;${fs} if(o<.004)discard;gl_FragColor=vec4(cor*mix(.86,1.04,k),o);}`})); m.frustumCulled=false; m.renderOrder=ordem; scene.add(m); return m;};
 const nv=movel?16:24;
 const neb=camadas(nv,'a=texture2D(tz,u).g+c*T;',
  `float f=fbm(w*1.9+vec2(t*.035,-t*.018)+k*.55);float topo=1.-smoothstep(.42,1.,k+(f-.5)*1.15);
   o=n*topo*smoothstep(0.,16.,d)*(.5+.9*f)*${(6.2/nv).toFixed(3)};`,3);
 const nuv=camadas(nv,'a=430.+c*430.;',
  `vec2 v=vec2(-.72,-.69);float f=fbm(w*1.25-v*t*.16+k*.9);float enc=1.-smoothstep(30.,190.,d);float ch=smoothstep(-.1,.35,nuvem*3.2-(dot(w,v)+4.2)*.27);
   float alto=smoothstep(.04,.3,k)*(1.-smoothstep(.75,1.,k));o=nuvem*ch*alto*enc*smoothstep(0.,24.,d)*smoothstep(.34,.62,f)*${(8/nv).toFixed(3)};`,4);

 /* ---------- luzes da cidade ---------- */
 const lp=[]; for(let i=0;i<luz.length;i+=2){const x=luz[i]*10*KM-LX/2, z=luz[i+1]*10*KM-LZ/2; lp.push(x,wy(alt(x,z)+7),z);}
 const pontos=(arr,fs,extra={},add=true)=>{const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.BufferAttribute(arr,3)); if(extra.f)ge.setAttribute('f',new THREE.BufferAttribute(extra.f,1));
  const u={o:{value:0},s:{value:extra.s||3},c:{value:new THREE.Color(extra.c||'#ffffff')}};
  const m=new THREE.Points(ge,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:u,
   vertexShader:`uniform float s;${extra.f?'attribute float f;varying float v;':''}void main(){${extra.f?'v=f;':''}vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=s*(${extra.f?'.35+.65*f':'1.'})*6./-p.z;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`uniform vec3 c;uniform float o;${extra.f?'varying float v;':''}void main(){float d=length(gl_PointCoord-.5)*2.;float a=${fs};gl_FragColor=vec4(c,a*o${extra.f?'*v':''});}`})); m.frustumCulled=false; scene.add(m); return m;};
 const dpr=ren.getPixelRatio(), luzes=pontos(new Float32Array(lp),'smoothstep(1.,.1,d)*.75',{s:3.4*dpr,c:'#ffb65c'}); luzes.renderOrder=1;

 /* ---------- partículas com rastro: ar frio, vento, vapor e calor ---------- */
 let sem=7; const rnd=()=>(sem=(sem*16807)%2147483647)/2147483647;
 // relevo suavizado para o ar não travar em cada degrau
 const S=new Float32Array(Z); for(let v=0;v<6;v++){const c=S.slice(); for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i; S[k]=(c[k]*2+c[k-1]+c[k+1]+c[k-W]+c[k+W])/6;}}
 const desce=()=>{for(let v=0;v<60;v++){let x=(rnd()-.5)*(LX-1.2), z=(rnd()-.5)*(LZ-1.2); if(am(R,x,z)<110)continue; const c=[]; let dx=0,dz=0;
   for(let s=0;s<70;s++){const e=.05, gx=(am(S,x+e,z)-am(S,x-e,z))/(2e3*e), gz=(am(S,x,z+e)-am(S,x,z-e))/(2e3*e), m=Math.hypot(gx,gz); if(m<.03)break;
    dx=dx*.6-gx/m*.4; dz=dz*.6-gz/m*.4; const l=Math.hypot(dx,dz)||1; x+=dx/l*.035; z+=dz/l*.035; if(Math.abs(x)>LX/2-.05||Math.abs(z)>LZ/2-.05)break; c.push(x,wy(alt(x,z)+16),z);}
   if(c.length>54)return c;} return null;};
 const sopra=()=>{let x=LX/2-.1, z=LZ/2-.1; if(rnd()<.5)x=(rnd()-.5)*LX*.98; else z=(rnd()-.5)*LZ*.98; const c=[]; let y=null, h=40+rnd()*200;
  for(let s=0;s<230;s++){x-=.045; z-=.043+.012*Math.sin(s*.05+h); if(x<-LX/2+.05||z<-LZ/2+.05)break; const a=Math.max(am(S,x,z),am(S,x-.25,z-.25),alt(x,z))+h; y=y==null?a:Math.max(y+(a-y)*.14,alt(x,z)+25); c.push(x,wy(y),z);} return c.length>54?c:null;};
 const sobe=(rmax,alcance)=>()=>{for(let v=0;v<40;v++){const x=(rnd()-.5)*(LX-1), z=(rnd()-.5)*(LZ-1); if(am(R,x,z)>rmax)continue; const a=alt(x,z), c=[], f=rnd()*6; for(let s=0;s<40;s++)c.push(x+.03*Math.sin(f+s*.22),wy(a+8+s*alcance/40),z+.03*Math.cos(f+s*.17)); return c;} return null;};
 const enxame=(n,faz,rastro,vel,o)=>{const T=[]; for(let i=0;i<n;i++){const c=faz(); if(c)T.push({c,n:c.length/3,f:rnd(),v:vel*(.75+rnd()*.5)});}
  const arr=new Float32Array(T.length*rastro*3), f=new Float32Array(T.length*rastro), m=pontos(arr,'smoothstep(1.,.25,d)',{...o,f},o.add!==false); m.renderOrder=5;
  return {m,anda(t){T.forEach((p,i)=>{const L=p.n-1, s=((p.f+t*p.v/L)%1)*(L+rastro*.8); for(let r=0;r<rastro;r++){const e=s-r*.8, k=i*rastro+r, ok=e>=0&&e<=L, a=cl(e,0,L-.001), j=a|0, h=a-j; for(let w=0;w<3;w++)arr[3*k+w]=lerp(p.c[3*j+w],p.c[3*j+3+w],h);
    f[k]=ok?(1-r/rastro)*Math.min(1,e/4,(L-e)/4+.15):0;}}); m.geometry.attributes.position.needsUpdate=true; m.geometry.attributes.f.needsUpdate=true;}};};
 const K=movel?.6:1, EN={frio:enxame(1000*K|0,desce,9,9,{s:4.6*dpr,c:'#b5dcff'}),vento:enxame(330*K|0,sopra,14,20,{s:4.8*dpr,c:'#ffffff',add:false}),
  vapor:enxame(620*K|0,sobe(200,330),5,6,{s:7*dpr,c:'#e9f8ff',add:false}),calor:enxame(800*K|0,sobe(600,420),6,9,{s:7*dpr,c:'#ffa04e'})};

 /* ---------- rótulos ---------- */
 const rot={}; for(const k in LUG){const [n,X,Y]=LUG[k], e=document.createElement('span'); e.className='nb-r'; e.textContent=n; vis.append(e); const x=wx(X), z=wz(Y); rot[k]={e,p:new THREE.Vector3(x,wy(alt(x,z)+(k==='centro'||k==='fundo'||k==='cruz'?55:35)),z)};}
 const v3=new THREE.Vector3(), rotulos=()=>{const w=vis.clientWidth,h=vis.clientHeight, at=PASSOS[N].rot; for(const k in rot){const r=rot[k], on=at.includes(k); v3.copy(r.p).project(cam); const x=(v3.x+1)/2*w, y=(1-v3.y)/2*h; r.e.classList.toggle('on',on&&x>30&&x<w-30&&y>26&&y<h);
   r.e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;}};

 /* ---------- estado ---------- */
 const CEU={noite:['#0a1330','#26355f'],crep:['#2d3767','#e08a55'],dia:['#8fc3e0','#e9f1ec'],nub:['#a9b7bf','#e3e6e2']}, cA=new THREE.Color(), cB=new THREE.Color();
 const mist=(a,b,t)=>'#'+cA.set(a).lerp(cB.set(b),t).getHexString();
 const ceu=E=>{const a=CEU.noite,d=E.nuvem>0?CEU.dia.map((c,i)=>mist(c,CEU.nub[i],E.nuvem)):CEU.dia, t=cl((E.dia-.1)/.8), k=cl(1-Math.abs(E.dia-.62)/.3)*E.quente; vis.style.background=`linear-gradient(${mist(mist(a[0],d[0],t),CEU.crep[0],k)},${mist(mist(a[1],d[1],t),CEU.crep[1],k)})`;};
 const NUM=['dia','quente','T','n','nuvem'];
 const alvoDe=i=>{const p=PASSOS[i], e={}; NUM.forEach(k=>e[k]=p[k]); e.frio=p.p==='frio'?1:i===4?.35:0; e.sol=p.sol.slice(); e.cam=p.cam.slice(); e.alvo=p.alvo.slice(); for(const k in EN)e['p_'+k]=p.p===k?1:0; return e;};
 let N=0, E=alvoDe(0), De=E, Pa=E, tr=1, t=0;
 const copia=e=>{const o={}; for(const k in e)o[k]=Array.isArray(e[k])?e[k].slice():e[k]; return o;};
 const mistura=u=>{for(const k in Pa)E[k]=Array.isArray(Pa[k])?Pa[k].map((v,i)=>lerp(De[k][i],v,u)):lerp(De[k],Pa[k],u);};
 const camera=()=>{const a=vis.clientWidth/vis.clientHeight, f=a<1?1.32:a<1.5?1.12:1; cam.position.set(E.alvo[0]+(E.cam[0]-E.alvo[0])*f,E.alvo[1]+.75+(E.cam[1]-E.alvo[1])*f,E.alvo[2]+(E.cam[2]-E.alvo[2])*f); ctl.target.set(E.alvo[0],E.alvo[1]+.35,E.alvo[2]);};
 const aplica=()=>{U.dia.value=E.dia; U.quente.value=E.quente; U.frio.value=E.frio; U.T.value=Math.max(E.T,.01); U.n.value=E.n; U.nuvem.value=E.nuvem; U.t.value=t; U.sol.value.set(...E.sol);
  const w=cl(E.dia); U.cor.value.setRGB(lerp(.52,.99,Math.sqrt(w)),lerp(.60,.99,Math.sqrt(w)),lerp(.78,.98,Math.sqrt(w))); neb.visible=E.n>.01; nuv.visible=E.nuvem>.01; luzes.material.uniforms.o.value=cl(1.25-E.dia*2.4)*1; luzes.visible=E.dia<.52;
  for(const k in EN){const o=E['p_'+k], m=EN[k].m; m.visible=o>.01; m.material.uniforms.o.value=o*({vento:.95,vapor:.9,calor:.8,frio:.8})[k]; if(m.visible)EN[k].anda(t);} ceu(E);};
 const quadro=dt=>{t+=dt; if(tr<1){tr=Math.min(1,tr+dt/(calmo?.001:3.2)); mistura(tr*tr*(3-2*tr)); if(!livre)camera();} aplica(); ctl.update(); ren.render(scene,cam); rotulos();};
 const medida=()=>{const w=vis.clientWidth,h=vis.clientHeight; if(!w)return; ren.setSize(w,h,false); cam.aspect=w/h; if(innerWidth>760)cam.setViewOffset(w,h,-w*.13,0,w,h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); if(!livre)camera(); if(!roda)quadro(0);};

 /* ---------- passos ---------- */
 const bol=$('.nb-b'), auto=$('[data-nb="auto"]'); let toca=false, rel=0; const DUR=11;
 bol.innerHTML=PASSOS.map((p,i)=>`<button type="button" data-i="${i}" aria-label="Passo ${i+1}: ${p.t}"></button>`).join('');
 const play=on=>{toca=on; rel=0; auto.setAttribute('aria-pressed',on); auto.textContent=on?'Pausar':'Assistir';};
 function passo(i,seco){N=cl(i,0,PASSOS.length-1); const p=PASSOS[N]; De=copia(E); Pa=alvoDe(N); tr=seco||calmo?1:0; livre=false; rel=0; if(tr===1){E=copia(Pa); camera();}
  $('.nb-q').textContent=p.q; $('.nb-t').textContent=p.t; $('.nb-x').textContent=p.x; [...bol.children].forEach((b,k)=>b.toggleAttribute('aria-current',k===N));
  $('[data-nb="ant"]').disabled=N===0; $('[data-nb="prox"]').textContent=N===PASSOS.length-1?'Rever':'Próximo'; if(!roda)quadro(0);}
 host.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return; if(b.dataset.i){play(false); passo(+b.dataset.i);} else if(b.dataset.nb==='ant'){play(false); passo(N-1);} else if(b.dataset.nb==='prox'){play(false); passo(N===PASSOS.length-1?0:N+1);}
  else if(b.dataset.nb==='auto'){if(!toca&&N===PASSOS.length-1)passo(0); play(!toca);}});

 /* só desenha quando está à vista */
 let roda=false, ult=0, tela=false, parado=false;
 const laco=n=>{if(!roda)return; const dt=Math.min(.1,(n-ult)/1000); ult=n; quadro(calmo?0:dt); if(toca&&tr===1){rel+=dt; if(rel>DUR-3.2){if(N<PASSOS.length-1)passo(N+1); else play(false);}} requestAnimationFrame(laco);};
 const liga=()=>{const on=tela&&!document.hidden&&!parado&&vis.clientWidth>0; if(on&&!roda){roda=true; ult=performance.now(); requestAnimationFrame(laco);} else if(!on)roda=false;};
 new IntersectionObserver(e=>{tela=e[e.length-1].isIntersecting; liga();},{threshold:.05}).observe(vis); document.addEventListener('visibilitychange',liga); new ResizeObserver(medida).observe(vis);
 host.classList.add('ok'); medida(); passo(0,true); play(false);
 API={passo,quadro,para(){parado=true; roda=false;},estado:()=>({N,E,t}),cam,ctl};
 return API;
}
