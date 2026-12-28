/* Busca geral do painel: temas, gráficos, tabelas, indicadores, bairros e distritos, além de endereços (que abrem o mapa).
   O índice sai dos próprios títulos da página, montado na primeira vez que alguém usa a busca: título novo entra sozinho.
   Usa a mesma lista no campo do Início e na janela aberta pela lupa do topo. */
(function(){
var IDX=null,TEMIND=false,SEQ=0;
var VAZIAS=/^(de|da|do|das|dos|e|a|o|as|os|em|no|na|nos|nas|por|para|com|que|um|uma|ao|qual|quais|quanto|quantos|quantas|como|onde|ouro|preto)$/;
// títulos que se repetem em várias abas e não ajudam a achar nada
var GEN=/^(como ler|veja também|aviso|fundo|legenda|camadas por cima|imagem de satélite|exagero vertical|e você\?|no mapa|limites desta lente|cuidados com estes números|o que é$)/i;
// palavras do dia a dia -> termos usados nos títulos do painel
var SIN={lixo:'residuos rancharia aterro',salario:'salarios ganha',salarios:'salario ganha',esgoto:'saneamento esgotamento',agua:'saneamento aguas',emprego:'trabalho trabalhadores empregos',desemprego:'trabalho',
 imposto:'tributos receita',impostos:'tributos receita',dinheiro:'receita orcamento financas',prefeitura:'financas gestao',orcamento:'financas receita despesa',crime:'crimes violentos seguranca',violencia:'crimes seguranca homicidio',
 fogo:'queimada queimadas',incendio:'queimada queimadas',queimada:'queimadas fogo',floresta:'vegetacao florestal',mata:'vegetacao florestal',desmatamento:'vegetacao',bicho:'fauna',animais:'fauna especies',animal:'fauna especies',plantas:'flora especies',
 pobreza:'renda desigualdade bolsa',negros:'cor raca',mulheres:'domestica sexo',escola:'educacao alfabetizacao',escolas:'educacao alfabetizacao',feira:'feiras campo alimentacao',feiras:'campo alimentacao',comida:'alimentacao campo alimentos',alimento:'alimentacao campo alimentos',alimentos:'alimentacao campo',agricultura:'campo planta produtores',agricultor:'campo produtores planta',roca:'campo planta',horta:'campo feiras',merenda:'campo alimentacao educacao',car:'campo rural reserva legal',fazenda:'campo rural car',leite:'campo produz',eucalipto:'campo vegetacao',conselho:'conselhos codema compurb decide',conselhos:'codema compurb decide',governanca:'quem decide conselhos',codema:'conselhos decide',compurb:'conselhos decide',comusa:'conselhos decide',compatri:'conselhos decide',comdec:'conselhos decide',audiencia:'audiencias publicas decide',acordo:'acordos decide',tac:'acordos decide',creche:'educacao escolas',professor:'educacao sala aula',professora:'educacao sala aula',aluno:'educacao matriculas',estudante:'educacao matriculas',educacao:'escolas alfabetizacao ideb',hospital:'saude internacoes',doenca:'saude doencas',
 mina:'mineracao minerada',minas:'mineracao minerada',vale:'mineracao barragens',royalties:'cfem',neblina:'clima',nevoeiro:'clima neblina',frio:'clima',temperatura:'clima',umidade:'clima',mofo:'clima umidas',carbono:'emissoes',solar:'geracao distribuida',luz:'energia',poluicao:'ar particulas',chuva:'riscos clima',
 deslizamento:'deslizamentos riscos',enchente:'riscos inundacoes',moradores:'populacao',habitantes:'populacao',trilha:'atrativos',trilhas:'atrativos',cachoeira:'cachoeiras',turismo:'atrativos hoteis',juiz:'judiciario',juizes:'judiciario',vereadores:'camara',prefeito:'financas salarios',prefeita:'financas salarios',secretarios:'salarios',dengue:'saude internacoes',onibus:'urbanizacao',vento:'ar',obras:'investimento passivo'};
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function nrm(s){return String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
function slug(s){return nrm(s).replace(/ /g,'-');}
function txt(e){var c=e.cloneNode(true);c.querySelectorAll('.so-novo,button,.vh').forEach(function(x){x.remove();});return c.textContent.replace(/\s+/g,' ').trim();}
function item(tipo,t,ctx,extra,ir,peso,corpo){return {nc:corpo?' '+nrm(corpo)+' ':'',tipo:tipo,t:t,ctx:ctx,nt:' '+nrm(t)+' ',nx:' '+nrm(ctx+' '+(extra||''))+' ',ir:ir,peso:peso||0};}

function montar(){
 if(IDX){indicadores();return;}IDX=[];var nomes={},visto={};
 document.querySelectorAll('nav.tabs [data-v]').forEach(function(b){var v=b.dataset.v,t=b.dataset.n||b.textContent.trim();if(nomes[v])return;nomes[v]=t;
  var sec=$('v-'+v),lead=sec&&sec.querySelector('.lead');
  IDX.push(item(b.closest('#soMenu')?'Sobre':'Tema',t,b.closest('#soMenu')?'Sobre o painel':'Página do painel',lead?lead.textContent:'',function(){var x=document.querySelector('nav.tabs [data-v="'+v+'"]');if(x)x.click();},6));});
 nomes.sobre='Sobre';nomes.avaliacao=nomes.avaliacao||'Avaliação';
 document.querySelectorAll('section.view').forEach(function(sec){var v=sec.id.slice(2);if(v==='resumo'||v==='mapa'||v==='mapa3d')return;
  sec.querySelectorAll('h3,h4,summary').forEach(function(h){if(h.tagName!=='SUMMARY'&&h.closest('summary'))return;
   var t=txt(h);if(!t||t.length<4||GEN.test(t))return;var k=v+'|'+t;if(visto[k])return;visto[k]=1;
   var c=h.closest('.card'),sub=c&&c.querySelector('.sub'),dono=c&&c.querySelector('h3,h4')===h;
   var tipo=dono&&c.querySelector('.chart')?'Gráfico':dono&&c.querySelector('table')?'Tabela':'Seção';
   IDX.push(item(tipo,t,nomes[v]||v,dono&&sub?sub.textContent.slice(0,300):'',function(){mostrar(v,h);},tipo==='Gráfico'?2:1,dono?c.textContent.slice(0,6000):''));});});
 indicadores();
 [['dados/bairros_sede.json','bairros','Bairro','Ficha do bairro, na Sede','#bairros?b='],['dados/distritos.json','distritos','Distrito','Ficha do distrito','#distritos?d=']].forEach(function(f){
  fetch(f[0]).then(function(r){return r.json();}).then(function(d){d[f[1]].forEach(function(b){IDX.push(item(f[2],b.sede?'Sede de Ouro Preto':b.nome,f[3],'',function(){location.hash=f[4]+slug(b.nome);},5));});
   document.dispatchEvent(new CustomEvent('psat-indice'));}).catch(function(){});});
}
// os indicadores chegam de um CSV: se a busca abrir antes, entram na próxima tecla
function indicadores(){if(TEMIND||typeof IND==='undefined'||!IND.length)return;TEMIND=true;
 IND.forEach(function(r){IDX.push(item('Indicador',r.indicador,r.cadeia,r.grupo+' '+r.fonte,function(){gotoInd(r);},3));});}
// abre a aba, a seção interna e os blocos recolhidos onde o título está, e leva até ele
function mostrar(v,h){openTab(v);
 var m=h.closest('.mt-grp'),mb=m&&document.querySelector('.mt-nav [data-mt="'+m.id+'"]');if(mb)mb.click();
 var g=h.closest('.ec-grp,.sb-grp');if(g){var b=document.querySelector(g.classList.contains('ec-grp')?'.ec-nav [data-ec="'+g.id.slice(3)+'"]':'#v-sobre .sb-nav [data-sb="'+g.dataset.sb+'"]');if(b)b.click();}
 for(var d=h.closest('details');d;d=d.parentElement&&d.parentElement.closest('details'))d.open=true;
 var alvo=h.closest('.card')||h;if(alvo.offsetHeight>innerHeight*.8)alvo=h;
 setTimeout(function(){alvo.scrollIntoView({behavior:'smooth',block:alvo===h?'start':'center'});alvo.classList.add('bg-flash');setTimeout(function(){alvo.classList.remove('bg-flash');},2400);},180);}

function palavras(q){var a=nrm(q).split(' ').filter(Boolean),b=a.filter(function(w){return !VAZIAS.test(w);});return b.length?b:a;}
// o começo da palavra basta; o plural simples também casa ("cachoeira" e "cachoeiras")
function casa(txt,w){return txt.indexOf(' '+w)>=0||(w.length>4&&/s$/.test(w)&&txt.indexOf(' '+w.slice(0,-1)+' ')>=0);}
function buscar(q){var ws=palavras(q);if(!ws.length)return [];var fr=' '+nrm(q)+' ',out=[];
 IDX.forEach(function(i,n){var s=0,titulo=0;
  for(var k=0;k<ws.length;k++){var w=ws[k];
   if(casa(i.nt,w)){s+=i.nt.indexOf(' '+w+' ')>=0?12:9;titulo++;}
   else if((SIN[w]||'').split(' ').some(function(x){return x&&casa(i.nt,x);}))s+=6;
   else if(w.length>2&&casa(i.nx,w))s+=3;
   else if(w.length>2&&casa(i.nc,w))s+=1;
   else return;}
  if(i.nt===fr)s+=20;else if(i.nt.indexOf(fr)===0)s+=6;
  s=s/ws.length+i.peso-Math.min(i.nt.length,90)/45;
  out.push({i:i,s:s,n:n,todas:titulo===ws.length});});
 return out.sort(function(a,b){return b.s-a.s||a.n-b.n;});}
function endereco(q){return /\d{5}-?\d{3}/.test(q)||/\d/.test(q)&&/[a-z]{3}/i.test(q)&&!/\b(19|20)\d\d\b/.test(q)||/^\s*(r\.|rua|av\.?|avenida|travessa|tv\.|ladeira|pra[çc]a|largo|beco|alameda|rodovia|estrada|caminho|via)\s/i.test(q);}
// só citado no texto, sem nada no título: mais provável que a pessoa procure um lugar
function fraco(x){return !x.todas&&x.s<6;}
function noMapa(q){location.hash='#mapa?q='+encodeURIComponent(q);}

function ligar(inp,lista,aoIr){var ops=[],sel=-1,nid='bg'+(++SEQ);lista.id=lista.id||nid+'l';
 inp.setAttribute('role','combobox');inp.setAttribute('aria-autocomplete','list');inp.setAttribute('aria-controls',lista.id);inp.setAttribute('aria-expanded','false');lista.setAttribute('role','listbox');
 function fechar(){lista.hidden=true;sel=-1;inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant');}
 function marca(n){sel=n;[].forEach.call(lista.children,function(e,k){var on=k===n;e.setAttribute('aria-selected',on);if(on){inp.setAttribute('aria-activedescendant',e.id);e.scrollIntoView({block:'nearest'});}});if(n<0)inp.removeAttribute('aria-activedescendant');}
 function desenha(){var q=inp.value.trim();if(q.length<2){fechar();return;}montar();
  var bs=buscar(q).slice(0,8),r=bs.map(function(x){return x.i;}),mapa=item('Mapa','Procurar “'+q+'” no mapa','Endereço, CEP ou lugar','',function(){noMapa(q);});
  ops=endereco(q)||bs[0]&&fraco(bs[0])?[mapa].concat(r):r.concat([mapa]);
  lista.innerHTML=ops.map(function(o,k){return '<div role="option" class="bg-op" id="'+nid+'-'+k+'" aria-selected="false" data-k="'+k+'"><span class="bg-t">'+esc(o.t)+'</span><span class="bg-c"><b>'+o.tipo+'</b> · '+esc(o.ctx)+'</span></div>';}).join('');
  lista.hidden=false;inp.setAttribute('aria-expanded','true');marca(-1);}
 function ir(o){fechar();inp.blur();if(aoIr)aoIr();o.ir();}
 inp.addEventListener('input',desenha);inp.addEventListener('focus',function(){montar();if(inp.value.trim())desenha();});
 document.addEventListener('psat-indice',function(){if(!lista.hidden&&sel<0)desenha();});
 inp.addEventListener('keydown',function(e){if(e.key==='Escape'&&!lista.hidden){fechar();e.preventDefault();e.stopPropagation();return;}
  if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;e.preventDefault();if(lista.hidden){desenha();if(lista.hidden)return;}
  var n=ops.length;marca(e.key==='ArrowDown'?(sel+1)%n:(sel<=0?n:sel)-1);});
 lista.addEventListener('mousedown',function(e){e.preventDefault();});
 lista.addEventListener('click',function(e){var o=e.target.closest('.bg-op');if(o)ir(ops[+o.dataset.k]);});
 inp.addEventListener('blur',function(){setTimeout(fechar,150);});
 // Enter: a opção marcada; sem marca, resultado claro abre direto; endereço, lugar ou resultado fraco vai ao mapa
 return function(){var q=inp.value.trim();if(!q){inp.focus();return;}montar();if(sel>=0&&!lista.hidden){ir(ops[sel]);return;}
  var r=endereco(q)?null:buscar(q)[0];ir(r&&!fraco(r)?r.i:{ir:function(){noMapa(q);}});};}

var f=$('pnBusca');
if(f){var ok=ligar($('pnQ'),$('pnSug'));f.addEventListener('submit',function(e){e.preventDefault();ok();});}
var bt=$('bgBtn'),dl=$('bgDlg');
if(bt&&dl&&dl.showModal){var q2=$('bgQ'),ok2=ligar(q2,$('bgSug'),function(){dl.close();});
 bt.addEventListener('click',function(){dl.showModal();q2.value='';q2.focus();});
 $('bgForm').addEventListener('submit',function(e){e.preventDefault();ok2();});
 $('bgX').addEventListener('click',function(){dl.close();});
 dl.addEventListener('click',function(e){if(e.target===dl)dl.close();});}
else if(bt)bt.hidden=true;
})();
