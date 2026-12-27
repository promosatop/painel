/* Botão "Entrar na praça" do mapa 3D: abre a Praça Tiradentes em 3D (praca/index.html) por cima do mapa.
   A cena é separada porque a malha do relevo do mapa (120 m) é grosseira demais para a escala da praça. */
const E=656160, N=7745160, PERTO=30; // UTM 23S (EPSG:32723); a etiqueta no mapa aparece a menos de 30 km do ponto olhado
export function criarEntrada({THREE,cam,ctl,view,wx,wz,altura}){
 const b=document.createElement('button'); b.type='button'; b.className='m3-praca'; b.textContent='Entrar na praça'; b.title='Praça Tiradentes em 3D, na altura dos olhos'; b.hidden=true; view.append(b);
 let q=null; const v=new THREE.Vector3();
 const fechar=()=>{if(!q)return; q.remove(); q=null; removeEventListener('message',msg); document.body.classList.remove('m3-napraca'); b.focus();};
 const msg=e=>{if(e.origin===location.origin&&e.data==='praca:fechar')fechar();};
 b.onclick=()=>{if(q)return; q=document.createElement('iframe'); q.src='praca/index.html?v=2'; q.className='m3-pracaq'; q.title='Praça Tiradentes em 3D'; document.body.append(q); document.body.classList.add('m3-napraca'); addEventListener('message',msg); q.onload=()=>q&&q.contentWindow.focus();};
 return {aberta:()=>!!q, quadro(){v.set(wx(E),altura(E,N),wz(N)).project(cam); const w=view.clientWidth,h=view.clientHeight,x=(v.x+1)/2*w,y=(1-v.y)/2*h, ok=v.z<1&&x>70&&x<w-70&&y>50&&y<h&&cam.position.distanceTo(ctl.target)<PERTO; if(b.hidden===ok)b.hidden=!ok; if(ok)b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,calc(-100% - 22px))`;}};
}
