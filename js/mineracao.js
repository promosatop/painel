// Aba Mineração: mapa das ADAs, processos da ANM, CFEM, barragens, áreas protegidas, fiscalização e água.
// Usa as funções de painel.js (lineChart, hbar, tableHTML, nf, css, el, showTip, hideTip, TABLES).
(function(){
  const GCOR=['--critical','--serious','--s3','--good','--warning','--neutral'];
  const MFILES={mapa:'mapa_mineracao.json',tip:'mineracao_ada_tipologia.csv',dis:'mineracao_ada_distritos.csv',fase:'mineracao_processos_anm_fase.csv',subs:'mineracao_processos_anm_substancia.csv',cfem:'mineracao_cfem_substancia.csv',bar:'mineracao_barragens.csv',ap:'mineracao_areas_protegidas.csv',fis:'mineracao_fiscalizacoes.csv',out:'mineracao_outorgas.csv'};
  const SH={'Pilhas e disposição de rejeito/estéril':'Pilhas de rejeito/estéril','Outras atividades (não minerárias)':'Não minerárias','Tratamento de minério (UTM)':'Tratamento (UTM)','Reaproveitamento de rejeito':'Reaproveitamento','Estradas de minério e outras':'Estradas e outras','Requerimento de lavra garimpeira':'Req. lavra garimpeira','Direito de requerer a lavra':'Direito de req. lavra','Apto para disponibilidade':'Apto p/ disponibilidade','Requerimento de pesquisa':'Req. de pesquisa','Requerimento de lavra':'Req. de lavra','Autorização de pesquisa':'Autoriz. de pesquisa','Rebaixamento de Nível de Água':'Rebaixamento do nível','Captação ou Derivação em um Corpo de Água':'Captação superficial','Explotação de Água Subterrânea':'Poços (subterrânea)','Dragagem em Corpo de Água':'Dragagem'};
  const sh=t=>SH[t]||t;
  function dec(a){const pts=[[a[0],a[1]]];for(let i=2;i<a.length;i+=2){const p=pts[pts.length-1];pts.push([p[0]+a[i],p[1]+a[i+1]]);}return pts;}
  function path(rings){return rings.map(r=>'M'+dec(r).map(p=>p[0]+','+p[1]).join('L')+'Z').join('');}
  let M=null,hide=new Set();
  function drawMap(){
    const host=document.getElementById('mMapa');host.innerHTML='';
    const svg=el('svg',{viewBox:`0 0 ${M.w} ${M.h}`,role:'img','aria-label':'Mapa das áreas diretamente afetadas (ADAs) de licenciamento em Ouro Preto, por tipologia'},host);
    svg.style.width='100%';svg.style.height='auto';svg.style.display='block';
    el('path',{d:path(M.municipio),fill:css('--wash')||'none',stroke:css('--axis'),'stroke-width':5},svg);
    M.distritos.forEach(d=>{el('path',{d:path(d.p),fill:'none',stroke:css('--grid'),'stroke-width':4},svg);});
    M.distritos.forEach(d=>{const pts=d.p.map(dec).flat();const cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cy=pts.reduce((s,p)=>s+p[1],0)/pts.length;const t=el('text',{x:cx,y:cy,'text-anchor':'middle','font-size':44,fill:css('--text-secondary'),opacity:.75},svg);t.textContent=d.nome;});
    M.ada.forEach(r=>{const a={g:r[0],proc:r[1],cod:M.cods[r[2]],desc:M.descs[r[2]],emp:M.emps[r[3]],ano:r[4],ha:r[5],p:r[6],sit:({C:'licença concedida',A:'em análise',N:'negado ou arquivado',S:'licença suspensa ou cancelada','?':'situação não localizada'})[r[7]]};if(hide.has(a.g))return;const p=el('path',{d:path(a.p),fill:css(GCOR[a.g]),'fill-opacity':a.g===5?.45:.85,stroke:css(GCOR[a.g]),'stroke-width':2.5},svg);p.style.cursor='pointer';
                      p.addEventListener('mousemove',e=>showTip(`<b>${M.grupos[a.g]}</b><br>${a.cod} · ${a.desc}<br>Processo SLA ${a.proc}${a.sit?' · '+a.sit:''}${a.ano?', '+a.ano:''}<br>${a.emp}<br>ADA no município: <b>${nf(a.ha,1)} ha</b>`,e,host));p.addEventListener('mouseleave',hideTip);});
    if(!hide.has('b'))M.barragens.forEach(b=>{const s=28,alto=b.pda==='Alto';const t=el('path',{d:`M${b.x},${b.y-s}L${b.x+s},${b.y+s*.8}L${b.x-s},${b.y+s*.8}Z`,fill:alto?css('--text-primary'):css('--surface-1'),stroke:css('--text-primary'),'stroke-width':5},svg);t.style.cursor='pointer';
                                              t.addEventListener('mousemove',e=>showTip(`<b>${b.nome}</b><br>${b.emp}<br>${b.fin}<br>Situação: <b>${b.sit}</b><br>Dano potencial associado (2024): <b>${b.pda||'não informado'}</b>${b.classe?' · Classe '+b.classe:''}`,e,host));t.addEventListener('mouseleave',hideTip);});
  }
  function legend(){
    const l=document.getElementById('mLeg');
    l.innerHTML=M.grupos.map((g,i)=>`<label style="cursor:pointer"><input type="checkbox" data-g="${i}" ${hide.has(i)?'':'checked'} style="margin-right:4px"><i style="background:var(${GCOR[i]});height:10px;width:10px;border-radius:2px"></i>${g}</label>`).join('')+`<label style="cursor:pointer"><input type="checkbox" data-g="b" ${hide.has('b')?'':'checked'} style="margin-right:4px">▲ Barragens (preenchido: dano potencial alto em 2024)</label>`;
    l.querySelectorAll('input').forEach(c=>c.onchange=()=>{const k=c.dataset.g==='b'?'b':+c.dataset.g;c.checked?hide.delete(k):hide.add(k);drawMap();});
  }
  async function load(){
    const T={};await Promise.all(Object.entries(MFILES).map(async([k,f])=>{const r=await fetch('dados/'+f,{cache:'no-cache'});if(!r.ok)throw new Error(f);T[k]=f.endsWith('.json')?await r.json():parseCSV(await r.text());}));return T;
  }
  function build(T){
    M=T.mapa;legend();drawMap();
    const n=(r,k)=>+r[k];
    hbar('mTip',{items:T.tip.map(r=>({label:sh(r.grupo),v:n(r,'area_ha'),p:n(r,'poligonos'),pr:n(r,'processos'),color:GCOR[M.grupos.indexOf(r.grupo)]})),fmt:d=>nf(d.v,0)+' ha',tip:d=>`<b>${d.label}</b><br>${nf(d.v,0)} ha · ${d.p} polígonos · ${d.pr} processos`});
    TABLES['mTip']=()=>tableHTML(['Tipologia','Polígonos','Processos','Área (ha)'],T.tip.map(r=>[r.grupo,r.poligonos,r.processos,nf(n(r,'area_ha'),1)]));
    const dis=T.dis.filter(r=>n(r,'ada_ha')>0);
    hbar('mDis',{items:dis.map(r=>({label:r.distrito,v:n(r,'pct_ada_mineracao'),t:n(r,'pct_ada'),ha:n(r,'ada_mineracao_ha'),color:'--critical'})),fmt:d=>nf(d.v,1)+'%',tip:d=>`<b>${d.label}</b><br>ADAs de mineração: <b>${nf(d.v,1)}%</b> do distrito (${nf(d.ha)} ha)<br>Todas as ADAs: ${nf(d.t,1)}%`});
    TABLES['mDis']=()=>tableHTML(['Distrito','Área (ha)','ADAs (ha)','ADAs (%)','ADAs de mineração (ha)','ADAs de mineração (%)'],T.dis.map(r=>[r.distrito,nf(n(r,'area_ha')),nf(n(r,'ada_ha')),nf(n(r,'pct_ada'),1),nf(n(r,'ada_mineracao_ha')),nf(n(r,'pct_ada_mineracao'),1)]));
    hbar('mFase',{items:T.fase.filter(r=>n(r,'area_ha')>=100).map(r=>({label:sh(r.fase),v:n(r,'pct_municipio'),ha:n(r,'area_ha'),q:n(r,'processos'),color:/lavra|Licenciamento/i.test(r.fase)?'--critical':'--s1'})),fmt:d=>nf(d.v,1)+'%',tip:d=>`<b>${d.label}</b><br>${d.q} processos · ${nf(d.ha)} ha<br>${nf(d.v,1)}% do município`});
    TABLES['mFase']=()=>tableHTML(['Fase','Processos','Área sem sobreposição (ha)','% do município'],T.fase.map(r=>[r.fase,r.processos,nf(n(r,'area_ha')),nf(n(r,'pct_municipio'),1)]))+'<p class="sub" style="margin-top:8px">Substâncias mais frequentes nos processos:</p>'+tableHTML(['Substância','Processos'],T.subs.slice(0,12).map(r=>[r.substancia,r.processos]));
    const anos=[...new Set(T.cfem.map(r=>+r.ano))].sort();
    const tot=anos.map(a=>T.cfem.filter(r=>+r.ano===a).reduce((s,r)=>s+n(r,'cfem_rs'),0)/1e6), fer=anos.map(a=>T.cfem.filter(r=>+r.ano===a&&/ferro/i.test(r.substancia)).reduce((s,r)=>s+n(r,'cfem_rs'),0)/1e6);
    lineChart('mCfem',{x:anos,zero:true,directLabels:true,series:[{name:'Total',values:tot,color:'--s1'},{name:'Minério de ferro',values:fer,color:'--critical'}],yfmt:v=>'R$ '+nf(v,0)+' mi',tfmt:v=>'R$ '+nf(v,1)+' mi',ylw:70});
    const subs=[...new Set(T.cfem.map(r=>r.substancia))];
    TABLES['mCfem']=()=>tableHTML(['Ano',...subs],anos.map(a=>[a,...subs.map(s=>{const r=T.cfem.find(x=>+x.ano===a&&x.substancia===s);return r?'R$ '+nf(n(r,'cfem_rs'),0):'–';})]));
    document.getElementById('mBar').innerHTML=tableHTML(['Estrutura','Empreendedor','Finalidade','Situação','Dano potencial (2024)','Classe (2024)','Método de alteamento'],T.bar.map(r=>[r.estrutura,r.empreendedor,r.finalidade,r.situacao,r.dano_potencial||'–',r.classe||'–',r.metodo_alteamento]));
    document.getElementById('mAp').innerHTML=tableHTML(['Camada','Área protegida','Sobreposição (ha)'],T.ap.map(r=>[r.camada,r.area_protegida,nf(n(r,'area_ha'),1)]));
    const fa=T.fis.map(r=>+r.ano);
    lineChart('mFis',{x:fa,zero:true,directLabels:true,series:[{name:'Mineração',values:T.fis.map(r=>n(r,'mineracao')),color:'--critical'}],unit:'fiscalizações'});
    TABLES['mFis']=()=>tableHTML(['Ano','Fiscalizações (todas)','Em atividades minerárias'],T.fis.map(r=>[r.ano,r.fiscalizacoes,r.mineracao]));
    const out=T.out.filter(r=>n(r,'vazao_m3h')>0);
    hbar('mOut',{items:out.map(r=>({label:sh(r.modouso.replace(/^[IVX]+\.\s*/,'').replace(' para Fins de Extração Mineral','')),v:n(r,'vazao_m3h'),q:n(r,'outorgas'),color:'--s3'})).sort((a,b)=>b.v-a.v),fmt:d=>nf(d.v,0)+' m³/h',tip:d=>`<b>${d.label}</b><br>${d.q} outorgas · ${nf(d.v,0)} m³/h`});
    TABLES['mOut']=()=>tableHTML(['Modo de uso','Outorgas','Vazão máxima outorgada (m³/h)'],T.out.map(r=>[r.modouso,r.outorgas,nf(n(r,'vazao_m3h'),0)]));
    const dl=document.getElementById('dataLinks');if(dl)dl.innerHTML+=Object.values(MFILES).map(f=>`<li><a href="dados/${f}" download>${f}</a></li>`).join('');
  }
  function start(){if(typeof parseCSV!=='function'||typeof D==='undefined'||!D){return setTimeout(start,150);}load().then(build).catch(e=>{console.error(e);const b=document.getElementById('mErr');if(b)b.style.display='block';});}
  start();
})();
