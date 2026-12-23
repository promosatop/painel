"""Testa a trava (scripts/trava.py) com erros que já aconteceram e com atualizações normais.
Uso: python scripts/testar_trava.py"""
import json, sys
import trava

CAB = "indicador,local,ano,valor,taxa,situacao\n"
SEG = CAB + "crimes_violentos,Ouro Preto,2025,120,150.0,final\ncrimes_violentos,Ouro Preto,2026,39,49.9,parcial\n"
BAR = "estrutura,classe\n" + "".join(f"Barragem {i},3\n" for i in range(20))
IRPF = "cod_ibge,nome,ano_calendario,lucros_pct\n3146107,Ouro Preto,2024,10.7\n"
PTS = {"pontos": [{"n": i} for i in range(50)]}

# (o que aconteceu, arquivo, antes, depois, deve segurar?)
CASOS = [
    ("sumiram os crimes de 2026 (22/12/2026)", "dados/seguranca.csv", SEG, SEG.rsplit("crimes", 1)[0], True),
    ("foto publicada trocada (22/12/2026)", "assets/especies/leopardus-tigrinus.jpg", "foto a", "foto b", True),
    ("valor antigo dez vezes maior", "dados/seguranca.csv", SEG, SEG.replace("2025,120,", "2025,1200,"), True),
    ("valor publicado zerado", "dados/seguranca.csv", SEG, SEG.replace("2025,120,", "2025,0,"), True),
    ("ano em andamento caiu", "dados/seguranca.csv", SEG, SEG.replace("2026,39,", "2026,20,"), True),
    ("coluna sumiu", "dados/seguranca.csv", SEG, "\n".join(l.rsplit(",", 1)[0] for l in SEG.splitlines()), True),
    ("barragem saiu do cadastro", "dados/mineracao_barragens.csv", BAR, BAR.replace("Barragem 7,3\n", ""), True),
    ("imposto de renda de ano novo, citado no texto", "dados/imposto_renda.csv", IRPF, IRPF + "3146107,Ouro Preto,2025,11.0\n", True),
    ("pontos do mapa sumiram", "dados/mapa_atrativos.json", json.dumps(PTS), json.dumps({"pontos": PTS["pontos"][:30]}), True),
    ("arquivo apagado", "dados/seguranca.csv", SEG, None, True),
    ("ano em andamento cresceu", "dados/seguranca.csv", SEG, SEG.replace("2026,39,49.9", "2026,63,80.6"), False),
    ("ano novo entrou", "dados/seguranca.csv", SEG, SEG + "crimes_violentos,Ouro Preto,2027,5,6.4,parcial\n", False),
    ("revisão pequena de ano antigo", "dados/seguranca.csv", SEG, SEG.replace("2025,120,150.0", "2025,123,153.8"), False),
    ("um ponto a menos no mapa", "dados/mapa_atrativos.json", json.dumps(PTS), json.dumps({"pontos": PTS["pontos"][:49]}), False),
    ("foto de espécie nova", "assets/especies/nova.jpg", None, "foto", False),
]

falhas = 0
for nome, arq, antes, depois, segura in CASOS:
    a = {arq: antes.encode()} if antes is not None else {}
    d = {arq: depois.encode()} if depois is not None else {}
    motivos = trava.conferir(a, d, ano_atual=2026)
    ok = bool(motivos) == segura
    falhas += not ok
    print(("ok    " if ok else "ERRO  ") + nome + (": " + motivos[0] if motivos else ": passa"))
if not trava.so_ordem(b"a\n1\n2\n", b"a\n2\n1\n"):
    falhas += 1; print("ERRO  mesma tabela em outra ordem")
sys.exit(1 if falhas else 0)
