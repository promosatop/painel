/* Gera os arquivos do botão Compartilhar das fichas de bairros (b/) e distritos (d/). Para cada ficha:
   <nome>.html (página curta com a prévia de link do WhatsApp, que leva à ficha no painel), <nome>.jpg (1200 x 630) e <nome>.pdf.
   Rodar sempre que mudarem dados/bairros_sede.json, dados/distritos.json, js/compartilhar.js ou scripts/compartilhar/ficha.html:
     npm install --no-save playwright qrcode && node scripts/gerar_compartilhar.js [nome-da-ficha ...]
   Sem nomes, gera todas. Para se algum PDF não couber em duas páginas. */
const fs=require('fs'),path=require('path'),http=require('http'),{chromium}=require('playwright'),QR=require('qrcode');
const RAIZ=path.join(__dirname,'..'),SITE='https://promosatop.ufop.br/',so=process.argv.slice(2);
const TIPOS={svg:'image/svg+xml',html:'text/html',js:'text/javascript',json:'application/json',png:'image/png',woff2:'font/woff2'};
const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const srv=http.createServer((q,r)=>{const f=path.join(RAIZ,path.normalize(decodeURIComponent(q.url.split('?')[0])));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'Content-Type':TIPOS[f.split('.').pop()]||'application/octet-stream'});r.end(d);});});
function qr(t){const m=QR.create(t,{errorCorrectionLevel:'M'}).modules,n=m.size;let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(m.get(y,x))d+=`M${x},${y}h1v1h-1z`;return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path fill="#1c1b19" d="${d}"/></svg>`;}
function pagina(p,s,I,nome){const u=SITE+p+'/'+s,t=`${nome}: ficha do ${p==='b'?'bairro':'distrito'} | PromoSAT-OP`,d=`${I.fatos[0][0]} moradores, ${I.fatos[1][0]} dos domicílios sem morador fixo e outros dados públicos do ${p==='b'?'bairro':'distrito'}.`,alvo=p==='b'?'#bairros?b='+s:'#distritos?d='+s;
 return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(d)}">
<meta property="og:title" content="${esc(t)}">
<meta property="og:description" content="${esc(d)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${u}">
<meta property="og:image" content="${u}.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc('Mapa com '+nome+' em destaque e três números da ficha')}">
<meta property="og:site_name" content="PromoSAT-OP">
<meta property="og:locale" content="pt_BR">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../favicon.ico?v=3">
<script>location.replace('../${alvo}');</script>
<style>body{font:17px/1.5 system-ui,sans-serif;max-width:36em;margin:3em auto;padding:0 1em;color:#1c1b19}a{color:#a24414}</style>
</head><body><h1>${esc(nome)}</h1><p>${esc(d)}</p><p><a href="../${alvo}">Abrir a ficha no painel</a></p><p><a href="${s}.pdf">Ficha em PDF</a></p></body></html>
`;}
(async()=>{
 await new Promise(r=>srv.listen(0,r));const base=`http://localhost:${srv.address().port}/scripts/compartilhar/ficha.html`,b=await chromium.launch(),hoje=new Date().toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric',timeZone:'America/Sao_Paulo'});
 const fila=[],ruins=[];
 for(const [p,arq,k] of [['b','bairros_sede','bairros'],['d','distritos','distritos']]){const D=JSON.parse(fs.readFileSync(path.join(RAIZ,'dados',arq+'.json')));fs.mkdirSync(path.join(RAIZ,p),{recursive:true});D[k].forEach((x,i)=>fila.push({p,D,k,i,nome:x.sede?'Sede de Ouro Preto':x.nome,cru:x.nome}));}
 let n=0;
 await Promise.all([0,1,2].map(async()=>{const g=await b.newPage();for(let f;(f=fila.shift());){
  await g.goto(base);const s=await g.evaluate(x=>COMPARTILHAR.slug(x),f.cru);if(so.length&&!so.includes(s))continue;const dest=path.join(RAIZ,f.p,s);
  const r=await g.evaluate(async([p,D,k,i])=>{const I=COMPARTILHAR[p==='b'?'bairro':'distrito'](D,D[k][i]),l=await COMPARTILHAR.carregar();return {I:{fatos:I.fatos},j:COMPARTILHAR.desenhar('og',I,l).toDataURL('image/jpeg',.88)};},[f.p,f.D,f.k,f.i]);
  fs.writeFileSync(dest+'.jpg',Buffer.from(r.j.split(',')[1],'base64'));fs.writeFileSync(dest+'.html',pagina(f.p,s,r.I,f.nome));
  const sobra=await g.evaluate(async([p,D,i,q,h])=>{montar(p,D,i,q,h);await document.fonts.ready;await Promise.all([...document.images].map(x=>x.decode()));return [...document.querySelectorAll('.pg')].map(e=>e.scrollHeight-e.clientHeight);},[f.p,f.D,f.i,qr(SITE+f.p+'/'+s),hoje]);
  if(sobra.some(x=>x>0))ruins.push(s+' '+sobra);
  await g.pdf({path:dest+'.pdf',preferCSSPageSize:true,printBackground:true});n++;
 }}));
 await b.close();srv.close();console.log(n+' fichas geradas');if(ruins.length){console.error('Não coube em duas páginas: '+ruins.join('; '));process.exit(1);}
})();
