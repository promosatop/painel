/* Imagem de satélite da Esri (World Imagery), usada no Mapa 2D e, de perto, no 3D.
   CHAVE: chave pública da ArcGIS Location Platform, restrita ao endereço do painel e válida por até um ano.
   Sem chave, o painel segue como antes: 2D no serviço antigo e 3D só com a imagem CBERS-4A. */
(function(){
var CHAVE='AAPTa4BxRBaz71oraBKoS2TlwTw..ZWnF9TqXNdFp5Ue5j2Q0YJ0Y6CJbS9bqKF4sDSsFRpez1-9HoGx2CZFiokEDYgmurioot2lSFR0y_dg91metKATpV-wGWI1qudq5CdzNji8Hrxl0mqZQfJj1Fg0PJXAFqIM6QzkdvjtgyapdT7ASESew6hDaVnLgGXDSOxxTS65ul3UTDIALiihHfFOY8r5Hd67WUeiT1hLKeOPBfDJZ_TZ8AYLgJaUYl2uWlMY2d-VyQY6rdT1SKkLV6Q..AT1_9BdlwsnQ';
window.PSSat={credito:'Imagens © Esri, Vantor, Earthstar Geographics',
 url:CHAVE?'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token='+encodeURIComponent(CHAVE):''};
})();
