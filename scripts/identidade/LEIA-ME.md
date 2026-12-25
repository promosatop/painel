# Identidade visual (dezembro de 2026)

Imagens de `assets/identidade/`, feitas só com dados que já estão no painel.

- `desenho.js`: desenha o relevo em folhas de papel, os rios, a mudança da mata, as minas antigas e a gravura.
- `temas.js`: desenha o topo dos demais temas (18), cada um com um dado do próprio tema.
- `gerar.js`: abre `base.html` no Chromium (Playwright) e grava os arquivos `.webp`, para tema claro e escuro.

Para refazer (por exemplo, quando mudar o ano do MapBiomas):

    python3 -m http.server 8123
    node scripts/identidade/gerar.js

Dados usados: `assets/maquete3d/` (altura, rios, limite, uso de 1985 e 2025) e `dados/mapa_minas_historicas.json`.
Os anéis do desmatamento não são imagem: `js/identidade.js` os desenha a partir de `dados/fluxos_vegetacao_ouro_preto.csv`.
As legendas com os anos do MapBiomas estão no `index.html`, no tema Vegetação.

Para refazer só alguns: `node scripts/identidade/gerar.js energia saude`.

Os topos de `temas.js` são retratos de uma data. Quando o dado mudar, refaça a imagem e confira os números escritos na legenda, no `index.html`:
energia (2025), saneamento (2025), segurança (2019 e 2025), qualidade de vida (contagem dos 12 indicadores), diversificação (2024), economia (2024), finanças (2015 a 2025), qualidade do ar (mês final), licenciamento (data da consulta) e espeleologia (total de cavidades).

O Início usa estes mesmos desenhos nas três perguntas do dia (`js/perguntas-inicio.js`). Se mudar a pergunta (`.id-q`) ou o nome de um tema no `index.html`, mude também nessa lista. Tema novo: inclua a pergunta na lista, mantendo três por dia.
