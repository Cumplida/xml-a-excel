"""Comprueba que un Excel de xml-a-excel cuadra con los XML de los que salió, con un lector independiente.

    python3 pruebas/cuadrar.py libro.xlsx carpeta-o-zip [más carpetas o zip...]

Lee los XML con xml.etree (no con cfdi-lector) y el .xlsx con zipfile, y compara: número de CFDI (UUID únicos), de
conceptos, de documentos pagados y de recibos de nómina; y las sumas de subtotal, IVA trasladado, ISR retenido de
nómina y total. Imprime PASS o FAIL por renglón y sale con 1 si algo no cuadra. Sólo biblioteca estándar.
"""

from __future__ import annotations

import pathlib
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from decimal import Decimal

M = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"


def local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def xml_de(fuentes: list[str]):
    for f in fuentes:
        p = pathlib.Path(f)
        if p.is_dir():
            for x in sorted(p.rglob("*")):
                if x.suffix.lower() == ".xml":
                    yield x.name, x.read_bytes()
        elif p.suffix.lower() == ".zip":
            with zipfile.ZipFile(p) as z:
                for n in z.namelist():
                    if n.lower().endswith(".xml"):
                        yield n, z.read(n)
        else:
            yield p.name, p.read_bytes()


def esperado(fuentes: list[str]) -> dict:
    vistos = set()
    e = {"cfdi": 0, "conceptos": 0, "documentos": 0, "nominas": 0, "subtotal": Decimal(0), "iva": Decimal(0), "total": Decimal(0), "isr_nomina": Decimal(0)}
    for _, b in xml_de(fuentes):
        try:
            raiz = ET.fromstring(b)
        except ET.ParseError:
            continue
        if local(raiz.tag) != "Comprobante":
            continue
        uuid = None
        for el in raiz.iter():
            if local(el.tag) == "TimbreFiscalDigital":
                uuid = (el.get("UUID") or "").upper()
        if uuid in vistos:
            continue
        vistos.add(uuid)
        e["cfdi"] += 1
        e["subtotal"] += Decimal(raiz.get("SubTotal", "0"))
        e["total"] += Decimal(raiz.get("Total", "0"))
        for hijo in raiz:
            if local(hijo.tag) == "Conceptos":
                e["conceptos"] += sum(1 for k in hijo if local(k.tag) == "Concepto")
            if local(hijo.tag) == "Impuestos":
                for t in hijo.iter():
                    if local(t.tag) == "Traslado" and t.get("Impuesto") == "002" and t.get("Importe"):
                        e["iva"] += Decimal(t.get("Importe"))
        for el in raiz.iter():
            n = local(el.tag)
            if n == "DoctoRelacionado":
                e["documentos"] += 1
            if n == "Nomina":
                e["nominas"] += 1
            if n == "Deduccion" and el.get("TipoDeduccion") == "002":
                e["isr_nomina"] += Decimal(el.get("Importe", "0"))
    return e


def libro(ruta: str) -> dict[str, list[list]]:
    with zipfile.ZipFile(ruta) as z:
        cadenas = []
        if "xl/sharedStrings.xml" in z.namelist():
            for si in ET.fromstring(z.read("xl/sharedStrings.xml")).iter(M + "si"):
                cadenas.append("".join(t.text or "" for t in si.iter(M + "t")))
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        destino = {r.get("Id"): r.get("Target") for r in rels}
        hojas = {}
        for s in wb.iter(M + "sheet"):
            xml = ET.fromstring(z.read("xl/" + destino[s.get(R + "id")]))
            filas = []
            for row in xml.iter(M + "row"):
                fila = {}
                for c in row.iter(M + "c"):
                    col = re.match(r"[A-Z]+", c.get("r")).group(0)
                    v = c.find(M + "v")
                    if v is None:
                        continue
                    fila[col] = cadenas[int(v.text)] if c.get("t") == "s" else Decimal(v.text)
                filas.append(fila)
            hojas[s.get("name")] = filas
        return hojas


def columna(hoja: list[dict], titulo: str) -> list:
    cab = hoja[0]
    col = next((k for k, v in cab.items() if v == titulo), None)
    if col is None:
        raise SystemExit(f"No está la columna «{titulo}»")
    return [f.get(col) for f in hoja[1:]]


def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    h = libro(sys.argv[1])
    e = esperado(sys.argv[2:])
    comp = [n for n in ("Comprobantes", "Emitidos", "Recibidos", "De terceros") if n in h]
    filas = [f for n in comp for f in h[n][1:]]
    hoja_c = [h[comp[0]][0]] + filas
    suma = lambda titulo: sum((v for v in columna(hoja_c, titulo) if isinstance(v, Decimal)), Decimal(0))
    pruebas = [
        ("CFDI (filas de comprobantes)", e["cfdi"], len(filas)),
        ("Conceptos (filas)", e["conceptos"], len(h["Conceptos"]) - 1),
        ("Documentos pagados (filas de Pagos)", e["documentos"], len(h["Pagos"]) - 1),
        ("Recibos de nómina (filas)", e["nominas"], len(h["Nómina"]) - 1),
        ("Suma de subtotal", e["subtotal"], suma("Subtotal")),
        ("Suma de IVA trasladado", e["iva"], suma("IVA trasladado total")),
        ("Suma de total", e["total"], suma("Total")),
        ("ISR retenido en nómina", e["isr_nomina"], sum((v for v in columna(h["Nómina"], "ISR retenido") if isinstance(v, Decimal)), Decimal(0))),
    ]
    mal = 0
    for nombre, a, b in pruebas:
        ok = abs(Decimal(a) - Decimal(b)) < Decimal("0.005")
        mal += not ok
        print(f"{'PASS' if ok else 'FAIL'}  {nombre}: XML {a} · Excel {b}")
    print("Hojas:", ", ".join(f"{n} ({len(f) - 1})" for n, f in h.items()))
    return 1 if mal else 0


if __name__ == "__main__":
    sys.exit(main())
