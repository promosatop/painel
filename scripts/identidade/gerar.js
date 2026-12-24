/* Gera assets/identidade/*.webp. Uso: servir o repositório (python3 -m http.server 8123) e rodar: node scripts/identidade/gerar.js */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const raiz=path.join(__dirname,'../..'),sai=path.join(raiz,'assets/identidade');
(async()=>{const b=await chromium.launch(),p=await b.newPage();
await p.goto('http://localhost:8123/scripts/identidade/base.html');await p.addScriptTag({path:path.join(__dirname,'desenho.js')});
const r=await p.evaluate(async()=>{const D=DESENHO;await D.carregar();const o={};const g=(n,c,q)=>{o[n]=c.toDataURL('image/webp',q);};
for(const t of['c','e']){const s=t==='c'?'claro':'escuro';
 g('serra-'+s,D.serra(t,0,10.4,70.8,2400,1100),.8);g('serra-cel-'+s,D.serra(t,24,14,42,860,560),.8);
 g('agua-'+s,D.agua(t,0,10,70.8,2400,1000),.72);g('agua-mini-'+s,D.agua(t,16,14,40,900,640),.72);
 g('minas-'+s,D.minas(t,.7,.5,17,2400,1000),.8);g('minas-mini-'+s,D.minas(t,.5,.42,7.6,900,640),.8);
 g('mata-'+s,await D.mata(t,1300),.8);g('mata-mini-'+s,await D.mata(t,620),.8);
 g('gravura-'+s,D.gravura(t,1500,1210,8),.8);}return o;});
let tot=0;for(const n in r){const d=Buffer.from(r[n].split(',')[1],'base64');tot+=d.length;fs.writeFileSync(path.join(sai,n+'.webp'),d);console.log(n,Math.round(d.length/1024)+' KB');}
console.log('total',Math.round(tot/1024)+' KB');await b.close();})();
