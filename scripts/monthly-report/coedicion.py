"""
El Corredor v2 — la co-edición: una consignataria co-edita la edición del mes.

QUÉ AGREGA (y nada más)
· En la tapa, la marca de la firma como «co-edición con».
· Una página propia, identificada como «Espacio de [firma]», armada con la MISMA
  metodología que el resto del informe: su posición por categoría en el MAG en el
  mes, su precio promedio contra el de las demás firmas y dónde cayeron sus lotes
  dentro de la Banda Consignatarias vigente en la rueda de cada lote.
Los datos y el ranking del resto del informe salen igual que sin co-editora. Sin
configuración, el PDF sale byte por byte igual que antes (test_coedicion lo prueba).

LA CONFIGURACIÓN NO VA AL REPO (el repo es público)
Vive en `scripts/monthly-report/coeditora.json` (gitignorado) o en el archivo que
diga la variable `EL_CORREDOR_COEDITORA`. El ejemplo commiteado
(`coeditora.example.json`) es una firma FICTICIA. Formato:

    {
      "slug": "hacienda-ejemplo",          # [a-z0-9-], 1 a 40, sin guion en las puntas
      "nombre": "Hacienda Ejemplo SA",     # como va impreso; hasta 80 caracteres
      "mag_id": 123,                       # mag_consignatarias.mag_id; null = sin página propia
      "logo": "coeditora/logo.svg",        # relativo a esta carpeta o absoluto; svg/png/jpg/webp, ≤ 500 KB; opcional
      "ediciones": ["2026-12", "2027-01", "2027-02"]   # los meses que co-edita; fuera de ellos no aparece
    }

El slug es el mismo del enlace de alta (`/el-corredor?co=<slug>` → source
`el-corredor-co-<slug>`, ver src/lib/el-corredor-coedicion.ts): así se miden las
altas que trae la firma. Un archivo mal armado rompe la corrida a propósito: una
co-edición vendida no sale sin la marca por un error de tipeo.
"""

from __future__ import annotations

import base64
import json
import os
import re
from dataclasses import dataclass, field
from datetime import date
from math import sqrt
from pathlib import Path

import datos as D

AQUI = Path(__file__).resolve().parent
CONFIG = AQUI / "coeditora.json"

#: El mismo patrón que SLUG_COEDITORA en src/lib/el-corredor-coedicion.ts.
SLUG = re.compile(r"^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$")
LOGO_TIPOS = {".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
              ".webp": "image/webp"}
LOGO_MAX = 500_000

#: Las seis categorías de la Banda (vr-bandas.json). Las demás (muertos, caídos) no
#: tienen banda y no se rankean: la página cubre lo mismo que la Banda del informe.
CATEGORIAS = ("NOVILLO", "NOVILLITO", "VAQUILLONA", "VACA", "TORO", "MEJ")

#: Los mismos umbrales que src/lib/reports/benchmark.ts: con menos lotes el promedio es ruido.
MIN_LOTES_FIRMA = 15
MIN_LOTES_OTRAS = 50
#: Distancia máxima entre la rueda del lote y el punto de la Banda (resultado-vs-mercado.ts).
TOLERANCIA_BANDA_DIAS = 7

TRAMOS = ("debajo", "baja", "alta", "arriba")

#: Una rueda con lotes que suman menos de esta parte de las cabezas que informó el MAG
#: se cuenta como carga parcial (el 18/11/2026: 1 cabeza en la base, 3.985 en el MAG).
CARGA_PARCIAL = 0.10


@dataclass
class Coeditora:
    slug: str
    nombre: str
    mag_id: int | None = None
    logo: str | None = None          # data URI, listo para el <img>
    ediciones: list[str] = field(default_factory=list)


def _logo_data_uri(ruta: str) -> str:
    p = Path(ruta)
    p = p if p.is_absolute() else AQUI / p
    tipo = LOGO_TIPOS.get(p.suffix.lower())
    if not tipo:
        raise ValueError(f"coeditora: el logo tiene que ser {', '.join(LOGO_TIPOS)} ({p.name})")
    if not p.exists():
        raise ValueError(f"coeditora: no está el logo {p}")
    datos = p.read_bytes()
    if len(datos) > LOGO_MAX:
        raise ValueError(f"coeditora: el logo pesa {len(datos):,} bytes (tope {LOGO_MAX:,})")
    return f"data:{tipo};base64,{base64.b64encode(datos).decode('ascii')}"


def validar(a: dict) -> Coeditora:
    """El JSON de la co-editora, validado. Cualquier campo raro es un ValueError."""
    slug = a.get("slug")
    if not isinstance(slug, str) or not SLUG.match(slug):
        raise ValueError(f"coeditora: slug inválido {slug!r} (solo [a-z0-9-], 1 a 40, sin guion en las puntas)")
    nombre = (a.get("nombre") or "").strip() if isinstance(a.get("nombre"), str) else ""
    if not nombre or len(nombre) > 80:
        raise ValueError("coeditora: falta el nombre o pasa de 80 caracteres")
    mag_id = a.get("mag_id")
    if mag_id is not None and (not isinstance(mag_id, int) or isinstance(mag_id, bool) or mag_id <= 0):
        raise ValueError(f"coeditora: mag_id tiene que ser un entero positivo o null ({mag_id!r})")
    ediciones = a.get("ediciones") or []
    if not isinstance(ediciones, list) or not ediciones or not all(
            isinstance(e, str) and re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", e) for e in ediciones):
        raise ValueError("coeditora: «ediciones» es la lista de meses AAAA-MM que co-edita (al menos uno)")
    logo = _logo_data_uri(a["logo"]) if a.get("logo") else None
    return Coeditora(slug=slug, nombre=nombre, mag_id=mag_id, logo=logo, ediciones=list(ediciones))


def cargar_coeditora(ym: str, ruta: str | Path | None = None) -> Coeditora | None:
    """
    La co-editora de la edición `ym`, o None. None si no hay archivo (el caso normal)
    o si la firma no co-edita ese mes: la exclusividad es por edición.
    """
    ruta = Path(ruta or os.environ.get("EL_CORREDOR_COEDITORA") or CONFIG)
    if not ruta.exists():
        return None
    co = validar(json.loads(ruta.read_text(encoding="utf-8")))
    return co if ym in co.ediciones else None


# ─── los datos de la página ────────────────────────────────────────────────────

def lotes_mes(m: D.Mes) -> list[dict]:
    """Todos los lotes del mes en el MAG, de todas las firmas: la referencia es el resto."""
    return D.sb("mag_consignataria_sales_lots",
                select="id,date,mag_consignataria_id,category,head_count,price",
                **{"and": f"(date.gte.{m.desde},date.lte.{m.hasta})"}, order="id.asc")


def ruedas_mag(m: D.Mes) -> dict[str, int]:
    """
    Las ruedas del mes según el MAG (`mag_inmag_history`, con o sin índice) y las
    cabezas que informó en cada una. Es la vara de la cobertura: una rueda que el MAG
    informó y que no tiene lotes en la base no se puede medir por firma.
    """
    filas = D.sb("mag_inmag_history", select="date,head_count",
                 **{"and": f"(date.gte.{m.desde},date.lte.{m.hasta})"}, order="date.asc")
    return {str(f["date"])[:10]: int(f["head_count"]) for f in filas if (f.get("head_count") or 0) > 0}


def _media(xs: list[float]) -> float:
    return sum(xs) / len(xs)


def _error_estandar(xs: list[float]) -> float:
    if len(xs) < 2:
        return float("inf")
    m = _media(xs)
    return sqrt(sum((x - m) ** 2 for x in xs) / (len(xs) - 1) / len(xs))


def _banda_de(puntos: list[dict], dia: str) -> dict | None:
    """El último punto de la Banda en o antes de la rueda, a no más de 7 días."""
    previos = [q for q in puntos if str(q["fecha"])[:10] <= dia]
    if not previos:
        return None
    q = previos[-1]
    dist = (date.fromisoformat(dia) - date.fromisoformat(str(q["fecha"])[:10])).days
    return q if dist <= TOLERANCIA_BANDA_DIAS and q.get("mediana") is not None else None


def tramo(precio: float, b: dict) -> str:
    """En qué parte de la Banda cae un precio: debajo del P10, P10–mediana, mediana–P90 o arriba del P90."""
    if precio < b["p10"]:
        return "debajo"
    if precio < b["mediana"]:
        return "baja"
    return "alta" if precio <= b["p90"] else "arriba"


def resumen_firma(lotes: list[dict], mag_id: int, bandas: list[dict], ruedas: dict[str, int]) -> dict:
    """
    Lo que imprime la página de la firma. Funciones puras sobre las filas, para que
    el test las pruebe sin red.
      · `lotes`: filas de mag_consignataria_sales_lots del mes (todas las firmas).
      · `bandas`: x.bandas_hist.puntos (P10, mediana y P90 por categoría y fecha,
        ya cortados en la fecha de la Banda del informe).
      · `ruedas`: {fecha: cabezas que informó el MAG} (ruedas_mag).
    """
    validos = [f for f in lotes if str(f.get("category") or "").upper() in CATEGORIAS and (f.get("price") or 0) > 0]
    propios = [f for f in validos if f.get("mag_consignataria_id") == mag_id]

    posicion, precio = [], []
    for cat in CATEGORIAS:
        de_cat = [f for f in validos if str(f["category"]).upper() == cat]
        cab: dict[int, int] = {}
        for f in de_cat:
            cab[f["mag_consignataria_id"]] = cab.get(f["mag_consignataria_id"], 0) + (f.get("head_count") or 0)
        mios = [f for f in de_cat if f["mag_consignataria_id"] == mag_id]
        if not mios:
            continue
        orden = sorted(cab.values(), reverse=True)
        total = sum(orden)
        # Empate en cabezas: el mismo puesto para las dos (el primero libre).
        puesto = 1 + sum(1 for v in orden if v > cab[mag_id])
        posicion.append({"categoria": cat, "cabezas": cab[mag_id], "lotes": len(mios), "puesto": puesto,
                         "firmas": len(cab), "share": 100 * cab[mag_id] / total if total else 0.0})
        pm = [float(f["price"]) for f in mios]
        po = [float(f["price"]) for f in de_cat if f["mag_consignataria_id"] != mag_id]
        fila = {"categoria": cat, "lotes": len(pm), "lotes_otras": len(po), "precio": _media(pm),
                "precio_otras": _media(po) if po else None, "diff": None, "significativa": False, "comparable": False}
        if len(pm) >= MIN_LOTES_FIRMA and len(po) >= MIN_LOTES_OTRAS:
            fila["comparable"] = True
            fila["diff"] = 100 * (fila["precio"] - fila["precio_otras"]) / fila["precio_otras"]
            # Dos errores estándar ≈ 95 %: la misma vara que benchmark.ts.
            fila["significativa"] = abs(fila["precio"] - fila["precio_otras"]) > 2 * _error_estandar(pm)
        precio.append(fila)

    por_cat_banda = {b["categoria"]: b["puntos"] for b in bandas}
    banda: dict[str, dict] = {}
    for f in propios:
        cat = str(f["category"]).upper()
        b = _banda_de(por_cat_banda.get(cat, []), str(f["date"])[:10])
        fila = banda.setdefault(cat, {"categoria": cat, **{t: 0 for t in TRAMOS}, "sin_banda": 0, "lotes": 0})
        fila["lotes"] += 1
        fila[tramo(float(f["price"]), b) if b else "sin_banda"] += 1
    total_banda = {t: sum(v[t] for v in banda.values()) for t in (*TRAMOS, "sin_banda", "lotes")}

    cab_base: dict[str, int] = {}
    for f in lotes:
        d = str(f["date"])[:10]
        cab_base[d] = cab_base.get(d, 0) + (f.get("head_count") or 0)
    del_mes = sorted(ruedas)
    sin_lotes = [d for d in del_mes if not cab_base.get(d)]
    parciales = [{"fecha": d, "cabezas_base": cab_base[d], "cabezas_mag": ruedas[d]} for d in del_mes
                 if cab_base.get(d) and cab_base[d] < CARGA_PARCIAL * ruedas[d]]
    dias_firma = sorted({str(f["date"])[:10] for f in propios})
    return {
        "lotes": len(propios), "cabezas": sum(f.get("head_count") or 0 for f in propios),
        "desde": dias_firma[0] if dias_firma else None, "hasta": dias_firma[-1] if dias_firma else None,
        "ruedas_firma": dias_firma, "ruedas_mes": del_mes, "ruedas_sin_lotes": sin_lotes, "ruedas_parciales": parciales,
        "lotes_mercado": len(validos), "ultimo_lote_mercado": max((str(f["date"])[:10] for f in validos), default=None),
        "posicion": posicion, "precio": precio,
        "banda": [banda[c] for c in CATEGORIAS if c in banda], "banda_total": total_banda,
        "cobertura_baja": bool(sin_lotes or parciales) or len(propios) < MIN_LOTES_FIRMA,
    }
