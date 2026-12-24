/* Gera assets/identidade/*.webp. Uso: servir o repositório (python3 -m http.server 8123) e rodar: node scripts/identidade/gerar.js */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const raiz=path.join(__dirname,'../..'),sai=path.join(raiz,'assets/identidade');
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('console',m=>console.log(' ',m.text()));
await p.goto('http://localhost:8123/scripts/identidade/base.html');for(const a of['desenho.js','temas.js'])await p.addScriptTag({path:path.join(__dirname,a)});
const so=process.argv.slice(2); // opcional: só estes desenhos, por exemplo: gerar.js mineracao bairros
const r=await p.evaluate(async so=>{const D=DESENHO;await D.carregar();for(const u of['source-serif-4-latin-600-normal.woff2']){const f=new FontFace('Source Serif 4',`url(/assets/fontes/${u})`,{weight:'600'});await f.load();document.fonts.add(f);}const o={},quer=n=>!so.length||so.includes(n);for(const n in TEMAS.um)if(quer(n))o[n]=(await TEMAS.um[n]()).toDataURL('image/webp',.82);
for(const n in TEMAS.dois)if(quer(n))for(const t of['c','e'])o[n+(t==='c'?'-claro':'-escuro')]=(await TEMAS.dois[n](t)).toDataURL('image/webp',.78);
const g=(n,c,q)=>{if(c.dataset.n)console.log(n,c.dataset.n);o[n]=c.toDataURL('image/webp',q);};
for(const t of['c','e']){const s=t==='c'?'claro':'escuro';
 if(quer('patrimonio'))g('patrimonio-'+s,await D.patrimonio(t,.7,.5,17,2400,860),.78);
 if(quer('bairros'))g('bairros-'+s,await D.bairros(t,.7,.5,17,2400,860),.8);
 if(quer('mineracao'))g('mineracao-'+s,await D.mineracao(t,1300),.8);
 if(quer('serra')){g('serra-'+s,D.serra(t,0,10.4,70.8,2400,1100),.8);g('serra-cel-'+s,D.serra(t,24,14,42,860,560),.8);}
 if(quer('agua')){g('agua-'+s,D.agua(t,0,10,70.8,2400,1000),.72);g('agua-mini-'+s,D.agua(t,16,14,40,900,640),.72);}
 if(quer('minas')){g('minas-'+s,D.minas(t,.7,.5,17,2400,1000),.8);g('minas-mini-'+s,D.minas(t,.5,.42,7.6,900,640),.8);}
 if(quer('mata')){g('mata-'+s,await D.mata(t,1300),.8);g('mata-mini-'+s,await D.mata(t,620),.8);}
 if(quer('gravura'))g('gravura-'+s,D.gravura(t,1500,1210,8),.8);}return o;},so);
let tot=0;for(const n in r){const d=Buffer.from(r[n].split(',')[1],'base64');tot+=d.length;fs.writeFileSync(path.join(sai,n+'.webp'),d);console.log(n,Math.round(d.length/1024)+' KB');}
console.log('total',Math.round(tot/1024)+' KB');await b.close();})();
