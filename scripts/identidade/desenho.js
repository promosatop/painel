/* Desenhos da identidade visual (dez/2026), feitos só com dados do painel. Roda no navegador, chamado por gerar.js. */
window.DESENHO=(()=>{
const P='assets/maquete3d/';let M,L,R,Z,ZL,MASC,MINAS;
const bmp=async u=>createImageBitmap(await(await fetch(u)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
const pix=(b,w,h)=>{const c=new OffscreenCanvas(w,h),x=c.getContext('2d');x.drawImage(b,0,0);return x.getImageData(0,0,w,h).data;};
const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.lineJoin=x.lineCap='round';return[c,x];};
const utm=(lo,la)=>{const a=6378137,f=1/298.257222101,e2=f*(2-f),ep=e2/(1-e2),k0=.9996,p=la*Math.PI/180,l=(lo+45)*Math.PI/180,s=Math.sin(p),co=Math.cos(p),t=Math.tan(p)**2,n=a/Math.sqrt(1-e2*s*s),c=ep*co*co,A=l*co,m=a*((1-e2/4-3*e2*e2/64)*p-(3*e2/8+3*e2*e2/32)*Math.sin(2*p)+(15*e2*e2/256)*Math.sin(4*p));return[k0*n*(A+(1-t+c)*A**3/6)+5e5,k0*(m+n*Math.tan(p)*(A*A/2+(5-t+9*c)*A**4/24))+1e7];};
function media(A,n){const w=M.W,h=M.H,B=new Float32Array(A.length),C=new Float32Array(A.length),lim=(v,m)=>Math.min(m-1,Math.max(0,v));
 for(let y=0;y<h;y++){let s=0;for(let q=-n;q<=n;q++)s+=A[y*w+lim(q,w)];for(let i=0;i<w;i++){B[y*w+i]=s/(2*n+1);s+=A[y*w+lim(i+n+1,w)]-A[y*w+lim(i-n,w)];}}
 for(let i=0;i<w;i++){let s=0;for(let q=-n;q<=n;q++)s+=B[lim(q,h)*w+i];for(let y=0;y<h;y++){C[y*w+i]=s/(2*n+1);s+=B[lim(y+n+1,h)*w+i]-B[lim(y-n,h)*w+i];}}return C;}
function limite(f){const p=new Path2D();for(const pl of(typeof L[0][0][0]==='number'?[L]:L))for(const r of pl){r.forEach((q,i)=>i?p.lineTo(...f(...q)):p.moveTo(...f(...q)));p.closePath();}return p;}
async function carregar(){M=await(await fetch(P+'meta.json')).json();L=await(await fetch(P+'limite.json')).json();R=await(await fetch(P+'rios.json')).json();
 const d=pix(await bmp(P+'altura.png'),M.W,M.H);ZL=new Float32Array(M.W*M.H);for(let k=0;k<ZL.length;k++)ZL[k]=M.zmin+(d[4*k]<<8|d[4*k+1])*M.zscale;
 Z=ZL;for(let i=0;i<3;i++)Z=media(Z,4);ZL=media(media(ZL,1),1);
 const c=new OffscreenCanvas(M.W,M.H),x=c.getContext('2d');x.fill(limite((a,b)=>[(a-M.x0)/M.res,(M.y1-b)/M.res]),'evenodd');const m=x.getImageData(0,0,M.W,M.H).data;MASC=new Uint8Array(M.W*M.H);for(let k=0;k<MASC.length;k++)MASC[k]=m[4*k+3]>127;
 MINAS=(await(await fetch('dados/mapa_minas_historicas.json')).json()).features.map(q=>utm(...q.geometry.coordinates));}
const med=v=>v.slice().sort((a,b)=>a-b)[v.length>>1];
/* janela: canto noroeste (km a partir do canto da grade), largura em km, tamanho em px */
const vista=(kx,ky,kw,w)=>{const s=w/(kw*1000);return{s,f:(a,b)=>[(a-M.x0-kx*1000)*s,(M.y1-ky*1000-b)*s],kx,ky};};
const NIV=[0,780,880,980,1080,1180,1290,1400,1530];
function folhas(x,v,w,h,pal,som){const F=new Float32Array(w*h),q=1/(v.s*M.res);
 for(let y=0;y<h;y++){const r=Math.max(0,Math.min(M.H-1.001,y*q+v.ky*1000/M.res)),b=r|0,fy=r-b;for(let i=0;i<w;i++){const u=Math.max(0,Math.min(M.W-1.001,i*q+v.kx*1000/M.res)),a=u|0,fx=u-a,k=b*M.W+a;F[y*w+i]=(Z[k]*(1-fx)+Z[k+1]*fx)*(1-fy)+(Z[k+M.W]*(1-fx)+Z[k+M.W+1]*fx)*fy;}}
 x.fillStyle=pal[0];x.fillRect(0,0,w,h);const e=w/2400;
 for(let n=1;n<9;n++){const o=new OffscreenCanvas(w,h),y=o.getContext('2d'),I=y.createImageData(w,h),D=I.data,c=parseInt(pal[n].slice(1),16);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i,g=Math.max(.6,Math.hypot(F[k]-F[i?k-1:k+1],F[k]-F[j?k-w:k+w])),a=(F[k]-NIV[n])/g+.5;if(a>0){D[4*k]=c>>16;D[4*k+1]=c>>8&255;D[4*k+2]=c&255;D[4*k+3]=a>=1?255:a*255;}}
  y.putImageData(I,0,0);x.shadowColor=`rgba(20,6,2,${som})`;x.shadowBlur=15*e+2;x.shadowOffsetX=7*e;x.shadowOffsetY=8*e;x.drawImage(o,0,0);}
 x.shadowColor='transparent';}
function rios(x,v,cor,l){x.strokeStyle=cor;R.c.forEach((g,i)=>{x.lineWidth=l[i];x.beginPath();for(const t of g){let a=R.x0+t[0],b=R.y1-t[1];x.moveTo(...v.f(a,b));for(let k=2;k<t.length;k+=2){a+=t[k];b-=t[k+1];x.lineTo(...v.f(a,b));}}x.stroke();});}
const COR={
 serra:{c:['#4a1512','#6d2016','#8f301a','#b0461f','#c9632b','#da8440','#e6a65c','#efc684','#f7e4b9'],e:['#120b0a','#25110f','#3d1713','#5a2016','#7d2f19','#a3441d','#c66427','#dd8d3e','#ebb968']},
 agua:{c:['#0d3b52','#114a65','#165a79','#1c6b8d','#2a7da0','#4090b0','#5ca4c0','#7cb8cf','#a0cddd'],e:['#06141c','#08202c','#0a2c3c','#0d394d','#11475f','#165672','#1c6686','#247799','#2f89ab']},
 minas:{c:['#a8690f','#b87614','#c6841b','#d29226','#dca035','#e5ae48','#ecbb5e','#f2c877','#f6d592'],e:['#1a1208','#2a1c0a','#3a270d','#4c3310','#5f4013','#734e17','#875d1c','#9a6c22','#ac7b2a']}};
function serra(t,kx,ky,kw,w,h){const[c,x]=tela(w,h),v=vista(kx,ky,kw,w);folhas(x,v,w,h,COR.serra[t],.42);x.strokeStyle='#fffaf0';x.lineWidth=w>1500?4.2:3;x.stroke(limite(v.f));return c;}
function agua(t,kx,ky,kw,w,h){const[c,x]=tela(w,h),v=vista(kx,ky,kw,w),e=v.s*1000/34;folhas(x,v,w,h,COR.agua[t],.3);rios(x,v,t==='e'?'#f4e7c8':'#fff6e0',[1.5,3.2,6.6,12].map(n=>n*e));x.strokeStyle='#e8742f';x.lineWidth=5*e;x.stroke(limite(v.f));return c;}
function minas(t,px,py,kw,w,h){const mx=(med(MINAS.map(a=>a[0]))-M.x0)/1000,my=(M.y1-med(MINAS.map(a=>a[1])))/1000;const[c,x]=tela(w,h),v=vista(mx-kw*px,my-kw*h/w*py,kw,w);folhas(x,v,w,h,COR.minas[t],.28);const e=w>1500?1:.8;rios(x,v,t==='e'?'rgba(255,240,205,.3)':'rgba(90,45,5,.4)',[1.8,2.6,4,6].map(n=>n*e));x.fillStyle=t==='e'?'#ffe9b0':'#3b1208';for(const p of MINAS){const a=v.f(...p);x.beginPath();x.arc(a[0],a[1],5.2*e,0,7);x.fill();}return c;}
async function mata(t,w){const A=pix(await bmp(P+'uso_1985.png'),...M.tex),B=pix(await bmp(P+'uso_2025.png'),...M.tex),[tw,th]=M.tex,o=new OffscreenCanvas(tw,th),y=o.getContext('2d'),I=y.createImageData(tw,th),D=I.data,nat=v=>v===1||v===2;
 const cor=t==='e'?[[38,112,74],[142,158,92],[240,112,48],[24,20,17]]:[[44,120,80],[163,178,104],[224,84,32],[243,231,205]];
 for(let k=0;k<tw*th;k++){const a=A[4*k],b=B[4*k],q=cor[nat(b)?b-1:nat(a)?2:3];D[4*k]=q[0];D[4*k+1]=q[1];D[4*k+2]=q[2];D[4*k+3]=255;}y.putImageData(I,0,0);
 // recorta a moldura vazia em volta do município
 const xs=[],ys=[];for(const pl of(typeof L[0][0][0]==='number'?[L]:L))for(const r of pl)for(const q of r){xs.push(q[0]);ys.push(q[1]);}
 const mn=a=>a.reduce((p,q)=>Math.min(p,q)),mxx=a=>a.reduce((p,q)=>Math.max(p,q)),x0=mn(xs)-900,x1=mxx(xs)+1500,y0=mn(ys)-1700,y1=mxx(ys)+900,s=w/(x1-x0),[c,x]=tela(w,Math.round((y1-y0)*s)),f=(a,b)=>[(a-x0)*s,(y1-b)*s],l=limite(f);
 x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=.014*w;x.shadowOffsetX=.007*w;x.shadowOffsetY=.009*w;x.fillStyle='#777';x.fill(l,'evenodd');x.shadowColor='transparent';x.clip(l,'evenodd');x.imageSmoothingQuality='high';x.drawImage(o,(M.x0-x0)*s,(y1-M.y1)*s,(M.x1-M.x0)*s,(M.y1-M.y0)*s);return c;}
/* gravura: perfis de oeste a leste, com os rios assentados sobre o relevo; fundo transparente */
function gravura(t,w,h,passo){const[c,x]=tela(w,h),k0=[M.W,0,M.H,0];for(let r=0;r<M.H;r++)for(let i=0;i<M.W;i++)if(MASC[r*M.W+i]){k0[0]=Math.min(k0[0],i);k0[1]=Math.max(k0[1],i);k0[2]=Math.min(k0[2],r);k0[3]=Math.max(k0[3],r);}
 const s=(w-20)/(k0[1]-k0[0]),ky=.62,ex=.066*w/820,topo=.11*w,X=i=>10+(i-k0[0])*s,Y=(r,z)=>topo+(r-k0[2])*s*ky-(z-900)*ex,e=w/820;
 for(let r=k0[2];r<=k0[3];r+=passo){let i=0;while(i<M.W){while(i<M.W&&!MASC[r*M.W+i])i++;if(i>=M.W)break;const a=i;while(i<M.W&&MASC[r*M.W+i])i++;if(i-a<3)continue;const y=k=>Y(r,Z[r*M.W+k]);
  x.beginPath();x.moveTo(X(a),y(a));for(let k=a+1;k<i;k++)x.lineTo(X(k),y(k));x.lineTo(X(i-1),y(i-1)+40*e);x.lineTo(X(a),y(a)+40*e);x.closePath();x.globalCompositeOperation='destination-out';x.fill();x.globalCompositeOperation='source-over';
  x.strokeStyle=t==='e'?'#e9dfcd':'#241c17';for(let k=a+2;k<i;k+=2){const g=(Z[r*M.W+k-2]-Z[r*M.W+k])/120;x.lineWidth=e*Math.max(.35,Math.min(1.8,.65+g*2.4));x.beginPath();x.moveTo(X(k-2),y(k-2));x.lineTo(X(k),y(k));x.stroke();}}}
 x.strokeStyle=t==='e'?'#6fb4e8':'#1f6fb2';R.c.forEach((g,n)=>{if(!n)return;x.lineWidth=e*[0,.9,1.9,3.2][n];x.beginPath();for(const l of g){let a=l[0],b=l[1],on=false;for(let k=0;k<l.length;k+=2){if(k){a+=l[k];b+=l[k+1];}const i=Math.round(a/M.res),r=Math.round(b/M.res);if(i<0||r<0||i>=M.W||r>=M.H||!MASC[r*M.W+i]){on=false;continue;}const p=[X(a/M.res),Y(b/M.res,Z[r*M.W+i])];on?x.lineTo(...p):x.moveTo(...p);on=true;}}x.stroke();});return c;}
return{carregar,serra,agua,minas,mata,gravura};
})();
