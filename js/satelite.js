/* Imagem de satélite da Esri (World Imagery), usada no Mapa 2D e, de perto, no 3D.
   CHAVE: chave pública da ArcGIS Location Platform, restrita ao endereço do painel e válida por até um ano.
   Sem chave, o painel segue como antes: 2D no serviço antigo e 3D só com a imagem CBERS-4A. */
(function(){
var CHAVE='';
window.PSSat={credito:'Imagens © Esri, Vantor, Earthstar Geographics',
 url:CHAVE?'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token='+encodeURIComponent(CHAVE):''};
})();
