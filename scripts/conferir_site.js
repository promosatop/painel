// Abre todas as páginas do painel, no computador e no celular, e aponta defeitos visíveis.
// Uso: node scripts/conferir_site.js [endereço]     (padrão: serve a própria pasta)
// Aponta: erro de JavaScript, arquivo do painel que não carrega, página que não abre, largura estourada,
// link interno sem destino. Serviços de fora que não respondem não contam como defeito.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.csv': 'text/csv' };
const TELAS = { computador: { width: 1280, height: 800 }, celular: { width: 390, height: 844 } };

function servir() {
  const s = http.createServer((q, r) => {
    const arq = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { r.writeHead(404); return r.end(); }
    const total = fs.statSync(arq).size, faixa = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
    const cab = { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
    if (faixa) {
      const a = +faixa[1], b = faixa[2] ? Math.min(+faixa[2], total - 1) : total - 1;
      r.writeHead(206, { ...cab, 'Content-Range': `bytes ${a}-${b}/${total}`, 'Content-Length': b - a + 1 });
      return fs.createReadStream(arq, { start: a, end: b }).pipe(r);
    }
    r.writeHead(200, { ...cab, 'Content-Length': total }); fs.createReadStream(arq).pipe(r);
  });
  return new Promise(ok => s.listen(0, '127.0.0.1', () => ok([s, `http://127.0.0.1:${s.address().port}/`])));
}

(async () => {
  let [srv, base] = process.argv[2] ? [null, process.argv[2].replace(/\/?$/, '/')] : await servir();
  const origem = new URL(base).origin, defeitos = new Map();
  const anota = (tela, pag, txt) => { const k = `#${pag}: ${txt}`; defeitos.set(k, (defeitos.get(k) || new Set()).add(tela)); };
  const nav = await chromium.launch({ channel: process.env.NAVEGADOR || undefined }); // no GitHub, usa o Chrome que já vem na máquina
  let total = 0;
  // cada tela em duas abas do navegador, para o teste levar menos de um minuto
  const abas = Object.entries(TELAS).flatMap(([tela, viewport]) => [0, 1].map(parte => [tela, viewport, parte]));
  await Promise.all(abas.map(async ([tela, viewport, parte]) => {
    const pg = await (await nav.newContext({ viewport })).newPage();
    let atual = 'inicio';
    pg.on('pageerror', e => anota(tela, atual, 'erro de código: ' + String(e.message).slice(0, 160)));
    pg.on('response', r => { if (r.url().startsWith(origem) && r.status() >= 400) anota(tela, atual, `arquivo não encontrado: ${new URL(r.url()).pathname}`); });
    await pg.goto(base, { waitUntil: 'load' });
    await pg.waitForTimeout(2500);
    const paginas = await pg.$$eval('section.view[id^="v-"]', l => l.map(x => x.id.slice(2)));
    total = paginas.length;
    for (const p of paginas.filter((_, i) => i % 2 === parte)) {
      atual = p;
      await pg.evaluate(h => { location.hash = h; }, p);
      await pg.waitForTimeout(1200);
      const r = await pg.evaluate(id => {
        const v = document.getElementById('v-' + id), on = document.querySelector('section.view.on');
        // o corpo da página corta o que passa da largura: procura o que ficou para fora sem barra de rolagem própria
        const cortado = [...v.querySelectorAll('*')].find(e => {
          const b = e.getBoundingClientRect();
          if (!b.width || !b.height || b.right <= innerWidth + 4 || b.left >= innerWidth || e.closest('svg') && e.tagName !== 'svg') return false;
          for (let x = e; x && x !== v; x = x.parentElement) if (x !== e && getComputedStyle(x).overflowX !== 'visible' || getComputedStyle(x).position === 'fixed') return false;
          return true;
        });
        return { cortado: cortado && `${cortado.tagName.toLowerCase()}${cortado.id ? '#' + cortado.id : cortado.classList[0] ? '.' + cortado.classList[0] : ''}, ${Math.round(cortado.getBoundingClientRect().right - innerWidth)} px`, aberta: v.offsetHeight > 0 || !!document.fullscreenElement, qual: on && on.id, vazia: v.innerText.trim().length < 40};
      }, p);
      if (!r.aberta) anota(tela, p, `a página não abre (abriu ${r.qual})`);
      else if (r.vazia && !/mapa|tempo/.test(p)) anota(tela, p, 'página sem texto');
      if (r.cortado) anota(tela, p, `conteúdo mais largo que a tela (${r.cortado})`);
    }
    if (tela === 'computador' && parte === 0) {
      atual = 'links';
      // destino que não é página nem elemento: vale se o painel, ao recebê-lo, sair do Início
      const soltos = await pg.$$eval('a[href^="#"]', l => [...new Set(l.map(a => a.getAttribute('href').slice(1)))].filter(h => h && !document.getElementById('v-' + h.split('?')[0]) && !document.getElementById(h.split('?')[0])));
      for (const h of soltos) {
        await pg.evaluate(() => { location.hash = 'resumo'; }); await pg.waitForTimeout(150);
        await pg.evaluate(x => { location.hash = x; }, h); await pg.waitForTimeout(500);
        if (await pg.evaluate(() => document.querySelector('section.view.on')?.id === 'v-resumo')) anota(tela, atual, `link interno sem destino: #${h}`);
      }
      for (const x of await pg.$$eval('img', l => l.filter(i => i.complete && !i.naturalWidth && i.getAttribute('src') && !/^(https?:|data:|blob:)/.test(i.getAttribute('src'))).map(i => i.getAttribute('src')))) anota(tela, atual, `imagem quebrada: ${x}`);
    }
  }));
  await nav.close(); if (srv) srv.close();
  if (!defeitos.size) { console.log(`Site conferido: ${total} páginas em ${Object.keys(TELAS).length} telas, nenhum defeito.`); return; }
  console.log(`${defeitos.size} defeito(s) encontrado(s):`);
  for (const [k, t] of defeitos) console.log(` - ${k} [${[...t].join(', ')}]`);
  process.exitCode = 1;
})();
