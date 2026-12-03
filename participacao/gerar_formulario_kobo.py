"""Gera o XLSForm do formulário de relatos do PromoSAT-OP para importar no KoboToolbox."""
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment

OUT = __import__("pathlib").Path(__file__).with_name("relatos_promosat_op_kobo.xlsx")

survey = [
    # type, name, label, hint, required, relevant, appearance, constraint, constraint_message, default, calculation, choice_filter, parameters
    dict(type="start", name="inicio"),
    dict(type="end", name="fim"),
    dict(type="today", name="hoje"),
    dict(type="calculate", name="protocolo",
         calculation="concat('OP-', format-date(today(), '%y%m'), '-', substr(once(uuid()), 0, 5))"),
    dict(type="note", name="n_intro",
         label="**Relatos ao PromoSAT-OP**\n\nConte ao projeto o que você observa no território de Ouro Preto: problemas ambientais, sugestões ao painel ou correções de dados. Relatos são lidos e triados uma vez por mês.\n\n**Isto não é uma denúncia oficial.** O PromoSAT-OP é um projeto de extensão da UFOP e não tem poder de fiscalização. Para que um órgão público apure, registre também a denúncia nos canais oficiais (lista na aba Participe do painel)."),
    dict(type="note", name="n_seguranca",
         label="**Sua segurança vem primeiro.** Não entre em áreas de mina, barragens, propriedades privadas ou locais de risco para registrar algo. Não fotografe pessoas nem placas de veículos."),
    dict(type="select_one tipo", name="tipo", label="O que você quer enviar?", required="yes"),
    dict(type="select_one categoria", name="categoria", label="Que tipo de problema?", required="yes",
         relevant="${tipo} = 'problema'"),
    dict(type="text", name="categoria_outro", label="Descreva o tipo de problema", required="yes",
         relevant="${categoria} = 'outro'"),
    dict(type="note", name="n_urgente",
         label="**Se houver risco imediato a pessoas** (fogo se espalhando, trincas ou vazamento em barragem, deslizamento), ligue agora: **193** (Bombeiros), **199** (Defesa Civil) ou **190** (Polícia Militar). Depois, se quiser, continue este relato.",
         relevant="${categoria} = 'queimada' or ${categoria} = 'barragem'"),
    dict(type="text", name="descricao", label="Descreva o que você viu", required="yes",
         hint="O quê, onde, desde quando, com que frequência. Quanto mais concreto, mais útil.",
         appearance="multiline"),
    dict(type="date", name="data_obs", label="Quando você observou?", required="yes",
         default="today()", constraint=". <= today()", constraint_message="A data não pode estar no futuro."),
    dict(type="select_one distrito", name="distrito", label="Em que distrito?", required="yes",
         relevant="${tipo} = 'problema'"),
    dict(type="geopoint", name="local", label="Marque o local no mapa (opcional)",
         hint="Toque no mapa ou use a localização do celular. Se preferir não marcar, deixe em branco e descreva o local abaixo.",
         appearance="placement-map", relevant="${tipo} = 'problema'"),
    dict(type="text", name="local_desc", label="Referência do local",
         hint="Bairro, estrada, comunidade, ponto conhecido.", relevant="${tipo} = 'problema'"),
    dict(type="image", name="foto1", label="Foto (opcional)", parameters="max-pixels=1600",
         relevant="${tipo} = 'problema'"),
    dict(type="image", name="foto2", label="Outra foto (opcional)", parameters="max-pixels=1600",
         relevant="${foto1} != ''"),
    dict(type="select_one simnao", name="ja_denunciou",
         label="Você já registrou isto em algum órgão público?", relevant="${tipo} = 'problema'"),
    dict(type="text", name="orgao_protocolo", label="Qual órgão e, se tiver, o número de protocolo?",
         relevant="${ja_denunciou} = 'sim'"),
    dict(type="select_one publicar", name="publicar",
         label="Depois de verificado, o relato pode aparecer no mapa público do painel?", required="yes",
         hint="No mapa aparecem só a categoria, o mês, o distrito, uma localização aproximada (cerca de 500 m) e um resumo escrito pela equipe. Nunca seu nome, contato ou fotos com pessoas.",
         relevant="${tipo} = 'problema'"),
    dict(type="select_one ident", name="ident", label="Você quer se identificar?", required="yes",
         hint="Você pode enviar de forma anônima. Para receber retorno, deixe um contato."),
    dict(type="text", name="nome", label="Seu nome", relevant="${ident} = 'sim'"),
    dict(type="text", name="contato", label="E-mail ou WhatsApp para retorno", required="yes",
         relevant="${ident} = 'sim'"),
    dict(type="acknowledge", name="consentimento", required="yes",
         label="**Privacidade (LGPD).** Seus dados serão usados apenas pela coordenação do PromoSAT-OP (LiGA/UFOP) para analisar o relato e, se você pediu, dar retorno. Nome e contato nunca serão publicados nem repassados a terceiros sem sua autorização. Você pode pedir a exclusão dos seus dados a qualquer momento pelo e-mail alberto.fonseca@ufop.edu.br, informando o protocolo. Marque para confirmar que leu e concorda."),
    dict(type="note", name="n_fim",
         label="**Obrigado!** Seu número de protocolo é **${protocolo}**. Guarde-o para acompanhar o relato na aba Participe do painel ou para pedir a exclusão dos seus dados."),
]

choices = [
    ("tipo", "problema", "Um problema ambiental que observei"),
    ("tipo", "sugestao", "Uma sugestão ao painel ou ao projeto"),
    ("tipo", "correcao", "Uma correção de dado do painel ou do relatório"),
    ("categoria", "desmatamento", "Desmatamento ou corte de vegetação"),
    ("categoria", "queimada", "Queimada ou incêndio"),
    ("categoria", "mineracao", "Mineração (área nova, poeira, ruído, tráfego, água turva)"),
    ("categoria", "barragem", "Barragem (trincas, vazamento, sirene, obra)"),
    ("categoria", "agua", "Água e esgoto (nascente secando, esgoto a céu aberto, rio poluído)"),
    ("categoria", "residuos", "Lixo ou entulho descartado irregularmente"),
    ("categoria", "ocupacao", "Loteamento ou construção em área irregular"),
    ("categoria", "patrimonio", "Dano a cavernas, nascentes, trilhas ou paisagem"),
    ("categoria", "fauna", "Fauna (caça, captura, animais atropelados)"),
    ("categoria", "outro", "Outro"),
]
for d in ["Sede", "Amarantina", "Antônio Pereira", "Cachoeira do Campo", "Engenheiro Correia", "Glaura",
          "Lavras Novas", "Miguel Burnier", "Rodrigo Silva", "Santa Rita de Ouro Preto",
          "Santo Antônio do Leite", "Santo Antônio do Salto", "São Bartolomeu"]:
    import unicodedata, re
    nm = re.sub(r"[^a-z]+", "_", unicodedata.normalize("NFKD", d).encode("ascii", "ignore").decode().lower()).strip("_")
    choices.append(("distrito", nm, d))
choices += [("distrito", "nao_sei", "Não sei"),
            ("simnao", "sim", "Sim"), ("simnao", "nao", "Não"),
            ("publicar", "sim", "Sim, de forma aproximada e sem dados pessoais"), ("publicar", "nao", "Não, só para a equipe"),
            ("ident", "nao", "Não, envio anônimo"), ("ident", "sim", "Sim, quero receber retorno")]

cols = ["type", "name", "label", "hint", "required", "relevant", "appearance", "constraint",
        "constraint_message", "default", "calculation", "parameters"]
wb = Workbook()
ws = wb.active; ws.title = "survey"; ws.append(cols)
for r in survey: ws.append([r.get(c, "") for c in cols])
wc = wb.create_sheet("choices"); wc.append(["list_name", "name", "label"])
for r in choices: wc.append(list(r))
wst = wb.create_sheet("settings")
wst.append(["form_title", "form_id", "version", "default_language"])
wst.append(["Relatos ao PromoSAT-OP", "promosat_op_relatos", "2026120301", "Portuguese (pt)"])
for sh in wb.worksheets:
    for c in sh[1]:
        c.font = Font(bold=True); c.fill = PatternFill("solid", fgColor="E8E4DA")
    for col in sh.columns:
        w = max(len(str(c.value or "")) for c in col)
        sh.column_dimensions[col[0].column_letter].width = min(max(12, w * 0.9), 70)
    for row in sh.iter_rows(min_row=2):
        for c in row: c.alignment = Alignment(wrap_text=True, vertical="top")
wb.save(OUT)
print("ok", OUT)
