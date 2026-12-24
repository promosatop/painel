/* Siga a gota (Mapa > 3D): a pessoa solta uma gota num ponto do relevo e a câmera a acompanha pela rede de rios até a borda do mapa;
   um mapa pequeno mostra o resto da viagem até o mar (assets/maquete3d/gota_mar.json, scripts/gota/gerar_mar.py).
   O caminho é o mesmo de "Para onde vai a água?": calculado em maquete3d.js. Link direto: #mapa3d?gota=lat,lon (ou gota=1 para escolher o ponto). */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nf=(v,d=0)=>Number(v).toLocaleString('pt-BR',{maximumFractionDigits:d});
const minus=n=>n.replace(/^(Rio|Ribeirão|Córrego) /,m=>m.toLowerCase());
const PASSO=40; // metros entre os pontos do caminho

export function criarGota(o){
 const {THREE,cam,ctl,view,scene,M,wx,wz,zM,altBase,caminho,trilha,limpaTrilha,agua,ll2utm,utm2ll,lugares,limite,dentroPol,parado}=o;
 const m3=view.parentElement, card=document.createElement('div'), pingo=document.createElement('div');
 card.className='m3-gt'; card.hidden=true; card.setAttribute('role','region'); card.setAttribute('aria-label','Siga a gota');
 pingo.className='m3-pingo'; pingo.hidden=true; pingo.innerHTML='<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 1.5C12 1.5 2.5 12 2.5 18.5a9.5 9.5 0 0 0 19 0C21.5 12 12 1.5 12 1.5z" fill="#1f86ff" stroke="#fff" stroke-width="2"/><path d="M7 18.5a5 5 0 0 0 4 5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/></svg>';
 view.append(pingo,card);
 const bt=$('m3Gota'); let V=null, espera=false, UCS=null, MAR=null, ult=0, marT=0;
 const v3=new THREE.Vector3(), calmo=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 const estado=on=>{m3.classList.toggle('m3-gota',on); card.hidden=!on; bt.setAttribute('aria-pressed',on);};

 function fechar(){V=null; subir(0); espera=false; cancelAnimationFrame(marT); pingo.hidden=true; limpaTrilha(); estado(false); view.classList.remove('m3-mira'); if(/^#mapa3d\?gota/.test(location.hash))try{history.replaceState(null,'','#mapa3d');}catch(e){}}
 function convidar(aviso){V=null; cancelAnimationFrame(marT); pingo.hidden=true; limpaTrilha(); espera=true; estado(true); view.classList.add('m3-mira');
  const ini=['Ouro Preto (Sede)','Cachoeira do Campo','Lavras Novas','Miguel Burnier'].map(n=>lugares.find(l=>l.n===n)).filter(Boolean);
  card.innerHTML=`<button type="button" class="m3-gx" data-g="x" aria-label="Fechar">×</button><h3>Siga a gota</h3><p>${aviso?esc(aviso):'Toque em qualquer ponto do relevo para soltar uma gota de chuva e acompanhar o caminho dela.'}</p><div class="m3-gb">${ini.map((l,i)=>`<button type="button" data-l="${lugares.indexOf(l)}">${esc(l.k==='sede'?'Da Sede':'De '+l.n)}</button>`).join('')}</div>`;}

 /* ---------- a viagem ---------- */
 function preparar(X,Y){const c=caminho(X,Y); if(c.erro)return c;
  const p=[c.pts[0]], de=[0]; // de[i]: posição, no caminho detalhado, do ponto i do original
  for(let i=1;i<c.pts.length;i++){const [a,b]=c.pts[i-1],[x,y]=c.pts[i], n=Math.max(1,Math.ceil(Math.hypot(x-a,y-b)/PASSO)); for(let t=1;t<=n;t++)p.push([a+(x-a)*t/n,b+(y-b)*t/n]); de.push(p.length-1);}
  const d=[0]; for(let i=1;i<p.length;i++)d.push(d[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  const ev=[{i:0,t:'Começou a descer pela encosta'},...c.marcas.map(m=>({i:de[m.i],t:'Entrou no '+minus(m.n),rio:m.n}))];
  if(c.saiuI!=null)ev.push({i:de[c.saiuI],t:'Saiu do município de Ouro Preto',f:1,rio:'Já fora de Ouro Preto'});
  const perto=(id,r,txt)=>{const cm=agua.camadas.find(k=>k.id===id); if(cm)for(const [lo,la,n,det] of cm.itens){const [x,y]=ll2utm(la,lo); let b=r,bi=-1; for(let i=0;i<p.length;i++){const q=Math.hypot(p[i][0]-x,p[i][1]-y); if(q<b){b=q;bi=i;}} if(bi>=0)ev.push({i:bi,t:txt(n,det),f:1});}};
  perto('iqa',300,(n,det)=>{const m=/IQA ([\d.]+) \((.+?)\) em (\d+)/.exec(det||''); return `Passou pela estação do Igam ${n.replace(/^Estação /,'').split(' · ')[0]}`+(m?`: qualidade da água ${m[2].toLowerCase()} em ${m[3]}`:'');});
  perto('cap',150,n=>`Passou pela captação ${n.replace(/^Captação (CAB )?/,'')}, de onde sai água para abastecimento`);
  perto('ete',200,n=>`Passou pela ${n}`);
  if(UCS){const dentro=new Set(); for(let i=0;i<p.length;i+=4)for(const u of UCS)if(!dentro.has(u.n)&&u.g.some(r=>dentroPol(p[i][0],p[i][1],r))){dentro.add(u.n); ev.push({i,t:(i<4?'Começou dentro de: ':'Entrou na unidade de conservação ')+u.n,uc:1});}}
  ev.sort((a,b)=>a.i-b.i); // a ordem de quem começa junto é mantida
  const alt=q=>zM(q[0],q[1])*1000+altBase, lg=lugares.reduce((b,l)=>{const q=Math.hypot(l.x-X,l.y-Y); return !b||q<b.q?{l,q}:b;},null);
  return {...c,p,d,ev,tot:d[d.length-1],z0:alt(p[0]),z1:alt(p[p.length-1]),alt,lugar:lg.l.k==='sede'?'Perto da Sede':'Perto de '+lg.l.n,X,Y};}
 async function soltar(X,Y){espera=false; view.classList.remove('m3-mira');
  if(!UCS)try{UCS=(await (await fetch('assets/maquete3d/ucs.json?v=1')).json()).ucs;}catch(e){}
  const c=preparar(X,Y); if(c.erro){convidar(c.erro+' Escolha outro ponto.'); return;}
  limpaTrilha(); cancelAnimationFrame(marT); V={...c,t:0,dur:Math.min(48,12+c.tot/1000*.55),i:0,e:0,pausa:false,segue:true,linhas:trilha(c.p),dir:null,vis:[]};
  V.linhas.forEach(l=>{l.geometry.instanceCount=0;}); estado(true); ult=performance.now();
  const [la,lo]=utm2ll(X,Y); V.la=la; V.lo=lo; try{history.replaceState(null,'',`#mapa3d?gota=${la.toFixed(5)},${lo.toFixed(5)}`);}catch(e){}
  if(calmo()){V.segue=false; terminar(); return;}
  pingo.hidden=false; pingo.classList.remove('cai'); void pingo.offsetWidth; pingo.classList.add('cai');
  card.innerHTML=`<button type="button" class="m3-gx" data-g="x" aria-label="Fechar">×</button><h3 id="m3Gr">${esc(V.lugar)}</h3><p class="m3-gn"><b id="m3Gk">0 km</b> percorridos · <span id="m3Ga"></span> m de altitude</p><div class="m3-gp"><i id="m3Gp"></i></div><ol class="m3-ge" id="m3Ge" aria-live="polite"></ol><div class="m3-gb"><button type="button" data-g="p">Pausar</button><button type="button" data-g="s" hidden>Voltar a seguir</button><button type="button" data-g="f">Pular para o fim</button></div>`;}
 const suave=u=>u<.08?u*u/.16:u-.04; // começa devagar
 function eventos(){while(V.e<V.ev.length&&V.ev[V.e].i<=V.i){const e=V.ev[V.e++]; if(e.rio)$('m3Gr').textContent=e.rio; V.vis.push(e);}
  const h=V.vis.slice(-2).reverse().map(e=>`<li>${esc(e.t)}</li>`).join(''); if(V.h!==h){V.h=h; $('m3Ge').innerHTML=h;}}
 const em=(s)=>{let i=V.i; while(i<V.d.length-2&&V.d[i+1]<s)i++; while(i>0&&V.d[i]>s)i--; const k=Math.max(0,Math.min(1,(s-V.d[i])/(V.d[i+1]-V.d[i]||1))),a=V.p[i],b=V.p[i+1]||a; return {i,x:a[0]+(b[0]-a[0])*k,y:a[1]+(b[1]-a[1])*k};};
 // no celular o cartão cobre a parte de baixo: a vista sobe para a gota e o caminho ficarem à mostra
 const subir=f=>{const w=view.clientWidth,h=view.clientHeight; if(f&&w<700)cam.setViewOffset(w,h,0,Math.round(h*f),w,h); else if(cam.view&&cam.view.enabled)cam.clearViewOffset();};
 function quadro(){if(!V||V.fim)return; const n=performance.now(), dt=Math.min(.1,(n-ult)/1000); ult=n; if(!V.pausa)V.t+=dt;
  const u=Math.max(0,Math.min(1,(V.t-1.6)/V.dur)), s=Math.min(V.tot,suave(u)/.96*V.tot), q=em(s); V.i=q.i; V.pos=q;
  V.linhas.forEach(l=>{l.geometry.instanceCount=Math.max(0,q.i);});
  $('m3Gk').textContent=nf(s/1000,s<10000?1:0)+' km'; $('m3Ga').textContent=nf(Math.round(V.alt([q.x,q.y])/5)*5); $('m3Gp').style.width=(s/V.tot*100)+'%'; eventos();
  subir(.2*Math.min(1,V.t/1.5));
  if(V.segue){const f=em(Math.min(V.tot,s+900+s*.06)), b=em(Math.max(0,s-500)), ex=o.ex(); let dx=f.x-b.x, dy=-(f.y-b.y); const L=Math.hypot(dx,dy)||1; dx/=L; dy/=L;
   if(!V.dir)V.dir=[dx,dy]; const g=1-Math.exp(-dt*.7); V.dir[0]+=(dx-V.dir[0])*g; V.dir[1]+=(dy-V.dir[1])*g; const m=Math.hypot(...V.dir)||1, ux=V.dir[0]/m, uz=V.dir[1]/m;
   const dist=(2.4+Math.min(6,s/1000*.12))*(cam.aspect<.8?1.35:1), tx=wx(q.x), tz=wz(q.y), ty=zM(q.x,q.y)*ex, k=1-Math.exp(-dt*(V.t<1.6?2.6:2.2));
   v3.set(tx+ux*dist*.12,ty,tz+uz*dist*.12); ctl.enableDamping=false; ctl.target.lerp(v3,k); v3.set(tx-ux*dist*.8,ty+dist*.72,tz-uz*dist*.8); cam.position.lerp(v3,k);
   const X=(cam.position.x-wx(M.x0))*1000+M.x0, Y=M.y1-(cam.position.z-wz(M.y1))*1000, solo=zM(X,Y)*ex+.35; if(cam.position.y<solo)cam.position.y=solo;}
  if(u>=1)terminar();}
 // depois de ctl.update(): a gota é desenhada como etiqueta, sempre visível
 function posicionar(){if(!V||!V.pos||pingo.hidden)return; const w=view.clientWidth,h=view.clientHeight; v3.set(wx(V.pos.x),zM(V.pos.x,V.pos.y)*o.ex(),wz(V.pos.y)).project(cam); const vis=v3.z<1&&Math.abs(v3.x)<1.1&&Math.abs(v3.y)<1.1; pingo.style.visibility=vis?'':'hidden'; pingo.style.transform=`translate(${(v3.x+1)/2*w}px,${(1-v3.y)/2*h}px)`;}
 ctl.addEventListener('start',()=>{if(V&&!V.fim&&V.segue){V.segue=false; ctl.enableDamping=true; const b=card.querySelector('[data-g="s"]'); if(b)b.hidden=false;}});

 /* ---------- chegada ---------- */
 function destino(){const s=V.sub; if(!s)return null; return /^DO/.test(s.ch)?{r:'doce',b:'rio Doce',m:'no Espírito Santo'}:{r:/SF3/.test(s.ch)||/Colônia/.test(s.n)?'par':'vel',b:'rio São Francisco',m:'na divisa entre Alagoas e Sergipe'};}
 function terminar(){const D=V.dest=destino(); V.fim=true; subir(0); V.i=V.p.length-1; V.pos={i:V.i,x:V.p[V.i][0],y:V.p[V.i][1]}; V.linhas.forEach(l=>{l.geometry.instanceCount=V.p.length-1;}); ctl.enableDamping=true; pingo.hidden=true;
  const nm=V.nomes, desce=Math.max(0,Math.round((V.z0-V.z1)/10)*10), mm=V.ev.filter(e=>e.f);
  card.innerHTML=`<button type="button" class="m3-gx" data-g="x" aria-label="Fechar">×</button><h3>${V.borda?'A gota chegou à borda do mapa':'Fim do trecho mapeado'}</h3><div class="m3-gf"><div><p><b>${nf(V.tot/1000,V.tot<10000?1:0)} km</b> de viagem e <b>${nf(desce)} m</b> de descida.${D?` Daqui, a água segue até o <b>${D.b}</b> e chega ao mar ${D.m}.`:''}</p><p class="m3-gc">${nm.length?esc(nm.concat(D&&!nm.includes(D.b.replace('rio ','Rio '))?['…',D.b.replace('rio ','Rio ')]:[],D?['Oceano Atlântico']:[]).join(' → ')):'Os córregos do caminho não têm nome nas fontes oficiais.'}</p></div>${D?'<svg id="m3Mar" class="m3-gm" role="img" aria-label="Mapa simplificado do caminho de Ouro Preto até o mar"></svg>':''}</div>${mm.length?`<details><summary>O que havia no caminho (${mm.length})</summary><ul>${mm.map(e=>`<li>${esc(e.t)}</li>`).join('')}</ul></details>`:''}<p class="m3-gs">Menos de 2% do esgoto coletado em Ouro Preto é tratado (dados de 2025). O que não é tratado segue pelos rios. <button type="button" class="linkbtn lk" data-goto="bacias">Ver Rios e bacias →</button></p><div class="m3-gb"><button type="button" class="m3-gi" data-g="c">Compartilhar</button><button type="button" data-g="r">Ver de novo</button><button type="button" data-g="n">Soltar outra</button></div>`;
  o.enquadrar(V.p); if(D)mar(D.r);}
 async function mar(r){try{MAR=MAR||await (await fetch('assets/maquete3d/gota_mar.json?v=1')).json();}catch(e){return;} const s=$('m3Mar'); if(!s||!V)return;
  const [x0,,,y1]=MAR.bbox, [,y0,x1]=MAR.bbox, k=100/(x1-x0), f=.965, H=(y1-y0)*k/f, P=q=>[((q[0]-x0)*k),((y1-q[1])*k/f)], tr=l=>l.map((q,i)=>(i?'L':'M')+P(q).map(v=>v.toFixed(1)).join(',')).join(''), R=MAR.rotas[r], fim=P(R[R.length-1]), ini=P(R[0]);
  s.setAttribute('viewBox',`0 0 100 ${H.toFixed(1)}`);
  s.innerHTML=`<rect width="100" height="${H}" class="ma"/><path class="mu" d="${MAR.uf.map(u=>tr(u)+'Z').join('')}"/><path class="mr" d="${tr(R)}"/><path class="mv" id="m3MarV" d="${tr(R)}"/><circle cx="${ini[0]}" cy="${ini[1]}" r="2.6" class="mo"/><text x="${ini[0]-4}" y="${ini[1]+(r==='doce'?9:9)}" text-anchor="middle">Ouro Preto</text><circle id="m3MarG" r="3" class="mg"/>`;
  const c=$('m3MarV'), g=$('m3MarG'), T=c.getTotalLength(), por=u=>{c.style.strokeDasharray=`${T*u} ${T}`; const q=c.getPointAtLength(T*u); g.setAttribute('cx',q.x); g.setAttribute('cy',q.y);};
  if(calmo()){por(1); return;} const t0=performance.now(), a=()=>{if(!s.isConnected)return; const u=Math.min(1,(performance.now()-t0)/4200); por(u); if(u<1)marT=requestAnimationFrame(a);}; a();}
 function compartilhar(){const D=V.dest, W=V, C=window.COMPARTILHAR, km=nf(W.tot/1000,W.tot<10000?1:0); if(!C)return;
  const fatos=[[km+' km','de viagem até a borda do mapa'],[nf(Math.max(0,Math.round((W.z0-W.z1)/10)*10))+' m','de descida pelo relevo']];
  if(W.nomes.length)fatos.push([String(W.nomes.length),W.nomes.length>1?'rios e córregos com nome no caminho':'rio ou córrego com nome no caminho']); if(D)fatos.push([D.b.replace(/^rio /,'Rio '),'leva esta água ao mar, '+D.m]);
  C.abrir({nome:'Siga a gota: '+W.lugar.toLowerCase().replace(/^perto da sede/,'perto da Sede').replace(/^perto de .*/,()=>'perto de '+W.lugar.slice(9)),url:`https://promosatop.ufop.br/#mapa3d?gota=${W.la.toFixed(5)},${W.lo.toFixed(5)}`,aviso:'Quem receber o link verá a gota sair deste mesmo ponto.',
   msg:`*Para onde vai a chuva que cai em Ouro Preto?*\n\nSoltei uma gota ${W.lugar.toLowerCase()==='perto da sede'?'perto da Sede':'perto de '+W.lugar.slice(9)} e segui o caminho dela no mapa 3D${D?', rumo ao '+D.b:''}.`,
   imagem:()=>({tipo:'Siga a gota',nome:W.lugar,sub:D?'A água daqui vai para o '+D.b:'O caminho da água',fatos,fonte:'Caminho calculado pelo relevo GEM-15 (Google); nomes: Igam e ANA. PromoSAT-OP',
    desenho:(c,x,y,w,h)=>{let a=1e9,b=-1e9,e=1e9,f=-1e9; for(const q of [...limite.flat(),...W.p]){a=Math.min(a,q[0]);b=Math.max(b,q[0]);e=Math.min(e,q[1]);f=Math.max(f,q[1]);}
     const s=Math.min((w-40)/(b-a),(h-20)/(f-e)), ox=x+(w-(b-a)*s)/2, oy=y+(h-(f-e)*s)/2, P=q=>[ox+(q[0]-a)*s,oy+(f-q[1])*s], L=l=>{c.beginPath(); l.forEach((q,i)=>c[i?'lineTo':'moveTo'](...P(q)));};
     c.lineJoin=c.lineCap='round'; limite.forEach(r=>{L(r); c.closePath(); c.fillStyle='#34322e'; c.fill(); c.strokeStyle='#5f5b54'; c.lineWidth=2; c.stroke();});
     L(W.p); c.strokeStyle='#56b4ff'; c.lineWidth=7; c.stroke(); const [gx,gy]=P(W.p[0]); c.beginPath(); c.arc(gx,gy,13,0,7); c.fillStyle='#fff'; c.fill(); c.beginPath(); c.arc(gx,gy,8,0,7); c.fillStyle='#d9622b'; c.fill();}})});}

 card.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return; if(b.dataset.l){const l=lugares[+b.dataset.l]; soltar(l.x,l.y); return;} const g=b.dataset.g; if(!g)return;
  if(g==='x'){fechar(); bt.focus({preventScroll:true});} else if(g==='n')convidar(); else if(!V)return;
  else if(g==='p'){V.pausa=!V.pausa; b.textContent=V.pausa?'Continuar':'Pausar';} else if(g==='s'){V.segue=true; b.hidden=true;} else if(g==='f')terminar(); else if(g==='r')soltar(V.X,V.Y); else if(g==='c')compartilhar();});
 bt.addEventListener('click',()=>{if(card.hidden)convidar(); else fechar();});
 return {esperando:()=>espera,soltar,convidar,fechar,quadro,posicionar,ativa:()=>!!V&&!V.fim};
}
