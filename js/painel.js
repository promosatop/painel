let D = null;
const MUN = ['Ouro Preto','Mariana','Itabirito'];
const MV = {'Ouro Preto':'--s1','Mariana':'--s2','Itabirito':'--s3'};
const css = v => getComputedStyle(document.querySelector('.viz-root')).getPropertyValue(v).trim();
const nf = (v,d=0) => v==null||isNaN(v) ? '–' : v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const NS='http://www.w3.org/2000/svg';
function el(tag,attrs,parent){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e;}
const tip=document.getElementById('tip');
function showTip(html,evt,host){tip.innerHTML=html;tip.style.opacity=1;const r=host.getBoundingClientRect();let x=evt.clientX+14,y=evt.clientY+14;const w=tip.offsetWidth,h=tip.offsetHeight;if(x+w>window.innerWidth-8)x=evt.clientX-w-14;if(y+h>window.innerHeight-8)y=evt.clientY-h-14;tip.style.left=(x+window.scrollX)+'px';tip.style.top=(y+window.scrollY)+'px';}
function hideTip(){tip.style.opacity=0;}
function niceTicks(min,max,n=5){const span=max-min||1;const step0=span/n;const mag=Math.pow(10,Math.floor(Math.log10(step0)));const s=[1,2,2.5,5,10].map(m=>m*mag).find(s=>s>=step0);const lo=Math.floor(min/s)*s,hi=Math.ceil(max/s)*s;const t=[];for(let v=lo;v<=hi+s/2;v+=s)t.push(+v.toFixed(10));return t;}

const REG={};
// ---- line chart ----
function chartLabel(h){var c=h&&h.closest&&h.closest('.card'),t=c&&c.querySelector('h3');return 'Gráfico: '+(t?t.textContent.trim():(h.id||''));}
// nomes longos das séries: quebra em linhas de até 16 letras, para caberem na margem direita
function quebra(n){const L=[''];String(n).split(' ').forEach(p=>{const a=L[L.length-1];if(a&&(a+' '+p).length>16)L.push(p);else L[L.length-1]=a?a+' '+p:p;});return L;}
function lineChart(id,o){REG[id]={type:'line',o};drawLine(id);}
function drawLine(id){
  const o=REG[id].o, host=document.getElementById(id); host.innerHTML='';
  const W=Math.max(host.clientWidth,260), H=host.closest('.fig1')&&W>=500?320:o.h||(W<420?220:260);
  const m={t:12,r:o.directLabels?Math.max(92,14+7*Math.max(...o.series.flatMap(s=>quebra(s.lab||s.name).map(l=>l.length)))):16,b:26,l:o.ylw||54};
  const svg=el('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':o.aria||chartLabel(host)},host);
  const xs=o.x, all=o.series.flatMap(s=>s.values).filter(v=>v!=null).concat(o.ref?[o.ref.v]:[]);
  let ymin=o.zero?0:Math.min(...all), ymax=Math.max(...all);
  if(!o.zero){const pad=(ymax-ymin)*.08;ymin-=pad;ymax+=pad;}
  const ticks=niceTicks(ymin,ymax,4); ymin=Math.min(ymin,ticks[0]); ymax=ticks[ticks.length-1]; if(o.zero) ymin=0;
  const X=i=>m.l+(i/(xs.length-1))*(W-m.l-m.r), Y=v=>H-m.b-((v-ymin)/(ymax-ymin))*(H-m.t-m.b);
  let pts=null,guia=0;
  if(o.directLabels){pts=o.series.map(s=>{let i=s.values.length-1;while(s.values[i]==null)i--;return {s,y:Y(s.values[i]),i,l:quebra(s.lab||s.name)};}).sort((a,b)=>a.y-b.y);for(let k=1;k<pts.length;k++){const g=1+7*(pts[k].l.length+pts[k-1].l.length);if(pts[k].y-pts[k-1].y<g)pts[k].y=pts[k-1].y+g;}const sobra=pts.length?pts[pts.length-1].y+7*(pts[pts.length-1].l.length-1)-(H-m.b+2):0;if(sobra>0)for(let k=pts.length-1,lim=pts[k].y-sobra;k>=0&&pts[k].y>lim;k--){pts[k].y=lim;if(k)lim-=1+7*(pts[k].l.length+pts[k-1].l.length);}guia=pts.some(p=>Math.abs(p.y-Y(p.s.values[p.i]))>4)?16:0;m.r+=guia;} // guia: traço que liga a ponta da linha ao nome, quando o nome precisou se deslocar
  ticks.filter(t=>t>=ymin&&t<=ymax).forEach(t=>{el('line',{x1:m.l,x2:W-m.r,y1:Y(t),y2:Y(t),stroke:css('--grid'),'stroke-width':1},svg);const tx=el('text',{x:m.l-8,y:Y(t)+4,'text-anchor':'end','font-size':12,fill:css('--text-secondary'),'font-variant-numeric':'tabular-nums'},svg);tx.textContent=(o.yfmt||nf)(t);});
  el('line',{x1:m.l,x2:W-m.r,y1:H-m.b,y2:H-m.b,stroke:css('--axis')},svg);
  const maxLab=Math.max(2,Math.floor((W-m.l-m.r)/44)), step=[1,2,5,10,20].find(s=>Math.ceil(xs.length/s)<=maxLab)||20, numX=xs.every(x=>typeof x==='number'&&isFinite(x)); xs.forEach((x,i)=>{if(numX?x%step===0:i%step===0){const t=el('text',{x:X(i),y:H-m.b+17,'text-anchor':'middle','font-size':12,fill:css('--text-secondary')},svg);t.textContent=x;}});
  if(o.ref){const y=Y(o.ref.v);el('line',{x1:m.l,x2:W-m.r,y1:y,y2:y,stroke:css('--text-secondary'),'stroke-dasharray':'5 4','stroke-width':1.3},svg);const t=el('text',{x:W-m.r,y:y-6,'text-anchor':'end','font-size':12,fill:css('--text-secondary')},svg);t.textContent=o.ref.label;}
  o.series.forEach(s=>{let d='';s.values.forEach((v,i)=>{if(v==null)return;d+=(d?'L':'M')+X(i).toFixed(1)+','+Y(v).toFixed(1);});el('path',{d,fill:'none',stroke:css(s.color),'stroke-width':2,'stroke-linejoin':'round','stroke-linecap':'round'},svg);});
  if(pts)pts.forEach(p=>{el('circle',{cx:X(p.i),cy:Y(p.s.values[p.i]),r:3.5,fill:css(p.s.color),stroke:css('--surface-1'),'stroke-width':2},svg);if(guia)el('path',{d:`M${X(p.i)+5},${Y(p.s.values[p.i])} L${X(p.i)+12},${p.y} H${X(p.i)+19}`,fill:'none',stroke:css(p.s.color),'stroke-width':1.5},svg);const t=el('text',{x:X(p.i)+8+guia,y:p.y+4,'font-size':12,fill:css('--text-primary'),'font-weight':600},svg);p.l.forEach((l,k)=>{const q=el('tspan',{x:X(p.i)+8+guia,y:p.y+4+(k-(p.l.length-1)/2)*14},t);q.textContent=l;});});
  // hover
  const cross=el('line',{y1:m.t,y2:H-m.b,stroke:css('--axis'),'stroke-width':1,opacity:0},svg);
  const dots=o.series.map(s=>el('circle',{r:4.5,fill:css(s.color),stroke:css('--surface-1'),'stroke-width':2,opacity:0},svg));
  const hit=el('rect',{x:m.l,y:m.t,width:W-m.l-m.r,height:H-m.t-m.b,fill:'transparent'},svg);
  const move=e=>{const r=svg.getBoundingClientRect();const px=(e.clientX-r.left)*W/r.width;let i=Math.round((px-m.l)/(W-m.l-m.r)*(xs.length-1));i=Math.max(0,Math.min(xs.length-1,i));cross.setAttribute('x1',X(i));cross.setAttribute('x2',X(i));cross.setAttribute('opacity',1);let html=`<b>${xs[i]}</b>`;o.series.forEach((s,k)=>{const v=s.values[i];if(v==null){dots[k].setAttribute('opacity',0);return;}dots[k].setAttribute('cx',X(i));dots[k].setAttribute('cy',Y(v));dots[k].setAttribute('opacity',1);html+=`<br><span class="sw" style="background:${css(s.color)}"></span>${s.name}: <b>${(o.tfmt||o.yfmt||nf)(v)}</b>${o.unit?' '+o.unit:''}`;});showTip(html,e,host);};
  hit.addEventListener('mousemove',move);hit.addEventListener('touchstart',e=>move(e.touches[0]),{passive:true});
  hit.addEventListener('mouseleave',()=>{cross.setAttribute('opacity',0);dots.forEach(d=>d.setAttribute('opacity',0));hideTip();});
}
// ---- horizontal bars ----
function hbar(id,o){REG[id]={type:'hbar',o};drawHbar(id);}
function drawHbar(id){
  const o=REG[id].o, host=document.getElementById(id); host.innerHTML='';
  const W=Math.max(host.clientWidth,260), bh=22, gap=8, m={t:4,r:70,b:4,l:W<500?150:230};
  const H=m.t+m.b+o.items.length*(bh+gap);
  const svg=el('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':o.aria||chartLabel(host)},host);
  const max=Math.max(...o.items.map(d=>d.v));const X=v=>(v/max)*(W-m.l-m.r);
  o.items.forEach((d,i)=>{const y=m.t+i*(bh+gap);
    const t=el('text',{x:m.l-10,y:y+bh/2+4,'text-anchor':'end','font-size':13,fill:css('--text-primary')},svg);t.textContent=d.label;
    const w=Math.max(X(d.v),2);
    const bar=(x,w,cor)=>el('path',{d:`M${x},${y} h${Math.max(w-4,0)} q4,0 4,4 v${bh-8} q0,4 -4,4 h${-Math.max(w-4,0)} z`,fill:css(cor)},svg);
    if(d.parts){const ps=d.parts.filter(p=>p.v>0);let x=m.l;ps.forEach((p,k)=>{const pw=X(p.v);if(k<ps.length-1)el('rect',{x,y,width:Math.max(pw-2,1),height:bh,fill:css(p.color)},svg);else bar(x,Math.max(pw,2),p.color);x+=pw;});}
    else bar(m.l,w,d.color||'--s1');
    const v=el('text',{x:m.l+w+6,y:y+bh/2+4,'font-size':13,fill:css('--text-primary'),'font-weight':600,'font-variant-numeric':'tabular-nums'},svg);v.textContent=o.fmt(d);
    const hit=el('rect',{x:0,y:y-gap/2,width:W,height:bh+gap,fill:'transparent'},svg);
    hit.addEventListener('mousemove',e=>showTip(o.tip(d),e,host));hit.addEventListener('mouseleave',hideTip);
  });
}
// ---- tables ----
function tableHTML(head,rows){return '<table class="data"><thead><tr>'+head.map((h,i)=>`<th${i?' style="text-align:right"':''}>${h}</th>`).join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((c,i)=>`<td${i?' class="n"':''}>${c}</td>`).join('')+'</tr>').join('')+'</tbody></table>';}
const TABLES={};
function seriesTable(id,x,series,fmt=nf){TABLES[id]=()=>tableHTML(['Ano',...series.map(s=>s.name)],x.map((y,i)=>[y,...series.map(s=>fmt(s.values[i]))]));}
document.addEventListener('click',e=>{const b=e.target.closest('[data-table]');if(b){const id=b.dataset.table,w=document.getElementById('t-'+id);if(!w.innerHTML)w.innerHTML=TABLES[id]();w.classList.toggle('on');b.textContent=w.classList.contains('on')?'Ocultar dados':'Ver dados';}
  const g=e.target.closest('[data-goto]');if(g)openTab(g.dataset.goto);});

// ---- indicators (protocolo 1.0: camadas, situação × tendência) ----
const SIT={
 distante:{label:'Distante',cls:'critical',desc:'a mais de 10% da referência'},
 proximo:{label:'Próximo',cls:'warning',desc:'a até 10% da referência'},
 na_referencia:{label:'Na referência',cls:'good',desc:'cumpre a referência'},
 sem_dados:{label:'Sem dados',cls:'neutral',desc:'dado não publicado'}};
const TEN={
 piorando:{label:'Piorando',icon:'↘'},
 estavel:{label:'Sem tendência clara',icon:'→'},
 melhorando:{label:'Melhorando',icon:'↗'},
 sem_serie:{label:'Sem série',icon:'·'}};
const CAM={nucleo:'Núcleo',complementar:'Complementares',em_construcao:'Em construção'};
const CRIT=[['nota_relevancia','Relevância'],['nota_solidez','Solidez'],['nota_fonte','Fonte'],['nota_serie','Série'],['nota_referencia','Referência']];
const TIPOREF={legal:'meta legal',plano:'meta de plano oficial',tecnica:'referência técnica',vizinhos:'municípios vizinhos',linha_de_base:'linha de base do painel',nenhuma:'sem referência numérica'};
let IND=[],FICHA={},PERG={};
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
function sitHTML(k){const s=SIT[k]||SIT.sem_dados;return `<span class="status"><span class="dot k-${s.cls}" style="background:var(--${s.cls})" aria-hidden="true"></span>${s.label}</span>`;}
function tenHTML(k,txt){const t=TEN[k]||TEN.sem_serie;return `<span class="tend t-${k}"><span class="tend-i" aria-hidden="true">${t.icon}</span><b>${t.label}</b>${txt&&k!=='sem_serie'?'<span class="tend-t">'+esc(txt.replace(/^[^:]*:\s*/,''))+'</span>':(txt?'<span class="tend-t">'+esc(txt)+'</span>':'')}</span>`;}
let fCam='nucleo',fGroup='Todos',fSit='Todos',fTen='Todos',fCad='Todas';
function fichaHTML(r){const f=FICHA[r.id]||{};const L=(t,v)=>v?`<div><dt>${t}</dt><dd>${esc(v)}</dd></div>`:'';
  return `<div class="ficha"><dl>`+L('Definição',f.definicao)+L('Fórmula',f.formula)+L('Unidade e sentido',(f.unidade||'')+(f.sentido?' · '+f.sentido:''))+L('Fonte',r.fonte)+L('Frequência',f.frequencia)+L('Série no painel',f.serie)+
   L('Referência',r.referencia+' ('+(TIPOREF[r.tipo_referencia]||r.tipo_referencia)+')')+L('Por que esta referência',f.justificativa_referencia)+L('Regra da situação',f.regra_situacao)+L('Tendência',r.tendencia_texto)+L('Incerteza',f.incerteza)+L('E se a referência mudar?',f.sensibilidade)+
   `<div><dt>Notas no protocolo</dt><dd>${CRIT.map(([c,t])=>t+' '+r[c]).join(' · ')} · <b>total ${r.nota_total} de 10</b>${f.justificativa_notas?'<br>'+esc(f.justificativa_notas):''}</dd></div></dl>`+
   `<p class="ficha-cit">Ficha ${r.id}, protocolo de indicadores do PromoSAT-OP, versão 2.0 (dez. 2026) · <a href="dados/fichas_indicadores.csv">todas as fichas (CSV)</a> · <a href="https://github.com/promosatop/painel/blob/main/METODOLOGIA_INDICADORES.md">protocolo completo</a></p></div>`;}
function drawInd(){
  const rows=IND.filter(r=>(fCam==='Todas'||r.camada===fCam)&&(fGroup==='Todos'||r.grupo===fGroup)&&(fSit==='Todos'||r.situacao===fSit)&&(fTen==='Todos'||r.tendencia===fTen)&&(fCad==='Todas'||r.cadeia===fCad));
  document.getElementById('indTable').innerHTML='<thead><tr><th>Indicador</th><th>Cadeia e grupo</th><th>Referência</th><th>Situação atual</th><th>Situação</th><th>Tendência</th><th>Ficha</th></tr></thead><tbody>'+
   (rows.length?rows.map(r=>`<tr data-id="${r.id}" class="ind-main"><td>${esc(r.indicador)}<span class="ind-src">${({nucleo:'Núcleo',complementar:'Complementar',em_construcao:'Em construção'})[r.camada]} · nota ${r.nota_total}/10 · Fonte: ${esc(r.fonte)}</span></td><td class="small" data-l="Cadeia e grupo">${esc(r.cadeia)}<br><b>${r.grupo}</b></td><td class="small" data-l="Referência">${esc(r.referencia)}</td><td class="small" data-l="Situação atual">${esc(r.situacao_atual)}</td><td data-l="Situação">${sitHTML(r.situacao)}</td><td class="small" data-l="Tendência">${tenHTML(r.tendencia,r.tendencia_texto)}</td><td><button class="linkbtn fichabtn" aria-expanded="false" aria-controls="fi-${r.id}">Ver ficha</button></td></tr><tr class="ficha-row" id="fi-${r.id}" hidden><td colspan="7">${fichaHTML(r)}</td></tr>`).join(''):'<tr><td colspan="7" class="small">Nenhum indicador com esses filtros.</td></tr>')+'</tbody>';
  document.querySelectorAll('#indTable .fichabtn').forEach(b=>b.onclick=()=>{const tr=document.getElementById(b.getAttribute('aria-controls'));const open=tr.hidden;tr.hidden=!open;tr.previousElementSibling.classList.toggle('ab',open);b.setAttribute('aria-expanded',open);b.textContent=open?'Fechar ficha':'Ver ficha';});
  const n=document.getElementById('indCount');if(n)n.textContent=rows.length+(rows.length===1?' indicador':' indicadores');
}
function buildFilters(){
  const f=document.getElementById('indFilters');f.innerHTML='';
  const mk=(lab,opts,get,set)=>{const w=document.createElement('div');w.className='frow';const s=document.createElement('span');s.className='lab';s.textContent=lab;w.appendChild(s);opts.forEach(([v,t])=>{const b=document.createElement('button');b.className='chipbtn';b.textContent=t;b.setAttribute('aria-pressed',get()===v);b.onclick=()=>{set(v);[...w.querySelectorAll('.chipbtn')].forEach(x=>x.setAttribute('aria-pressed',x===b));drawInd();};w.appendChild(b);});f.appendChild(w);};
  const cnt=k=>IND.filter(r=>r.camada===k).length;
  mk('Camada',[['nucleo',`Núcleo (${cnt('nucleo')})`],['complementar',`Complementares (${cnt('complementar')})`],['em_construcao',`Em construção (${cnt('em_construcao')})`],['Todas',`Todas (${IND.length})`]],()=>fCam,v=>fCam=v);
  const cads=[...new Set(IND.map(r=>r.cadeia))];mk('Cadeia',[['Todas','Todas'],...cads.map(c=>[c,c])],()=>fCad,v=>fCad=v);
  mk('Grupo',[['Todos','Todos'],['Pressão','Pressão'],['Estado','Estado'],['Resposta','Resposta']],()=>fGroup,v=>fGroup=v);
  mk('Situação',[['Todos','Todas'],...Object.entries(SIT).map(([k,s])=>[k,s.label])],()=>fSit,v=>fSit=v);
  mk('Tendência',[['Todos','Todas'],...Object.entries(TEN).map(([k,s])=>[k,s.label])],()=>fTen,v=>fTen=v);
}
function gotoInd(r){hideTip();fCam=r.camada;fGroup='Todos';fSit='Todos';fTen='Todos';fCad='Todas';buildFilters();drawInd();openTab('indicadores');
  setTimeout(()=>{const tr=document.querySelector(`#indTable tr[data-id="${r.id}"]`);if(tr){tr.scrollIntoView({behavior:'smooth',block:'center'});tr.classList.add('flash');setTimeout(()=>tr.classList.remove('flash'),2200);}},120);}
let mzAll=false;
function drawMosaic(){const h=document.getElementById('sumMosaic');if(!h)return;
  const gr=['Pressão','Estado','Resposta'],gd={'Pressão':'o que transforma o território','Estado':'como ele está','Resposta':'o que se faz a respeito'};
  const cads=[...new Set(IND.map(r=>r.cadeia))];
  const vis=r=>mzAll||r.camada==='nucleo';
  const btn=r=>{const s=SIT[r.situacao],t=TEN[r.tendencia];return `<button class="mz k-${s.cls}${r.camada!=='nucleo'?' mz-sec':''}" data-id="${r.id}" style="--c:var(--${s.cls})"><span class="mz-d" aria-hidden="true">${t.icon}</span><span class="mz-n">${esc(r.indicador)}</span><span class="vh">: situação ${s.label.toLowerCase()}, tendência ${t.label.toLowerCase()}${r.camada!=='nucleo'?', '+CAM[r.camada].toLowerCase():''}</span></button>`;};
  h.classList.add('mz-matrix');
  h.innerHTML='<div class="mz-row mz-head"><div></div>'+gr.map(g=>'<div class="mz-h">'+g+' <span>'+gd[g]+'</span></div>').join('')+'</div>'+
   cads.map(c=>'<div class="mz-row"><div class="mz-cad"><button type="button" class="mz-ab" aria-expanded="false">'+c+'<span class="mz-pts" aria-hidden="true">'+IND.filter(r=>r.cadeia===c&&vis(r)).map(r=>'<i style="background:var(--'+SIT[r.situacao].cls+')"></i>').join('')+(IND.some(r=>r.cadeia===c&&vis(r))?'':'<small>sem indicador no núcleo</small>')+'</span></button><span class="mz-ct">'+c+'</span>'+(PERG[c]?'<span class="mz-q">'+esc(PERG[c])+'</span>':'')+'</div>'+gr.map(g=>{const rr=IND.filter(r=>r.cadeia===c&&r.grupo===g&&vis(r));return '<div class="mz-cell" data-g="'+g+'">'+(rr.length?rr.map(btn).join(''):'<span class="mz-vazio">'+(mzAll?'sem indicador':'sem indicador no núcleo')+'</span>')+'</div>';}).join('')+'</div>').join('');
  h.querySelectorAll('.mz-ab').forEach(b=>b.addEventListener('click',()=>b.setAttribute('aria-expanded',b.closest('.mz-row').classList.toggle('ab'))));
  h.querySelectorAll('.mz').forEach(b=>{const r=IND.find(x=>x.id===b.dataset.id);
    b.addEventListener('mousemove',e=>showTip(`<b>${esc(r.indicador)}</b><br>${esc(r.cadeia)} · ${r.grupo} · ${CAM[r.camada]}<br>Situação: ${SIT[r.situacao].label}<br>Tendência: ${TEN[r.tendencia].label}<br><span style="opacity:.85">${esc(r.situacao_atual)}</span>`,e,h));b.addEventListener('mouseleave',hideTip);
    b.addEventListener('click',()=>gotoInd(r));});
  const t=document.getElementById('mzToggle');if(t){t.setAttribute('aria-pressed',mzAll);t.textContent=mzAll?'Mostrar só o núcleo':'Mostrar também complementares e em construção';}
}
function drawSummary(){drawMosaic();
  const nuc=IND.filter(r=>r.camada==='nucleo');
  const cs={},ct={};nuc.forEach(r=>{cs[r.situacao]=(cs[r.situacao]||0)+1;ct[r.tendencia]=(ct[r.tendencia]||0)+1;});
  const so=['distante','proximo','na_referencia'],to=['piorando','estavel','melhorando','sem_serie'];
  {const tp=document.getElementById('toPonte');if(tp)tp.innerHTML=`Pelos indicadores do PromoSAT-OP, <b>${ct.piorando||0} dos ${nuc.length}</b> do núcleo estão piorando e <b>${cs.distante||0}</b> estão distantes da referência. <button class="linkbtn lk" data-goto="indicadores">Ver todos os indicadores →</button>`;}
  document.getElementById('sumSub').textContent=`${nuc.length} indicadores no núcleo: ${cs.distante||0} distantes da referência, ${ct.piorando||0} piorando.`;
  const tcol={piorando:'var(--critical)',estavel:'var(--text-secondary)',melhorando:'var(--good)',sem_serie:'var(--neutral)'};
  const bar=(lab,ord,c,col,lbl)=>`<div class="sumdim"><div class="sumdim-l">${lab}</div><div class="summarybar" role="img" aria-label="${lab}: ${ord.filter(k=>c[k]).map(k=>c[k]+' '+lbl(k).toLowerCase()).join(', ')}">`+ord.filter(k=>c[k]).map(k=>`<div style="flex:${c[k]};background:${col(k)}" data-k="${k}" data-d="${lab}"></div>`).join('')+'</div><div class="summarylegend">'+ord.filter(k=>c[k]).map(k=>`<span><span class="dot" style="background:${col(k)}" aria-hidden="true"></span><b style="font-size:16px;margin:0 3px">${c[k]}</b>${lbl(k).toLowerCase()}</span>`).join('')+'</div></div>';
  const host=document.getElementById('sumBar');
  host.innerHTML=bar('Situação diante da referência',so,cs,k=>'var(--'+SIT[k].cls+')',k=>SIT[k].label)+bar('Tendência nos últimos 10 anos',to,ct,k=>tcol[k],k=>k==='sem_serie'?'sem série anual':TEN[k].label);
  host.querySelectorAll('.summarybar div').forEach(d=>{const isS=d.dataset.d.startsWith('Situação');const k=d.dataset.k;
    d.addEventListener('mousemove',e=>showTip(`<b>${(isS?cs:ct)[k]}</b> de ${nuc.length} · ${isS?SIT[k].label:TEN[k].label}`,e,host));d.addEventListener('mouseleave',hideTip);d.style.cursor='pointer';
    d.addEventListener('click',()=>{fCam='nucleo';fGroup='Todos';fCad='Todas';fSit=isS?k:'Todos';fTen=isS?'Todos':k;buildFilters();drawInd();openTab('indicadores');});});
}
document.addEventListener('click',e=>{if(e.target.id==='mzToggle'){mzAll=!mzAll;drawMosaic();}});

// ---- charts ----
let U=null;
function build(){
  if(document.getElementById('cResumoVeg')) lineChart('cResumoVeg',{x:U.anos,series:[{name:'Vegetação nativa',values:U.vegetacao_nativa,color:'--s1'}],ref:{v:91983,label:'2006: 91.983 ha'},unit:'ha',aria:'Vegetação nativa de 1985 a 2025'});
  lineChart('cVeg',{x:U.anos,series:[{name:'Vegetação nativa',values:U.vegetacao_nativa,color:'--s1'}],ref:{v:91983,label:'2006: 91.983 ha'},unit:'ha'});
  seriesTable('cVeg',U.anos,[{name:'Vegetação nativa (ha)',values:U.vegetacao_nativa}]);
  const F=D.fluxos;
  lineChart('cFlux',{x:F.anos,zero:true,directLabels:true,series:[{name:'Desmatamento',values:F.desmatamento,color:'--s1'},{name:'Recuperação',values:F.recuperacao,color:'--s2'}],unit:'ha'});
  seriesTable('cFlux',F.anos,[{name:'Desmatamento bruto (ha)',values:F.desmatamento},{name:'Recuperação (ha)',values:F.recuperacao}]);
  lineChart('cForCampo',{x:U.anos,zero:true,directLabels:true,series:[{name:'Floresta',values:U.formacao_florestal,color:'--s2'},{name:'Campos',values:U.campos,color:'--s1'}],unit:'ha'});
  seriesTable('cForCampo',U.anos,[{name:'Formação florestal (ha)',values:U.formacao_florestal},{name:'Campos e afloramentos (ha)',values:U.campos}]);
  lineChart('cAgua',{x:U.anos,zero:true,series:[{name:'Rios e lagos',values:U.agua,color:'--s3'}],ref:{v:941,label:'1985–1990: 941 ha'},unit:'ha'});
  seriesTable('cAgua',U.anos,[{name:'Rios e lagos (ha)',values:U.agua}]);
  [['cMin','mineracao','Mineração'],['cUrb','urbano','Área urbanizada'],['cSil','silvicultura','Silvicultura']].forEach(([id,k,n])=>{lineChart(id,{x:U.anos,zero:true,h:180,series:[{name:n,values:U[k],color:'--s1'}],unit:'ha'});seriesTable(id,U.anos,[{name:n+' (ha)',values:U[k]}]);});
  const Z=D.zonas, grp=z=>z.startsWith('ZAR')?'Adensamento restrito':z.startsWith('ZA')?'Adensamento':z==='Fora do zoneamento'?'Fora do zoneamento':z==='ZPAM'?'Proteção ambiental':'Outras zonas';
  const zname={ZA1:'ZA1 · adensamento',ZA2:'ZA2 · adensamento',ZAR1:'ZAR1 · adens. restrito',ZAR2:'ZAR2 · adens. restrito',ZAR3:'ZAR3 · adens. restrito',ZPAM:'ZPAM · proteção ambiental',ZPE:'ZPE · proteção especial',ZIE:'ZIE · intervenção especial',ZIM:'ZIM · interesse mineral',ZDE:'ZDE · desenv. educacional','Fora do zoneamento':'Fora do zoneamento'};
  const tot=Z.ganho_bruto_ha.reduce((a,b)=>a+b,0);
  const items=Z.zona.map((z,i)=>({z,label:zname[z]||z,v:Z.ganho_bruto_ha[i],a22:Z.urbanizada_2022_ha[i],a25:Z.urbanizada_2025_ha[i],color:(z.startsWith('ZA')&&!z.startsWith('ZAR'))?'--s2':'--s1'})).sort((a,b)=>b.v-a.v);
  hbar('cZonas',{items,fmt:d=>nf(d.v,1)+' ha',tip:d=>`<b>${d.label}</b><br>Ganho bruto: <b>${nf(d.v,1)} ha</b> (${nf(d.v/tot*100,1)}% do total)<br>Urbanizada: ${nf(d.a22,1)} ha (2022) → ${nf(d.a25,1)} ha (2025)<br>Variação: ${nf((d.a25/d.a22-1)*100,0)}%`});
  TABLES['cZonas']=()=>tableHTML(['Zona','Urbanizada 2022 (ha)','Urbanizada 2025 (ha)','Ganho bruto (ha)','Perda bruta (ha)'],Z.zona.map((z,i)=>[z,nf(Z.urbanizada_2022_ha[i],1),nf(Z.urbanizada_2025_ha[i],1),nf(Z.ganho_bruto_ha[i],1),nf(Z.perda_bruta_ha[i],1)]));
  // vizinhos
  const V=D.vizinhos, ms=k=>MUN.map(m=>({name:m,values:V[m][k],color:MV[m]}));
  lineChart('cVizVeg',{x:V.anos,directLabels:true,series:ms('nativa_pct'),yfmt:v=>nf(v,0)+'%',tfmt:v=>nf(v,1)+'%'});
  seriesTable('cVizVeg',V.anos,ms('nativa_pct'),v=>nf(v,1)+'%');
  lineChart('cVizMin',{x:V.anos,zero:true,directLabels:true,series:ms('mineracao_ha'),unit:'ha'});
  seriesTable('cVizMin',V.anos,ms('mineracao_ha'));
  const FG=D.fogo, fs=MUN.map(m=>({name:m,values:FG[m].map(v=>v/D.area_ha[m]*100),color:MV[m]}));
  lineChart('cVizFogo',{x:FG.anos,zero:true,directLabels:true,series:fs,yfmt:v=>nf(v,0)+'%',tfmt:v=>nf(v,1)+'%'});
  TABLES['cVizFogo']=()=>tableHTML(['Ano',...MUN.map(m=>m+' (ha)')],FG.anos.map((y,i)=>[y,...MUN.map(m=>nf(FG[m][i]))]));
  document.getElementById('vizTable').innerHTML='<thead><tr><th>Indicador</th>'+MUN.map(m=>`<th style="text-align:right">${m}</th>`).join('')+'</tr></thead><tbody>'+D.comparacao.map(r=>[r.indicador,r['Ouro Preto'],r['Mariana'],r['Itabirito']]).map(r=>'<tr>'+r.map((c,i)=>`<td${i?' class="n"':''}>${c}</td>`).join('')+'</tr>').join('')+'</tbody>';
  
  // finanças
  const FI=D.financas, fa=FI['Ouro Preto'].anos, fm=k=>MUN.map(m=>({name:m,values:FI[m][k],color:MV[m]}));
  lineChart('cAmb',{x:fa,zero:true,directLabels:true,series:fm('amb_pc'),yfmt:v=>'R$ '+nf(v),tfmt:v=>'R$ '+nf(v,0)});
  seriesTable('cAmb',fa,fm('amb_pc'),v=>'R$ '+nf(v,0));
  lineChart('cCfem',{x:fa,zero:true,directLabels:true,series:fm('cfem_pc'),yfmt:v=>'R$ '+nf(v),tfmt:v=>'R$ '+nf(v,0),ylw:62});
  seriesTable('cCfem',fa,fm('cfem_pc'),v=>'R$ '+nf(v,0));
  const E=D.emprego;
  lineChart('cEmp',{x:E.anos,zero:true,directLabels:true,series:MUN.map(m=>({name:m,values:E[m],color:MV[m]})),yfmt:v=>nf(v,0)+'%',tfmt:v=>nf(v,1)+'%'});
  seriesTable('cEmp',E.anos,MUN.map(m=>({name:m,values:E[m]})),v=>nf(v,1)+'%');
  document.querySelectorAll('.lg3').forEach(l=>l.innerHTML=MUN.map(m=>`<span><i style="background:var(${MV[m]})"></i>${m}</span>`).join(''));
}
function redrawVisible(){Object.keys(REG).forEach(id=>{const h=document.getElementById(id);if(h.offsetParent!==null){REG[id].type==='line'?drawLine(id):drawHbar(id);}});postHeight();}
function openTab(v){if(!v)return;let alvo=null;if(!document.getElementById('v-'+v)){const el=document.getElementById(v),sec=el&&el.closest('section.view');if(!sec)return;alvo=el;if(window.recolher)recolher(el,true);v=sec.id.slice(2);}document.querySelectorAll('nav.tabs button[data-v]').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===v));temasSync();navSync();document.querySelectorAll('section.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));redrawVisible();try{const qi=location.hash.indexOf('?'),qs=qi>0&&location.hash.slice(1,qi)===v?location.hash.slice(qi):'';history.replaceState(null,'','#'+(alvo?alvo.id:v)+qs);}catch(e){}if(alvo)setTimeout(()=>alvo.scrollIntoView({behavior:'smooth',block:'start'}),60);else window.scrollTo(0,0);}
document.querySelectorAll('nav.tabs button[data-v]').forEach(b=>b.addEventListener('click',()=>{temasClose();openTab(b.dataset.v);}));
// ---- menu no celular ----
var NT=document.querySelector('.nav-toggle'),NAV=document.getElementById('mainNav');
function navSync(){if(!NT)return;NAV.classList.remove('open');NT.setAttribute('aria-expanded','false');}
if(NT){NT.addEventListener('click',function(){var o=NAV.classList.toggle('open');NT.setAttribute('aria-expanded',o?'true':'false');});}
// ---- menus suspensos (Panorama, Mapa, Temas, Soluções, Sobre) ----
const MENUS=[...document.querySelectorAll('.tm')].map(t=>({b:t.querySelector('.tm-btn'),m:t.querySelector('.tm-menu')}));
function temasClose(){MENUS.forEach(x=>{x.m.hidden=true;x.b.setAttribute('aria-expanded','false');});}
function menuPos(x){if(window.innerWidth<=640)return;const r=x.b.getBoundingClientRect();x.m.style.left=Math.max(8,Math.min(r.left,window.innerWidth-x.m.offsetWidth-8))+'px';x.m.style.top=(r.bottom+2)+'px';}
function menuOpen(x){temasClose();x.m.hidden=false;menuPos(x);x.b.setAttribute('aria-expanded','true');if(window.innerWidth>640)(x.m.querySelector('[aria-selected="true"]')||x.m.querySelector('button:not(.tm-g)')).focus({preventScroll:true});}
function temasSync(){MENUS.forEach(x=>x.b.classList.toggle('on',!!x.m.querySelector('button[aria-selected="true"]')));gruposSync();}
// no celular, cada grupo de Temas abre separadamente; no computador, o nome do grupo é só um título
const GRP=[...document.querySelectorAll('#tmMenu .tm-g')];
function grupoAbrir(g){GRP.forEach(o=>{const on=o===g;o.parentElement.classList.toggle('ab',on);o.setAttribute('aria-expanded',on?'true':'false');});}
function gruposSync(){const cel=window.innerWidth<=640,sel=document.querySelector('#tmMenu [aria-selected="true"]');GRP.forEach(g=>{g.disabled=!cel;});grupoAbrir(sel?sel.closest('.tm-col').querySelector('.tm-g'):null);}
GRP.forEach(g=>g.addEventListener('click',()=>grupoAbrir(g.getAttribute('aria-expanded')==='true'?null:g)));
document.querySelectorAll('.tm-menu [data-mapa]').forEach(b=>b.addEventListener('click',()=>{temasClose();openTab('mapa');mapaPronto(b.dataset.mapa);}));
document.addEventListener('click',e=>{if(e.target.closest('[data-gota]')){temasClose();location.hash='#mapa3d?gota=1';}});
document.querySelectorAll('.tm-menu [data-goto]').forEach(b=>b.addEventListener('click',temasClose));
// caminho acima do título: de qual menu e grupo a página faz parte
MENUS.forEach(x=>x.m.querySelectorAll('[data-v]').forEach(b=>{const h=document.querySelector('#v-'+b.dataset.v+'>h2,#v-'+b.dataset.v+' .id-topo h2');if(!h||b.dataset.v==='solucoes')return;
  const c=b.closest('.tm-col'),p=document.createElement('p'),t=document.createElement('button');p.className='trilha';t.type='button';t.textContent=x.b.firstChild.textContent.trim();
  t.addEventListener('click',e=>{e.stopPropagation();if(window.innerWidth<=640&&NT){NAV.classList.add('open');NT.setAttribute('aria-expanded','true');}menuOpen(x);});
  p.append(t);if(c)p.append(' › '+c.querySelector('.tm-g').textContent);h.before(p);}));
gruposSync();window.addEventListener('resize',()=>GRP.forEach(g=>{g.disabled=window.innerWidth>640;}));
MENUS.forEach(x=>x.b.addEventListener('click',e=>{e.stopPropagation();x.m.hidden?menuOpen(x):temasClose();}));
document.addEventListener('click',e=>{if(!e.target.closest('.tm'))temasClose();});
document.addEventListener('keydown',e=>{const x=MENUS.find(x=>!x.m.hidden);if(!x)return;const it=[...x.m.querySelectorAll('button')].filter(b=>!b.disabled&&b.offsetParent),i=it.indexOf(document.activeElement);
  if(e.key==='Escape'){temasClose();x.b.focus();}else if(e.key==='ArrowDown'){e.preventDefault();it[(i+1)%it.length].focus({preventScroll:true});}else if(e.key==='ArrowUp'){e.preventDefault();it[(i-1+it.length)%it.length].focus({preventScroll:true});}});
window.addEventListener('resize',()=>{if(window.innerWidth>640)temasClose();});document.querySelector('nav.tabs').addEventListener('scroll',()=>{MENUS.forEach(x=>{if(!x.m.hidden)menuPos(x);});});
const ALIAS={pressoes:'urbanizacao',vizinhos:'vegetacao'};
window.addEventListener('hashchange',()=>{let h=location.hash.slice(1).split('?')[0];h=ALIAS[h]||h;if(D&&h&&(document.getElementById('v-'+h)||document.getElementById(h)))openTab(h);});
document.getElementById('themeBtn').onclick=()=>{const r=document.documentElement;r.dataset.theme=r.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('promosat-theme',r.dataset.theme);}catch(e){}redrawVisible();drawSummary();setThemeLabel();};
function setThemeLabel(){document.getElementById('themeBtn').textContent=document.documentElement.dataset.theme==='dark'?'Tema claro':'Tema escuro';}
try{const t=localStorage.getItem('promosat-theme');if(t)document.documentElement.dataset.theme=t;}catch(e){}
try{const mq=matchMedia('(prefers-color-scheme: dark)');mq.addEventListener('change',e=>{let t=null;try{t=localStorage.getItem('promosat-theme');}catch(x){}if(t)return;document.documentElement.dataset.theme=e.matches?'dark':'light';setThemeLabel();redrawVisible();if(typeof drawSummary==='function')drawSummary();});}catch(e){}
setThemeLabel();
// CSV
document.getElementById('dlCsv').onclick=()=>{
  const rows=[['serie','municipio','ano','valor','unidade','fonte']];
  const U=D.uso;['vegetacao_nativa','formacao_florestal','campos','mineracao','urbano','silvicultura','pastagem_mosaico','agua'].forEach(k=>U.anos.forEach((y,i)=>rows.push([k,'Ouro Preto',y,U[k][i],'ha','MapBiomas Col. 11'])));
  D.fluxos.anos.forEach((y,i)=>{rows.push(['desmatamento_bruto','Ouro Preto',y,D.fluxos.desmatamento[i],'ha/ano','MapBiomas Col. 11']);rows.push(['recuperacao_secundaria','Ouro Preto',y,D.fluxos.recuperacao[i],'ha/ano','MapBiomas Col. 11']);});
  MUN.forEach(m=>{D.vizinhos.anos.forEach((y,i)=>{rows.push(['vegetacao_nativa_pct',m,y,D.vizinhos[m].nativa_pct[i],'%','MapBiomas Col. 11']);rows.push(['mineracao',m,y,D.vizinhos[m].mineracao_ha[i],'ha','MapBiomas Col. 11']);});
    D.fogo.anos.forEach((y,i)=>rows.push(['area_queimada',m,y,D.fogo[m][i],'ha','MapBiomas Fogo Col. 5.1']));
    D.financas[m].anos.forEach((y,i)=>{rows.push(['gasto_gestao_ambiental_per_capita',m,y,D.financas[m].amb_pc[i],'R$/hab','SICONFI; IBGE']);rows.push(['cfem_per_capita',m,y,D.financas[m].cfem_pc[i],'R$/hab','SICONFI; IBGE']);});
    D.emprego.anos.forEach((y,i)=>rows.push(['emprego_industria_extrativa',m,y,D.emprego[m][i],'% pessoal ocupado','IBGE CEMPRE']));});
  D.zonas.zona.forEach((z,i)=>rows.push(['ganho_bruto_urbano_2022_2025',z,'2022-2025',D.zonas.ganho_bruto_ha[i],'ha','PromoSAT; MapBiomas 10 m; zoneamento 2011']));
  const csv='﻿'+rows.map(r=>r.map(c=>/[;,"\n]/.test(String(c))?'"'+String(c).replace(/"/g,'""')+'"':c).join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='promosat-op_painel_dados.csv';document.body.appendChild(a);a.click();a.remove();
};
// height for iframe auto-resize (optional, parent page may listen)
function postHeight(){try{parent.postMessage({promosatHeight:document.documentElement.scrollHeight},'*');}catch(e){}}
let rt;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(redrawVisible,120);});

// ---- carregamento dos dados (pasta dados/) ----
const FILES={uso:'uso_solo_ouro_preto.csv',fluxos:'fluxos_vegetacao_ouro_preto.csv',viz:'vizinhos_uso_solo.csv',fogo:'area_queimada.csv',fin:'financas_municipais.csv',emp:'emprego_industria_extrativa.csv',zonas:'expansao_urbana_zonas_2011_2022_2025.csv',ind:'indicadores.csv',fic:'fichas_indicadores.csv',cad:'cadeias_indicadores.csv',cmp:'comparacao_regional.csv'};
function parseCSV(txt){const rows=[];let row=[],f='',q=false;txt=txt.replace(/^﻿/,'');for(let i=0;i<txt.length;i++){const c=txt[i];if(q){if(c=='"'){if(txt[i+1]=='"'){f+='"';i++;}else q=false;}else f+=c;}else if(c=='"')q=true;else if(c==','){row.push(f);f='';}else if(c=='\n'||c=='\r'){if(c=='\r'&&txt[i+1]=='\n')i++;row.push(f);f='';if(row.length>1||row[0]!=='')rows.push(row);row=[];}else f+=c;}if(f!==''||row.length){row.push(f);rows.push(row);}const h=rows.shift();return rows.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]])));}
const num=v=>v===''||v==null?null:+v;
async function loadData(){
  const T={};await Promise.all(Object.entries(FILES).map(async([k,f])=>{const r=await fetch('dados/'+f,{cache:'no-cache'});if(!r.ok)throw new Error(f);T[k]=parseCSV(await r.text());}));
  const col=(rows,k)=>rows.map(r=>num(r[k]));
  const D={};
  D.uso={anos:col(T.uso,'ano')};['vegetacao_nativa','formacao_florestal','campos','mineracao','urbano','silvicultura','pastagem_mosaico','agua'].forEach(k=>D.uso[k]=col(T.uso,k+'_ha'));
  D.fluxos={anos:col(T.fluxos,'ano'),desmatamento:col(T.fluxos,'desmatamento_bruto_ha'),recuperacao:col(T.fluxos,'recuperacao_secundaria_ha')};
  const by=(rows,m)=>rows.filter(r=>r.municipio===m);
  D.vizinhos={anos:col(by(T.viz,'Ouro Preto'),'ano')};D.fogo={anos:col(by(T.fogo,'Ouro Preto'),'ano')};D.financas={};D.emprego={anos:col(by(T.emp,'Ouro Preto'),'ano')};D.area_ha={};
  MUN.forEach(m=>{D.vizinhos[m]={nativa_pct:col(by(T.viz,m),'vegetacao_nativa_pct'),mineracao_ha:col(by(T.viz,m),'mineracao_ha')};
    D.fogo[m]=col(by(T.fogo,m),'area_queimada_ha');D.area_ha[m]=num(by(T.fogo,m)[0].area_municipio_ha);
    D.financas[m]={anos:col(by(T.fin,m),'ano'),amb_pc:col(by(T.fin,m),'gasto_gestao_ambiental_rs_hab'),cfem_pc:col(by(T.fin,m),'cfem_rs_hab')};
    D.emprego[m]=col(by(T.emp,m),'pct_pessoal_ocupado');});
  D.zonas={zona:T.zonas.map(r=>r.zona)};['urbanizada_2022_ha','urbanizada_2025_ha','ganho_bruto_ha','perda_bruta_ha'].forEach(k=>D.zonas[k]=col(T.zonas,k));
  D.comparacao=T.cmp;
  IND=T.ind;T.fic.forEach(f=>FICHA[f.id]=f);T.cad.forEach(c=>PERG[c.cadeia]=c.pergunta);
  return D;
}
(async()=>{
  try{D=await loadData();}catch(e){document.getElementById('loadErr').style.display='block';console.error(e);return;}
  U=D.uso;
  document.getElementById('dataLinks').innerHTML=Object.values(FILES).map(f=>`<li><a href="dados/${f}" download>${f}</a></li>`).join('');
  build();buildFilters();drawInd();drawSummary();
  let h=location.hash.slice(1).split('?')[0];h=ALIAS[h]||h;if(h&&(document.getElementById('v-'+h)||document.getElementById(h)))openTab(h);else redrawVisible();
})();
