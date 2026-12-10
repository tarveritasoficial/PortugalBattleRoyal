#!/usr/bin/env python3
"""Classifica os 308 municípios nos sete grupos geológicos.

Uso:
  python3 tools/build_geology.py                          # sem dados: tudo pendente
  python3 tools/build_geology.py --geology F.geojson --unit-field CAMPO --list-units
  python3 tools/build_geology.py --geology F.geojson [G.geojson ...]

Nenhuma unidade geológica é classificada por palavras-chave: cada uma tem de
constar de data/geology_lithology_mapping.json, com o grupo (ou null) e o motivo.
"""
import argparse
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

from pyproj import Transformer
from shapely import STRtree, make_valid, transform
from shapely.geometry import shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
GROUPS = {
    "granite": "Granitos", "limestone": "Calcários", "basalt": "Basaltos",
    "sand": "Areias", "gabbro": "Gabros", "schist": "Xistos", "syenite": "Sienitos",
}
# Limiares (percentagem da área do município).
MIN_DATA_COVERAGE = 50   # abaixo disto não se atribui recurso
GOOD_DATA_COVERAGE = 95
MIN_PREDOMINANT = 50
MIN_MARGIN = 10
MAX_UNCLASSIFIED = 20


def projector(sample_x, source_crs):
    """Projeção de áreas iguais (EPSG:3035)."""
    crs = source_crs or ("EPSG:3763" if abs(sample_x) > 180 else "OGC:CRS84")
    t = Transformer.from_crs(crs, "EPSG:3035", always_xy=True)
    return lambda g: make_valid(transform(g, t.transform, interleaved=False))


def load_features(path, source_crs=None):
    features = [f for f in json.loads(Path(path).read_text(encoding="utf-8"))["features"] if f.get("geometry")]
    if not features:
        return []
    geoms = [shape(f["geometry"]) for f in features]
    project = projector(geoms[0].bounds[0], source_crs)
    return [(f["properties"], project(g)) for f, g in zip(features, geoms)]


def load_geology(paths, unit_field, source_crs=None):
    out = []
    for path in paths:
        for props, geom in load_features(path, source_crs):
            if unit_field not in props:
                sys.exit(f"{path}: campo '{unit_field}' inexistente. Campos: {', '.join(props)}")
            unit = str(props[unit_field] or "").strip() or "(sem unidade)"
            out.append((unit, geom))
    return out


def classify(muni_geom, polygons, tree, mapping):
    """Devolve os campos geológicos de um município (geometrias já projetadas)."""
    by_unit = defaultdict(list)
    for i in (tree.query(muni_geom, predicate="intersects") if tree else []):
        unit, geom = polygons[i]
        part = muni_geom.intersection(geom)
        if part.area > 0:
            by_unit[unit].append(part)
    by_group, unit_area = defaultdict(list), {}
    for unit, parts in by_unit.items():
        merged = unary_union(parts)
        unit_area[unit] = merged.area
        by_group[(mapping.get(unit) or {}).get("group")].append(merged)
    pct = lambda area: round(100 * area / muni_geom.area, 2)
    covered = pct(unary_union([g for parts in by_group.values() for g in parts]).area) if by_group else 0
    areas = {k: pct(unary_union(v).area) for k, v in by_group.items()}
    unclassified = areas.pop(None, 0)
    ranked = sorted(areas.items(), key=lambda kv: (-kv[1], kv[0]))

    def top_unit(group):
        units = [u for u in unit_area if (mapping.get(u) or {}).get("group") == group]
        return max(units, key=lambda u: (unit_area[u], u), default=None)

    first = ranked[0] if ranked and covered >= MIN_DATA_COVERAGE else None
    second = ranked[1] if first and len(ranked) > 1 else None
    flags = []
    if covered == 0:
        flags.append("sem dados geológicos")
    elif covered < MIN_DATA_COVERAGE:
        flags.append("dados insuficientes")
    elif covered < GOOD_DATA_COVERAGE:
        flags.append("cobertura de dados incompleta")
    if covered and not ranked:
        flags.append("nenhuma unidade classificável")
    if first:
        if first[1] < MIN_PREDOMINANT:
            flags.append("sem grupo maioritário")
        if second and first[1] - second[1] < MIN_MARGIN:
            flags.append("dois grupos muito próximos")
    if unclassified > MAX_UNCLASSIFIED or (first and unclassified >= first[1]):
        flags.append("área relevante fora dos sete grupos")
    if not first:
        confidence = "pending"
    elif flags:
        confidence = "low"
    elif unclassified > 5:
        confidence = "medium"
    else:
        confidence = "high"
    return {
        "predominant_resource": first[0] if first else None,
        "secondary_resource": second[0] if second else None,
        "predominant_coverage": first[1] if first else None,
        "secondary_coverage": second[1] if second else None,
        "geological_unit": top_unit(first[0]) if first else None,
        "secondary_geological_unit": top_unit(second[0]) if second else None,
        "unclassified_coverage": unclassified if covered else None,
        "data_coverage": covered if covered else None,
        "source": "LNEG",
        "confidence": confidence,
        "review_required": confidence in ("pending", "low"),
        "review_reasons": flags,
    }


def load_mapping(path):
    cfg = json.loads(Path(path).read_text(encoding="utf-8"))
    for unit, entry in cfg["units"].items():
        if entry.get("group") not in (*GROUPS, None) or not entry.get("reason"):
            sys.exit(f"Mapeamento inválido para '{unit}': grupo desconhecido ou sem 'reason'.")
    return cfg


def apply_estimates(records, estimates):
    """Preenche, e marca como tal, os municípios sem classificação a partir do LNEG."""
    for r in records:
        e = estimates.get(r["municipality_id"])
        if r["predominant_resource"] or not e:
            continue
        r.update(predominant_resource=e["resource"], secondary_resource=e.get("secondary"),
                 source="Estimativa (sem dados LNEG)", confidence="estimated", review_required=True,
                 review_reasons=["estimativa por confirmar com o LNEG"] + ([e["note"]] if e.get("note") else []))


def write_outputs(records, sources, outdir):
    (outdir / "data").mkdir(parents=True, exist_ok=True)
    (outdir / "docs").mkdir(parents=True, exist_ok=True)
    counts = {g: sum(r["predominant_resource"] == g for r in records) for g in GROUPS}
    classified = sum(counts.values())
    estimated = sum(r["confidence"] == "estimated" for r in records)
    review = [r for r in records if r["review_required"]]
    db = {"groups": GROUPS, "geology_files": sources, "municipalities": records}
    (outdir / "data/geological_resources.json").write_text(
        json.dumps(db, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    with open(outdir / "docs/geological-resources-review.csv", "w", encoding="utf-8-sig", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(records[0]), lineterminator="\n")
        w.writeheader()
        for r in records:
            w.writerow({**r, "review_reasons": "; ".join(r["review_reasons"])})

    def cell(resource, coverage):
        if not resource:
            return "—"
        return GROUPS[resource] if coverage is None else f"{GROUPS[resource]} ({coverage:.1f}%)"

    md = ["# Revisão dos recursos geológicos", "",
          "> Gerado por `tools/build_geology.py`. Não editar à mão.", ""]
    if estimated:
        md += [f"**Atenção: {estimated} municípios têm uma ESTIMATIVA de conhecimento geral, não uma medição.** "
               "Não foram calculadas áreas nem unidades geológicas. Ver `data/geology_estimates.json`.", ""]
    md += ["## Resumo", "",
           f"- Municípios na base: {len(records)}",
           f"- Municípios com recurso atribuído: {classified} (estimados: {estimated}; medidos com LNEG: {classified - estimated})",
           f"- Municípios que requerem revisão manual: {len(review)}", "",
           "| Grupo | ID | Municípios |", "|---|---|---|"]
    md += [f"| {name} | `{g}` | {counts[g]} |" for g, name in GROUPS.items()]
    md += ["", "## Fonte e metodologia", "",
           "- Geologia: LNEG, Dados harmonizados da Carta Geológica de Portugal 1:200 000 (CC BY 4.0), "
           "via https://ogcapi.lneg.pt (continente).",
           "- Limites: `data/portugal-municipalities.geojson` (CAOP).",
           f"- Ficheiros usados nesta geração: {', '.join(sources) or 'nenhum'}.",
           "- Áreas calculadas em EPSG:3035 (áreas iguais); percentagens sobre a área do município.",
           "- Cada unidade geológica é atribuída a um grupo, ou deixada fora, em "
           "`data/geology_lithology_mapping.json`, com justificação. Unidades ausentes contam como não classificadas.",
           "- Areias: apenas depósitos arenosos não consolidados; arenitos consolidados não entram.",
           f"- Sem recurso atribuído se os dados cobrirem menos de {MIN_DATA_COVERAGE}% do município.",
           f"- Confiança baixa: cobertura de dados < {GOOD_DATA_COVERAGE}%, grupo predominante < {MIN_PREDOMINANT}%, "
           f"diferença para o segundo < {MIN_MARGIN} pontos, ou área não classificada > {MAX_UNCLASSIFIED}% "
           "(ou maior que o predominante).",
           "", "## Municípios", "",
           "| DICO | Município | Predominante | Secundário | Unidade original | Confiança | Motivos de revisão |",
           "|---|---|---|---|---|---|---|"]
    for r in records:
        md.append("| {} | {} | {} | {} | {} | {} | {} |".format(
            r["municipality_id"], r["municipality_name"],
            cell(r["predominant_resource"], r["predominant_coverage"]),
            cell(r["secondary_resource"], r["secondary_coverage"]),
            (r["geological_unit"] or "—").replace("|", "/"), r["confidence"],
            "; ".join(r["review_reasons"]) or "—"))
    (outdir / "docs/GEOLOGICAL_RESOURCES_REVIEW.md").write_text("\n".join(md) + "\n", encoding="utf-8")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--geology", nargs="*", default=[], help="GeoJSON do LNEG")
    ap.add_argument("--unit-field", help="propriedade que identifica a unidade geológica")
    ap.add_argument("--crs", help="CRS dos ficheiros de geologia, se não for CRS84 nem EPSG:3763")
    ap.add_argument("--list-units", action="store_true", help="lista as unidades por classificar")
    ap.add_argument("--municipalities", default=ROOT / "data/portugal-municipalities.geojson")
    ap.add_argument("--mapping", default=ROOT / "data/geology_lithology_mapping.json")
    ap.add_argument("--outdir", type=Path, default=ROOT)
    ap.add_argument("--estimates", default=ROOT / "data/geology_estimates.json",
                    help="estimativas para municípios sem dados ('' para não usar)")
    args = ap.parse_args(argv)

    cfg = load_mapping(args.mapping)
    unit_field = args.unit_field or cfg.get("unit_field")
    if args.geology and not unit_field:
        ap.error("indica --unit-field (ou 'unit_field' no mapeamento)")
    polygons = load_geology(args.geology, unit_field, args.crs) if args.geology else []

    if args.list_units:
        areas = defaultdict(float)
        for unit, geom in polygons:
            areas[unit] += geom.area
        w = csv.writer(sys.stdout, lineterminator="\n")
        w.writerow(["unit", "area_km2", "group"])
        for unit, area in sorted(areas.items(), key=lambda kv: -kv[1]):
            w.writerow([unit, round(area / 1e6, 1), (cfg["units"].get(unit) or {}).get("group") or ""])
        return

    tree = STRtree([g for _, g in polygons]) if polygons else None
    records = [
        {"municipality_id": props["DICO"], "municipality_name": props["Concelho"],
         **classify(geom, polygons, tree, cfg["units"])}
        for props, geom in load_features(args.municipalities)
    ]
    records.sort(key=lambda r: r["municipality_id"])
    if args.estimates:
        apply_estimates(records, json.loads(Path(args.estimates).read_text(encoding="utf-8"))["estimates"])
    write_outputs(records, [Path(p).name for p in args.geology], args.outdir)
    print(f"{len(records)} municípios; {sum(bool(r['predominant_resource']) for r in records)} classificados.")


if __name__ == "__main__":
    main()
