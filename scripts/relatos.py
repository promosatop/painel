"""Triagem mensal dos relatos do formulário do PromoSAT-OP (KoboToolbox).

Uso:
    python scripts/relatos.py EXPORT_DO_KOBO.xlsx CAMINHO/relatos_mestre.csv

1. Lê a exportação do Kobo (Excel ou CSV, opção "XML values and headers").
2. Acrescenta os relatos novos à planilha mestre, com situação "Recebido".
   A planilha mestre contém dados pessoais: guarde-a no seu computador, NUNCA no repositório.
   Relatos que já estão na mestre não são alterados, então as edições feitas nela são preservadas.
3. Gera dados/relatos.csv, a versão pública, sem nome, contato, fotos ou descrição original:
   - todos os protocolos aparecem com mês, assunto, distrito, situação e encaminhamento;
   - o resumo (escrito pela equipe na coluna "resumo" da mestre) aparece só para relatos verificados;
   - a localização (arredondada para cerca de 500 m) aparece só para relatos verificados
     cuja pessoa autorizou a publicação.

Na planilha mestre, edite as colunas "situacao", "encaminhamento" e "resumo". Situações sugeridas:
Recebido · Em verificação · Verificado · Encaminhado à Semad (ou outro órgão) · Respondido pelo órgão ·
Não confirmado · Sugestão incorporada · Dado corrigido · Arquivado
"""
import csv, re, sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
PUBLICO = REPO / "dados" / "relatos.csv"
COLS_PUB = ["protocolo", "mes", "tipo", "categoria", "distrito", "situacao", "encaminhamento", "resumo", "lat", "lon", "atualizado"]
COLS_MESTRE = ["protocolo", "recebido_em", "mes", "tipo", "categoria", "categoria_outro", "distrito", "local_desc",
               "lat_exata", "lon_exata", "publicar", "descricao", "ja_denunciou", "orgao_protocolo", "ident", "nome", "contato",
               "foto1", "foto2", "situacao", "encaminhamento", "resumo", "atualizado"]
TIPO = {"problema": "Problema ambiental", "sugestao": "Sugestão", "correcao": "Correção de dado"}
CAT = {"desmatamento": "Desmatamento", "queimada": "Queimada", "mineracao": "Mineração", "barragem": "Barragem",
       "agua": "Água e esgoto", "residuos": "Lixo e entulho", "ocupacao": "Loteamento irregular",
       "patrimonio": "Cavernas, nascentes e paisagem", "fauna": "Fauna", "outro": "Outro"}
DIST = {"sede": "Sede", "amarantina": "Amarantina", "antonio_pereira": "Antônio Pereira", "cachoeira_do_campo": "Cachoeira do Campo",
        "engenheiro_correia": "Engenheiro Correia", "glaura": "Glaura", "lavras_novas": "Lavras Novas", "miguel_burnier": "Miguel Burnier",
        "rodrigo_silva": "Rodrigo Silva", "santa_rita_de_ouro_preto": "Santa Rita de Ouro Preto", "santo_antonio_do_leite": "Santo Antônio do Leite",
        "santo_antonio_do_salto": "Santo Antônio do Salto", "sao_bartolomeu": "São Bartolomeu", "nao_sei": "Não informado"}
VERIFICADO = re.compile(r"verificad|encaminhad|respondid", re.I)


def ler_export(p):
    p = Path(p)
    if p.suffix.lower() in (".xlsx", ".xls"):
        from openpyxl import load_workbook
        ws = load_workbook(p, read_only=True, data_only=True).worksheets[0]
        it = ws.iter_rows(values_only=True)
        head = [str(h or "").split("/")[-1] for h in next(it)]
        return [{h: ("" if v is None else str(v)) for h, v in zip(head, row)} for row in it]
    with open(p, encoding="utf-8-sig", newline="") as f:
        sample = f.read(4096); f.seek(0)
        rd = csv.DictReader(f, dialect=csv.Sniffer().sniff(sample, delimiters=",;"))
        return [{k.split("/")[-1]: v or "" for k, v in r.items()} for r in rd]


def coord(r):
    la, lo = r.get("_local_latitude", ""), r.get("_local_longitude", "")
    if not la and r.get("local"):
        parts = r["local"].split()
        if len(parts) >= 2: la, lo = parts[0], parts[1]
    return la, lo


def ler_csv(p, cols):
    if not Path(p).exists(): return []
    with open(p, encoding="utf-8-sig", newline="") as f:
        return [{c: r.get(c, "") for c in cols} for r in csv.DictReader(f)]


def main(export, mestre):
    novos = ler_export(export)
    M = ler_csv(mestre, COLS_MESTRE)
    tem = {r["protocolo"] for r in M}
    add = 0
    for r in novos:
        prot = r.get("protocolo", "").strip()
        if not prot or prot in tem: continue
        la, lo = coord(r)
        data = (r.get("data_obs") or r.get("_submission_time") or r.get("hoje") or "")[:10]
        M.append({"protocolo": prot, "recebido_em": (r.get("_submission_time") or r.get("fim") or "")[:16].replace("T", " "),
                  "mes": data[:7], "tipo": TIPO.get(r.get("tipo", ""), r.get("tipo", "")),
                  "categoria": CAT.get(r.get("categoria", ""), ""), "categoria_outro": r.get("categoria_outro", ""),
                  "distrito": DIST.get(r.get("distrito", ""), ""), "local_desc": r.get("local_desc", ""),
                  "lat_exata": la, "lon_exata": lo, "publicar": r.get("publicar", ""), "descricao": r.get("descricao", ""),
                  "ja_denunciou": r.get("ja_denunciou", ""), "orgao_protocolo": r.get("orgao_protocolo", ""),
                  "ident": r.get("ident", ""), "nome": r.get("nome", ""), "contato": r.get("contato", ""),
                  "foto1": r.get("foto1", ""), "foto2": r.get("foto2", ""),
                  "situacao": "Recebido", "encaminhamento": "", "resumo": "", "atualizado": ""})
        tem.add(prot); add += 1
    with open(mestre, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, COLS_MESTRE); w.writeheader(); w.writerows(M)
    pub = []
    for r in M:
        ver = bool(VERIFICADO.search(r["situacao"])) and not re.search(r"em verifica", r["situacao"], re.I)
        lat = lon = ""
        if ver and r["publicar"] == "sim" and r["lat_exata"] and r["lon_exata"]:
            lat = f"{round(float(r['lat_exata']) / 0.005) * 0.005:.3f}"
            lon = f"{round(float(r['lon_exata']) / 0.005) * 0.005:.3f}"
        pub.append({"protocolo": r["protocolo"], "mes": r["mes"], "tipo": r["tipo"],
                    "categoria": r["categoria"] or r["tipo"], "distrito": r["distrito"], "situacao": r["situacao"] or "Recebido",
                    "encaminhamento": r["encaminhamento"], "resumo": r["resumo"] if ver else "",
                    "lat": lat, "lon": lon, "atualizado": r["atualizado"]})
    with open(PUBLICO, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, COLS_PUB); w.writeheader(); w.writerows(pub)
    print(f"{add} relato(s) novo(s) na planilha mestre ({len(M)} no total).")
    print(f"dados/relatos.csv gerado: {len(pub)} protocolo(s), {sum(1 for p in pub if p['lat'])} no mapa.")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
