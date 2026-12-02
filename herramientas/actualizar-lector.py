"""Copia cfdi-lector a la página, en una versión fija, y deja constancia de cuál y con qué huella.

    python3 herramientas/actualizar-lector.py v0.1.0           descarga esa etiqueta de github.com/Cumplida/cfdi-lector
    python3 herramientas/actualizar-lector.py v0.1.0 --desde ../cfdi-lector/js/src/index.js   copia un archivo local
    python3 herramientas/actualizar-lector.py --revisar        la copia coincide con su huella (lo usa el CI)
    python3 herramientas/actualizar-lector.py --revisar --remoto   y con el archivo de la etiqueta en GitHub

La página carga docs/lib/cfdi-lector.js; docs/lib/LECTOR.json dice de qué etiqueta salió y su SHA-256.
"""

import hashlib
import json
import pathlib
import sys
import urllib.request

RAIZ = pathlib.Path(__file__).resolve().parent.parent
COPIA = RAIZ / "docs/lib/cfdi-lector.js"
FICHA = RAIZ / "docs/lib/LECTOR.json"
URL = "https://raw.githubusercontent.com/Cumplida/cfdi-lector/{etiqueta}/js/src/index.js"


def huella(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def main() -> int:
    args = sys.argv[1:]
    if "--revisar" in args:
        ficha = json.loads(FICHA.read_text(encoding="utf-8"))
        local = huella(COPIA.read_bytes())
        if local != ficha["sha256"]:
            print(f"docs/lib/cfdi-lector.js no coincide con LECTOR.json ({local} contra {ficha['sha256']})")
            return 1
        if "--remoto" in args:
            with urllib.request.urlopen(ficha["origen"], timeout=30) as r:
                remoto = huella(r.read())
            if remoto != local:
                print(f"La copia no es la de {ficha['origen']} ({local} contra {remoto})")
                return 1
        print(f"cfdi-lector {ficha['version']} · sha256 {local} · OK")
        return 0
    if not args or args[0].startswith("--"):
        print(__doc__)
        return 2
    etiqueta = args[0]
    origen = URL.format(etiqueta=etiqueta)
    if "--desde" in args:
        contenido = pathlib.Path(args[args.index("--desde") + 1]).read_bytes()
    else:
        with urllib.request.urlopen(origen, timeout=30) as r:
            contenido = r.read()
    COPIA.parent.mkdir(parents=True, exist_ok=True)
    COPIA.write_bytes(contenido)
    ficha = {"version": etiqueta.lstrip("v"), "etiqueta": etiqueta, "origen": origen, "sha256": huella(contenido)}
    FICHA.write_text(json.dumps(ficha, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"cfdi-lector {etiqueta} copiado · sha256 {ficha['sha256']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
