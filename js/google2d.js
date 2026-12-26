/* Imagem do Google no satélite do Mapa 2D, só de perto (zoom 17 em diante). De longe, e sempre que o Google não responder
   ou o limite diário de aberturas acabar, vale a imagem da Esri. Uma visita gasta no máximo uma abertura de mapa, e só
   quando a pessoa chega perto. Os blocos vêm pela Maps JavaScript API (Leaflet.GoogleMutant), sem cópia nem guarda; o
   logotipo e os créditos do Google ficam sobre o mapa, como a licença pede.
   CHAVE: pública, restrita ao endereço do painel e à Maps JavaScript API, com limite diário no Google Cloud. */
(function(){
var CHAVE='AIzaSyDuqs0umeIIMmhitlwfhLu3_966pEw63W8',ZMIN=17,ESPERA=7000,estado='',cam=null,rel=0;
function script(u){return new Promise(function(ok,ko){var s=document.createElement('script');s.src=u;s.async=true;s.onload=ok;s.onerror=ko;document.head.appendChild(s);});}
function prepara(){return script('js/lib/leaflet-google/Leaflet.GoogleMutant.js?v=1').then(function(){return new Promise(function(ok,ko){window._psGoogle=ok;
 script('https://maps.googleapis.com/maps/api/js?key='+CHAVE+'&v=quarterly&language=pt-BR&region=BR&loading=async&callback=_psGoogle').catch(ko);setTimeout(ko,15000);});});}
/* M: mapa Leaflet; o.pode(): se o satélite do 2D está à vista; o.esri(): a camada da Esri */
window.PSGoogle2d=function(M,o){if(!CHAVE)return {ver:function(){}};
 function volta(){clearTimeout(rel);if(cam&&M.hasLayer(cam))M.removeLayer(cam);if(o.pode()&&!M.hasLayer(o.esri()))o.esri().addTo(M).bringToBack();}
 function desiste(){estado='fora';volta();}
 window.gm_authFailure=desiste; // chave recusada ou limite diário esgotado
 function falhou(){return !!(cam&&cam._mutantContainer&&cam._mutantContainer.querySelector('.gm-err-container'));}
 function vigia(){clearTimeout(rel);rel=setTimeout(function(){if(!M.hasLayer(cam))return;if(falhou())return desiste();if(cam.isLoading()&&!M.hasLayer(o.esri()))o.esri().addTo(M).bringToBack();},ESPERA);}
 function cria(){cam=window.L.gridLayer.googleMutant({type:'satellite',maxZoom:20,maxNativeZoom:20});
  // o mapa tem zoom de quarto em quarto: compara com o nível inteiro e volta a pedir o mais fino ao mudar de lugar
  cam._checkZoomLevels=function(){if(!this._map||!this._mutant)return;var z=Math.round(this._map.getZoom()),g=this._mutant.getZoom();if(!g)return;if(g<z)this._setMaxNativeZoom(g);else if(this.options.maxNativeZoom<z)this._setMaxNativeZoom(20);};
  // classe para abrir espaço ao logotipo e aos créditos do Google (css/mapa-cheio.css)
  cam.on('add',function(){document.body.classList.add('ps-goo');});cam.on('remove',function(){document.body.classList.remove('ps-goo');});
  cam.on('loading',vigia);cam.on('load',function(){clearTimeout(rel);if(falhou())return desiste();if(M.hasLayer(cam)&&M.hasLayer(o.esri()))M.removeLayer(o.esri());});}
 function ver(){if(estado==='fora')return;var quer=o.pode()&&M.getSize().x>0&&M.getZoom()>=ZMIN;
  if(!quer){if(cam&&M.hasLayer(cam)){if(o.pode())volta();else{clearTimeout(rel);M.removeLayer(cam);}}return;}
  if(!estado){estado='carregando';prepara().then(function(){if(estado!=='carregando')return;cria();estado='pronto';ver();},desiste);return;}
  if(estado==='pronto'&&!M.hasLayer(cam)){cam.addTo(M).bringToBack();if(M.hasLayer(o.esri()))o.esri().bringToBack();}} // a Esri fica por baixo até o Google terminar
 M.on('zoomend moveend resize',ver);return {ver:ver};};
})();
