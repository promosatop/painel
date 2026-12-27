# Praça Tiradentes em 3D

Dados da página `praca/index.html`, aberta pelo botão "Entrar na praça" do mapa 3D.

- `praca.json` e `praca_dados.json`: geometria em metros, com origem em UTM 23S (EPSG:32723) E 656160, N 7745160, altitude 1142,5 m. O leitor é `js/praca3d.js`.
- `entorno_dados.json`: relevo em volta, a cada 150 m, tirado de `assets/maquete3d/altura.png`.
- `tex/`: fachadas, telhados e chão.

## De onde vêm as alturas

- Prédios da praça: medidos em fotos com a posição da câmera ajustada sobre a imagem aérea. Margem estimada: 0,5 m; 1 a 1,5 m no Museu e no Palácio. Nada foi medido em campo.
- Quarteirões em volta: Google Open Buildings 2.5D (2023), CC BY 4.0, bem aproximado.
- Fundos, laterais sem foto e trecho sul da fachada sudoeste: supostos.

## Fontes e licenças

- Fotos: Paulo SP/Wikimedia (nov. 2023) e Rkieferbaum (vista aérea, mar. 2026), Wikimedia Commons, CC BY-SA 4.0. Foram recortadas, retificadas e tiveram carros e pessoas apagados.
- Imagem aérea: Prefeitura de Ouro Preto (IDE-OP). Os contornos dos prédios foram desenhados pelo PromoSAT sobre ela; o cadastro municipal de 2006 serviu só de referência. Fundo: CBERS-4A (INPE).
