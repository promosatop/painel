// Praça Tiradentes em 3D: monta a praça como um grupo do three.js, em metros.
// Eixos: x = leste, y = altura, z = sul; origem em dados.ancora (UTM 23S, EPSG:32723).
// Fotos das fachadas: Paulo SP/Wikimedia e Rkieferbaum, Wikimedia Commons, CC BY-SA 4.0.
export const lerB64=async u=>Uint8Array.from(atob((await (await fetch(u)).json()).b64),c=>c.charCodeAt(0)).buffer;
export async function criarPraca(THREE,{base='./',aniso=8}={}){
 const [J,buf]=await Promise.all([fetch(base+'praca.json').then(r=>r.json()),lerB64(base+'praca_dados.json')]);
 const grupo=new THREE.Group(), mats=new Map(), tl=new THREE.TextureLoader();
 const REP=new Set(['parede','PEDRA','MURO','modulo','modP','MUSl','verde']), ALFA=new Set(['MUStop','ESC']), carga=[];
 const tex=(n,srgb=true)=>{let ok; carga.push(new Promise(r=>ok=r)); const t=tl.load(`${base}tex/${n}.webp`,()=>ok(),undefined,()=>ok()); if(srgb)t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=aniso; if(REP.has(n)||n==='calcada')t.wrapS=t.wrapT=THREE.RepeatWrapping; return t;};
 const material=n=>{ if(mats.has(n))return mats.get(n);
  const map=tex(n);
  const m=new THREE.MeshBasicMaterial({map,vertexColors:true,side:THREE.DoubleSide}); if(ALFA.has(n)){m.alphaTest=.5;}
  if(n==='chao'){const det={value:tex('calcada',false)}; // pedras do calçamento por perto; somem com a distância e no verde
   m.onBeforeCompile=s=>{s.uniforms.det=det; s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vP; varying float vD;').replace('#include <project_vertex>','#include <project_vertex>\nvP=position.xz; vD=length(mvPosition.xyz)/length(modelMatrix[0].xyz);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D det; varying vec2 vP; varying float vD;').replace('#include <map_fragment>',`#include <map_fragment>
     float cinza=1.-smoothstep(.02,.10,max(diffuseColor.g-diffuseColor.r,abs(diffuseColor.r-diffuseColor.b)-.03));
     float dd=texture2D(det,vP/2.8).r*.75+texture2D(det,vP.yx/7.3).r*.25; diffuseColor.rgb*=mix(1.,clamp(.12+dd*1.75,.25,1.9),cinza*(1.-smoothstep(25.,90.,vD)));`);};}
  mats.set(n,m); return m;};
 for(const h of J.malhas){const g=new THREE.BufferGeometry(), q=new Int16Array(buf,h.p,h.n*3), p=new Float32Array(h.n*3), c=new Uint8Array(buf,h.c,h.n), cor=new Float32Array(h.n*3);
  for(let i=0;i<h.n;i++){p[3*i]=q[3*i]/100; p[3*i+1]=q[3*i+2]/100; p[3*i+2]=-q[3*i+1]/100; cor.fill(Math.pow(c[i]/200,2.2),3*i,3*i+3);}
  g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(buf,h.uv,h.n*2),2)); g.setAttribute('color',new THREE.BufferAttribute(cor,3));
  g.setIndex(new THREE.BufferAttribute(new (h.u32?Uint32Array:Uint16Array)(buf,h.ix,h.i),1)); const m=new THREE.Mesh(g,material(h.m)); m.name=h.m; grupo.add(m);}
 const C=J.chao, alturaChao=(x,z)=>{const u=Math.min(C.nx-1.001,Math.max(0,(x-C.x0)/C.d)), v=Math.min(C.ny-1.001,Math.max(0,(-z-C.y0)/C.d)), i=u|0,j=v|0,a=u-i,b=v-j,f=(k,l)=>C.z[l*C.nx+k];
  return (f(i,j)*(1-a)+f(i+1,j)*a)*(1-b)+(f(i,j+1)*(1-a)+f(i+1,j+1)*a)*b;};
 return {grupo,ancora:J.ancora,alturaChao,pronto:Promise.all(carga)};
}
