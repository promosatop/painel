"""Comenta (ou abre) a issue de avisos da atualização automática. Uso: python scripts/avisar_issue.py corpo.md
Roda no GitHub Actions, com GH_TOKEN e GITHUB_REPOSITORY no ambiente."""
import json, os, sys, urllib.request

TITULO = "Atualização automática: fonte com falha"
API = f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}/issues"


def chama(url, dados=None):
    r = urllib.request.Request(url, data=json.dumps(dados).encode() if dados else None,
                               headers={"Authorization": "Bearer " + os.environ["GH_TOKEN"], "Accept": "application/vnd.github+json"})
    with urllib.request.urlopen(r, timeout=60) as f:
        return json.load(f)


corpo = open(sys.argv[1], encoding="utf-8").read()
aberta = next((i for i in chama(API + "?state=open&per_page=100") if i["title"] == TITULO and "pull_request" not in i), None)
if aberta:
    chama(f"{API}/{aberta['number']}/comments", {"body": corpo})
else:
    chama(API, {"title": TITULO, "body": corpo})
