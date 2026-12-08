/* O que os bairros pedem: indicações da Câmara por bairro ou distrito e tema (dados/indicacoes_bairros.csv) */
(function(){
var box=document.getElementById('indCard');if(!box)return;
function brl(v){return v.toLocaleString('pt-BR');}
function pct(v){return (v*100).toLocaleString('pt-BR',{maximumFractionDigits:0})+'%';}
function nome(k,tp){return tp==='bairro'?k.toLowerCase().replace(/(^|\s)\S/g,function(m){return m.toUpperCase();}).replace(/\b(Da|De|Do|Das|Dos)\b/g,function(m){return m.toLowerCase();}):k;}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function bars(it,max){return '<div class="ds-bars">'+it.map(function(i){return '<div class="ds-row"><span class="ds-lb" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="'+esc(i.l)+'">'+esc(i.l)+'</span><span class="ds-tr"><i style="width:'+(i.v/max*100).toFixed(1)+'%;background:#e07b39"></i></span><span class="ds-v">'+brl(i.v)+'</span></div>';}).join('')+'</div>';}
function go(){if(typeof parseCSV!=='function')return setTimeout(go,150);
 fetch('dados/indicacoes_bairros.csv',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.text();}).then(function(t){
  var R=parseCSV(t).filter(function(r){return r.local;}),tot=0,tp={},tem={},loc={},ri={};
  R.forEach(function(r){var n=+r.indicacoes;tot+=n;tp[r.tipo_local]=(tp[r.tipo_local]||0)+n;tem[r.tema]=(tem[r.tema]||0)+n;
   if(r.tipo_local==='bairro'||r.tipo_local==='distrito'){var k=r.tipo_local+'|'+r.local;loc[k]=(loc[k]||0)+n;}
   if(/Risco|Drenagem/.test(r.tema))ri[r.tema]=(ri[r.tema]||0)+n;});
  var T=Object.keys(tem).filter(function(k){return k!=='Outros';}).sort(function(a,b){return tem[b]-tem[a];});
  var Lk=Object.keys(loc).sort(function(a,b){return loc[b]-loc[a];});
  var dist=tp.distrito||0,bai=tp.bairro||0;
  document.getElementById('indLead').innerHTML='Desde 2021, os vereadores enviaram <b>'+brl(tot)+' indicações</b> à Prefeitura. O tema mais pedido é <b>'+T[0].toLowerCase()+'</b> ('+pct(tem[T[0]]/tot)+'), seguido de '+T[1].toLowerCase()+' e '+T[2].toLowerCase()+'. Os distritos concentram '+brl(dist)+' pedidos, mais que os bairros da sede ('+brl(bai)+'), embora tenham menos moradores; parte dos pedidos sem lugar identificado deve ser da sede. Risco de deslizamento e drenagem, os temas do passivo de investimentos, somam só '+brl((ri['Risco, encostas e Defesa Civil']||0)+(ri['Drenagem e enchentes']||0))+' indicações ('+pct(((ri['Risco, encostas e Defesa Civil']||0)+(ri['Drenagem e enchentes']||0))/tot)+').';
  var h='<div class="grid g2" style="gap:18px"><div><h4 class="ds-h">Temas mais pedidos</h4>'+bars(T.map(function(k){return {l:k,v:tem[k]};}),tem[T[0]])+'<p class="sub">Outros temas ou sem tema identificado: '+brl(tem['Outros']||0)+'.</p></div>';
  h+='<div><h4 class="ds-h">Bairros e distritos com mais pedidos</h4>'+bars(Lk.slice(0,12).map(function(k){var a=k.split('|');return {l:nome(a[1],a[0])+(a[0]==='distrito'?' (distrito)':''),v:loc[k]};}),loc[Lk[0]])+'<p class="sub">'+brl(tp.geral||0)+' pedidos valem para o município todo e '+brl(tp.nd||0)+' não citam um lugar que se possa identificar.</p></div></div>';
  h+='<p style="margin:8px 0 0"><a href="#mapa?c=-20.39673,-43.66753,10.75&l=lim,dis,mask,ind&b=Mapa%20claro">Ver no mapa, bairro por bairro →</a></p>';
  document.getElementById('indCorpo').innerHTML=h;
 }).catch(function(){box.style.display='none';});}
go();
})();
