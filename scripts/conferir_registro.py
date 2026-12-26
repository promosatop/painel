"""Lista o que foi publicado no painel sem linha nova em dados/correcoes.csv.

Uso:  python scripts/conferir_registro.py [AAAA-MM-DD]     (padrão: últimos 8 dias)
Compara cada publicação no ramo main com o registro. Precisa do histórico do git (não serve clone raso).
Só aponta candidatos: quem lê decide se a mudança merece linha (ajuste interno ou de código não merece).
"""
import subprocess
import sys
from datetime import date, timedelta

REGISTRO = "dados/correcoes.csv"
CONTEUDO = ("index.html", "js/", "dados/", "css/", "assets/", "documentos/")
# têm atualização própria e não pedem linha no registro
FORA = (REGISTRO, "dados/noticias.json", "dados/instagram.json", "assets/instagram/", "dados/atualizacoes.csv", "dados/tendencias_indicadores.csv")
AUTOMATICO = "Atualização automática de dados"


def git(*args):
    return subprocess.run(["git", "-c", "core.quotepath=off", *args], capture_output=True, text=True, check=True).stdout


def sem_registro(desde, ramo="HEAD"):
    """[(commit, data, título, arquivos)] das publicações de conteúdo que não mexeram no registro."""
    faltam = []
    for linha in git("log", "--first-parent", f"--since={desde} 00:00", "--format=%h%x09%cs%x09%s%x09%b%x00", ramo).split("\0"):
        if not linha.strip():
            continue
        commit, dia, titulo, corpo = (linha.strip("\n") + "\t").split("\t", 3)
        if titulo.startswith(AUTOMATICO):
            continue
        arquivos = git("diff", "--name-only", f"{commit}^1", commit).splitlines()
        mudou = [a for a in arquivos if a.startswith(CONTEUDO) and not a.startswith(FORA)]
        if mudou and REGISTRO not in arquivos:
            if titulo.startswith("Merge pull request"):
                titulo = titulo.split(" from ")[0].replace("Merge pull request", "PR") + ": " + (corpo.strip().splitlines() or [""])[0]
            faltam.append((commit, dia, titulo, mudou))
    return faltam


if __name__ == "__main__":
    desde = sys.argv[1] if len(sys.argv) > 1 else (date.today() - timedelta(days=8)).isoformat()
    lista = sem_registro(desde)
    print(f"{len(lista)} publicação(ões) desde {desde} sem linha no registro de correções.")
    for commit, dia, titulo, arquivos in lista:
        print(f"- {dia} {commit} {titulo}\n    {', '.join(arquivos[:8])}{' ...' if len(arquivos) > 8 else ''}")
