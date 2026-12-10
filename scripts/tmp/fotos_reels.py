"""Temporário: fotos abertas (CC0 e CC BY) das espécies da vitrine para um Reels. Gera tmp_reels/."""
import csv, json, os, re, io, time, urllib.request, urllib.parse
from PIL import Image
UA = {"User-Agent": "PromoSAT-OP painel (UFOP)"}
MORTO = re.compile(r"atropel|morto|morta|carca|roadkill|dead|road-kill|killed", re.I)
def get(u, t=60):
    with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t) as r: return r.read()
os.makedirs("tmp_reels", exist_ok=True)
out = []
FALTAM = {"Bokermannohyla martinsi","Myrcia subavenia","Ocotea calliscypha","Dalbergia villosa","Scytalopus iraiensis","Leopardus tigrinus","Arthrocereus glaziovii"}
for r in csv.DictReader(open("dados/especies_vitrine.csv", encoding="utf-8")):
    sp = r["especie"]
    if sp not in FALTAM: continue
    key = json.loads(get("https://api.gbif.org/v1/species/match?name=" + urllib.parse.quote(sp)))["usageKey"]
    got, vistos = 0, set()
    for estado in ("&stateProvince=Minas%20Gerais", ""):
        if got >= 6: break
        u = f"https://api.gbif.org/v1/occurrence/search?speciesKey={key}&mediaType=StillImage&license=CC_BY_NC_4_0&limit=60&country=BR{estado}"
        for oc in json.loads(get(u)).get("results", []):
            if got >= 6: break
            txt = " ".join(str(oc.get(k, "")) for k in ("occurrenceRemarks", "fieldNotes", "dynamicProperties", "vitality"))
            if MORTO.search(txt): continue
            for m in oc.get("media", [])[:2]:
                url = m.get("identifier") or ""
                lic = m.get("license") or oc.get("license") or ""
                if not url or url in vistos or not any(x in lic for x in ("publicdomain/zero", "licenses/by/4", "licenses/by/", "CC0", "CC_BY_4")) or "by-nc/" not in lic: continue
                vistos.add(url)
                big = url.replace("/original.", "/large.").replace("/medium.", "/large.")
                try:
                    im = Image.open(io.BytesIO(get(big))).convert("RGB")
                except Exception:
                    continue
                if min(im.size) < 500: continue
                im.thumbnail((1400, 1400))
                nome = f"{sp.replace(' ', '_')}_nc{got}.jpg"
                im.save("tmp_reels/" + nome, quality=88)
                out.append({"especie": sp, "arquivo": nome, "autor": m.get("rightsHolder") or m.get("creator") or oc.get("recordedBy") or "",
                            "licenca": "CC BY-NC", "estado": oc.get("stateProvince", ""), "municipio": oc.get("county", "") or oc.get("municipality", ""),
                            "ano": oc.get("year", ""), "ocorrencia": oc.get("key"), "w": im.size[0], "h": im.size[1]})
                got += 1
                break
            time.sleep(0.2)
    print(sp, got)
json.dump(out, open("tmp_reels/creditos_nc.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
