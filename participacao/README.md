# Relatos da população (aba Participe)

Esta pasta guarda o formulário de relatos do PromoSAT-OP e o roteiro da triagem mensal.

| Arquivo | Para que serve |
|---|---|
| `relatos_promosat_op_kobo.xlsx` | Formulário no padrão XLSForm, pronto para importar no KoboToolbox |
| `gerar_formulario_kobo.py` | Script que gera o `.xlsx` acima (edite aqui se quiser mudar perguntas) |
| `../scripts/relatos.py` | Junta a exportação do Kobo à planilha mestre e gera `dados/relatos.csv` |
| `../dados/relatos.csv` | Versão pública dos relatos, lida pela aba Participe e pelo Mapa interativo |

## Colocar o formulário no ar (uma vez)

1. Crie uma conta gratuita em <https://kf.kobotoolbox.org> (servidor global) ou <https://eu.kobotoolbox.org>.
2. **New → Upload an XLSForm** e envie `relatos_promosat_op_kobo.xlsx`.
3. Clique em **Deploy**.
4. Em **Form → Collect data**, escolha **Online-Only (multiple submissions)** e copie o link (algo como `https://ee.kobotoolbox.org/x/AbCdEfGh`).
5. Em `js/participe.js`, cole o link em `var KOBO_URL='';` e publique. A aba passa a mostrar o botão do formulário.

Dica: em **Settings → Sharing**, deixe o formulário aberto a envios sem login ("Allow submissions to this form without a username and password"), senão o público não consegue enviar.

## Triagem mensal

1. No Kobo, **Data → Downloads**: formato **XLS**, valores e cabeçalhos **XML values and headers**. Baixe o arquivo.
2. Rode, no seu computador:

   ```
   python scripts/relatos.py exportacao_kobo.xlsx ~/PromoSAT/relatos_mestre.csv
   ```

   Os relatos novos entram na planilha mestre com situação "Recebido". A mestre tem nome, contato e
   localização exata: **guarde-a fora do repositório** (o `.gitignore` já bloqueia `relatos_mestre*.csv`).
3. Abra a mestre no Excel e, para cada relato, preencha:
   - `situacao`: Recebido · Em verificação · Verificado · Encaminhado à Semad (ou outro órgão) ·
     Respondido pelo órgão · Não confirmado · Sugestão incorporada · Dado corrigido · Arquivado
   - `encaminhamento`: o que foi feito (ex.: "Ofício LiGA nº 12/2027 à Semad")
   - `resumo`: uma ou duas frases escritas pela equipe, **sem nomes, telefones ou e-mails**
   - `atualizado`: data da última mudança
4. Rode o mesmo comando de novo para gerar `dados/relatos.csv` e confira com `python scripts/validar_dados.py`.
5. Publique `dados/relatos.csv` no GitHub (upload ou commit).

O que vai a público: protocolo, mês, assunto, distrito, situação e encaminhamento de todos os relatos.
O resumo só aparece para relatos verificados. A localização, arredondada para cerca de 500 m, só aparece
para relatos verificados cuja pessoa autorizou a publicação. Nome, contato, descrição original e fotos
nunca saem da mestre.

## Bons hábitos

- Responda em até um mês a quem pediu retorno, mesmo que seja para dizer "não confirmado".
- Encaminhe casos graves ao órgão competente sem identificar quem relatou.
- Faça um balanço trimestral no Instagram (@observa.ouropreto): quantos relatos, o que mudou.
- Pedidos de exclusão de dados (LGPD): apague a linha na mestre e a submissão no Kobo.
