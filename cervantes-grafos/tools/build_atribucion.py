"""Genera public/atribucion/datos.js para la actividad «¿Quién ha sido?» (atribución, Semana de la Ciencia).

Lee los resultados del artículo B (sin API, sin tocar el repositorio del pipeline):
  - eval/attribution/aptmmf/graph_export.json   informes etiquetados con técnicas, IOCs y software
  - eval/attribution/software/software_by_doc.json  nombres y menciones del software
  - paper/attribution/generated/numbers.json  cifras del artículo que cita la conclusión
Entrena una regresión logística pequeña (6 grupos, rasgos binarios: técnicas, software, dominios y CVE, como la
configuración T+I+S del artículo) con los informes hasta 2023; sus pesos son los «puntos por pista» del nivel
«Contra la máquina». Uso:  python3 tools/build_atribucion.py   (python3 con numpy y scikit-learn)
"""
import base64
import collections as C
import json
import sys
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score

HERE = Path(__file__).resolve().parent
PIPE = Path("/Users/enrique/Documents/Investigacion/2026_cti-ttp-pipeline/cti-ttp-pipeline")
OUT = HERE.parent / "public/atribucion/datos.js"
TECH_ES = json.loads((HERE / "tecnicas_es.json").read_text(encoding="utf-8"))

GROUPS = [  # id, nombre en los datos, código corto, país, alias, objetivo
    ("APT28", "APT28", "28", "Rusia", "Fancy Bear · Sofacy · Forest Blizzard",
     "Espionaje político y militar: gobiernos, ejércitos, partidos y medios. Se atribuye a la unidad 26165 del GRU."),
    ("SW", "Sandworm Team", "SW", "Rusia", "Voodoo Bear · APT44 · Seashell Blizzard",
     "Sabotaje: apagones en Ucrania (2015, 2016, 2022) y NotPetya (2017). Se atribuye a la unidad 74455 del GRU."),
    ("LZ", "Lazarus Group", "LZ", "Corea del Norte", "Hidden Cobra · Diamond Sleet",
     "Robar dinero (bancos, criptomonedas) para el régimen y espiar a la industria de defensa. WannaCry (2017)."),
    ("KS", "Kimsuky", "KS", "Corea del Norte", "Velvet Chollima · APT43 · Emerald Sleet",
     "Espiar a expertos, diplomáticos y periodistas que trabajan sobre Corea, sobre todo con correos trampa."),
    ("41", "APT41", "41", "China", "Wicked Panda · Double Dragon · Brass Typhoon",
     "Espionaje para el Estado y, en paralelo, cibercrimen por su cuenta (por ejemplo, empresas de videojuegos)."),
    ("MW", "MuddyWater", "MW", "Irán", "Static Kitten · Seedworm · Mango Sandstorm",
     "Espionaje en Oriente Medio, Turquía y Asia central. Se atribuye al Ministerio de Inteligencia iraní (MOIS)."),
]
NAME2ID = {g[1]: g[0] for g in GROUPS}

# Papel de cada informe en el juego (prefijo de sha256). Fijado a mano tras explorar los enlaces entre informes.
ARCHIVO = """693864a6 58dba1b5 99cfccce 36d94ec9 5881dc5c 31cdf1c9 11950f29 ba411ca4 60e125a5 4d14327b 4c38f21e 3595b468
a5ebc726 606dafda b613b94e c65cbe09 3e5d3af4 4d9345f8 67b13f56 e1a8a386 55e67470 173e07b2 9433f380""".split()
DESCONOCIDO = "3e5bffac 87fe5496 778003e9 713f1965 422b1917 c7639aa2 d5abc334 9fab3595 c0381dd4 570aa956".split()
FUTURO = "0799570c aa6ea744 1cf5e424 807adcc3 f5c795a2 07634d17 245d4052 313dc85f".split()
DETECTIVE = "77034529 84abaf8d c1d57bbd".split()

# Títulos en lenguaje sencillo (el original va en la ficha como fuente).
TITULOS = {
    "693864a6": "Nuevas versiones del troyano Zebrocy", "58dba1b5": "Ataques en paralelo contra ministerios",
    "99cfccce": "Zebrocy, reescrito en varios lenguajes", "36d94ec9": "Campaña de correos trampa a gobiernos europeos",
    "3e5bffac": "Un programa espía nuevo, paso a paso", "5881dc5c": "Informe del CERT francés sobre una campaña",
    "87fe5496": "Ataque a los servidores de correo del Gobierno ucraniano",
    "0799570c": "Ataques por fuerza bruta contra objetivos de alto valor",
    "aa6ea744": "Resumen del arsenal de un grupo durante 15 años",
    "00f36d62": "Una puerta trasera escondida en un servidor web",
    "31cdf1c9": "Cyclops Blink, un malware que infecta cortafuegos", "713f1965": "Análisis técnico de Cyclops Blink",
    "11950f29": "Intento de apagón en Ucrania (abril de 2022)", "778003e9": "Industroyer2: el malware del intento de apagón",
    "ba411ca4": "GreyEnergy, espionaje a empresas de energía", "60e125a5": "El ataque a los Juegos Olímpicos de invierno sigue vivo",
    "1cf5e424": "Retrato de un grupo de sabotaje",
    "77034529": "Ataques recientes contra el sector energético",
    "c1d57bbd": "Kapeka, una puerta trasera nunca vista",
    "4d14327b": "Una aplicación falsa para robar criptomonedas", "c7639aa2": "La aplicación falsa vuelve, dos años después",
    "4c38f21e": "Operación contra la industria nuclear y de defensa", "95a197c9": "Operación contra la industria nuclear (2)",
    "3595b468": "Ofertas de trabajo falsas con un juego de móvil", "422b1917": "Ataques con dominios que imitan a Naver",
    "a5ebc726": "ThreatNeedle: ataque a la industria de defensa", "606dafda": "«Trabajo de tus sueños»: ofertas de empleo falsas",
    "84abaf8d": "Las líneas borrosas de la atribución", "f5c795a2": "Entrevistas de trabajo falsas a programadores",
    "b613b94e": "AppleSeed, una puerta trasera contra Corea del Sur", "6d45b5b3": "AppleSeed y PebbleDash",
    "c65cbe09": "Aviso conjunto de Alemania y Corea del Sur", "d5abc334": "Operación «acosador encubierto»",
    "3e5d3af4": "Operación «gatito»: correos trampa", "807adcc3": "Correos trampa y nuevas cargas",
    "4d9345f8": "Un grupo que hace espionaje y cibercrimen", "9fab3595": "LOWKEY, la puerta trasera que busca un disco concreto",
    "67b13f56": "Ataques a gobiernos de estados de EE. UU.", "e1a8a386": "KEYPLUG, espionaje a muchos sectores",
    "07634d17": "DodgeBox, un cargador nuevo", "245d4052": "MoonWalk, una puerta trasera que usa Google Drive",
    "55e67470": "Correos trampa con documentos de Office", "c0381dd4": "Campañas en Oriente Medio y Asia central",
    "173e07b2": "Aviso de EE. UU. y Reino Unido sobre espionaje", "570aa956": "Un malware que se controla por Telegram",
    "9433f380": "Operación Quicksand contra empresas israelíes", "313dc85f": "BugSleep, una puerta trasera nueva",
}

# Textos del nivel «Contra la máquina»: qué pasó de verdad.
DETECTIVE_TXT = {
    "77034529": "Era Sandworm. El malware ya conocido del grupo (Industroyer2, Cyclops Blink) decide el caso.",
    "84abaf8d": "La etiqueta dice Lazarus, pero el informe trata del solapamiento entre grupos norcoreanos y menciona "
                "herramientas de Kimsuky (AppleSeed, BabyShark), así que los propios analistas dudan.",
    "c1d57bbd": "Era Sandworm, con una herramienta nueva (Kapeka). El informe nombra malware antiguo del grupo "
                "(BlackEnergy) solo para compararlo, y eso pesa poco; las técnicas, que usa casi todo el mundo, empujan "
                "hacia Lazarus. Los analistas lo atribuyeron por otras vías: "
                "víctimas, contexto y solapamientos con operaciones anteriores.",
}


def load(p):
    return json.loads((PIPE / p).read_text(encoding="utf-8"))


def defang(s):
    return s.replace(".", "[.]")


def main():
    exp = load("eval/attribution/aptmmf/graph_export.json")
    TECH_EN = {k: v["name"] for k, v in exp["techniques"].items()}
    SW = load("eval/attribution/software/software_by_doc.json")["docs"]
    NUM = load("paper/attribution/generated/numbers.json")
    reps = [r for r in exp["reports"] if r["actor"] in NAME2ID and r["year"]]
    by8 = {r["sha256"][:8]: r for r in reps}
    swname, swcls = {}, {}
    for doc in SW.values():
        for k, v in doc.items():
            swname[k] = v["name"]
            swcls[k] = v["class"]

    def sw_of(r):  # software sin utilidades, ordenado por menciones
        doc = SW.get(r["sha256"], {})
        return sorted((s for s in r["software"]), key=lambda s: -doc.get(s, {}).get("mentions", 0))

    # ---- modelo: rasgos binarios T + S + D + C, entrenado con año <= 2023 (todos los informes de los 6 grupos)
    def feats(r):
        return ({"T:" + t for t in r["techniques"]} | {"S:" + s for s in r["software"]}
                | {"D:" + x for x in r["domain"]} | {"C:" + x for x in r["cve"]})
    tr = [r for r in reps if int(r["year"]) <= 2023]
    te = [r for r in reps if int(r["year"]) >= 2024]
    df = C.Counter(f for r in tr for f in feats(r))
    voc = sorted(f for f, c in df.items() if c >= 2 or f[0] in "TS")
    ix = {f: i for i, f in enumerate(voc)}
    ids = [g[0] for g in GROUPS]

    def X(rs):
        M = np.zeros((len(rs), len(voc)))
        for i, r in enumerate(rs):
            for f in feats(r):
                if f in ix:
                    M[i, ix[f]] = 1
        return M
    y = np.array([ids.index(NAME2ID[r["actor"]]) for r in tr])
    yt = np.array([ids.index(NAME2ID[r["actor"]]) for r in te])
    cv = {c: cross_val_score(LogisticRegression(C=c, max_iter=5000), X(tr), y,
                             cv=StratifiedKFold(3, shuffle=True, random_state=0)).mean() for c in (0.3, 1, 3, 10)}
    Cbest = max(cv, key=cv.get)
    m = LogisticRegression(C=Cbest, max_iter=5000).fit(X(tr), y)
    acc_future = float((m.predict(X(te)) == yt).mean())
    maj_future = float((yt == np.bincount(y).argmax()).mean())
    print(f"modelo: C={Cbest} (cv {cv[Cbest]:.2f}), {len(tr)} informes <=2023, acierto en {len(te)} de 2024-2026: "
          f"{acc_future:.2f} (mayoritaria {maj_future:.2f})")

    # ---- fichas
    roles = {**{s: "archivo" for s in ARCHIVO}, **{s: "desconocido" for s in DESCONOCIDO},
             **{s: "futuro" for s in FUTURO}, **{s: "detective" for s in DETECTIVE}}
    board = [s for s in roles if roles[s] != "detective"]
    # pistas compartidas entre fichas del tablero (las que dibujan aristas)
    def clues(r):
        out = [("sw", s) for s in sw_of(r)] + [("dom", x) for x in r["domain"]] + [("ip", x) for x in r["ip"]] \
            + [("hash", x) for x in r["malware"]] + [("cve", x) for x in r["cve"]] + [("tec", t) for t in r["techniques"]]
        return out
    occ = C.defaultdict(set)
    for s in board:
        for k in clues(by8[s]):
            occ[k].add(s)
    tec_df = C.Counter(t for r in reps for t in r["techniques"])

    def label(k):
        t, v = k
        if t == "sw":
            return swname.get(v, v)
        if t == "dom":
            return defang(v)
        if t == "ip":
            return defang(v)
        if t == "hash":
            return v[:10] + "…"
        if t == "cve":
            return v
        return TECH_ES.get(v) or TECH_EN.get(v, v)

    missing = set()
    incidents, nodes = [], {}
    LIMIT = {"sw": 6, "dom": 4, "ip": 3, "hash": 3, "cve": 3, "tec": 5}
    for s, role in roles.items():
        r = by8[s]
        cl = clues(r)
        for t in r["techniques"]:
            if t not in TECH_ES:
                missing.add(t)
        shown = []
        for typ in ("sw", "dom", "ip", "hash", "cve", "tec"):
            ks = [k for k in cl if k[0] == typ]
            if typ == "tec":
                ks.sort(key=lambda k: tec_df[k[1]])  # las más raras primero
            else:
                ks.sort(key=lambda k: -len(occ.get(k, ())))  # las compartidas primero
            shown += [{"t": typ, "id": f"{typ}:{k[1]}", "l": label(k), "more": 0,
                       **({"pub": 1} if typ == "sw" and swcls.get(k[1]) == "herramienta" else {})} for k in ks[:LIMIT[typ]]]
            if len(ks) > LIMIT[typ]:
                shown.append({"t": typ, "id": None, "l": f"+{len(ks) - LIMIT[typ]}", "more": len(ks) - LIMIT[typ]})
        for k in cl:
            if role != "detective" and len(occ[k]) >= 2:
                nodes[f"{k[0]}:{k[1]}"] = {"t": k[0], "l": label(k),
                                           **({"pub": 1} if k[0] == "sw" and swcls.get(k[1]) == "herramienta" else {})}
        inc = {"id": s, "year": int(r["year"]), "role": role, "title": TITULOS.get(s, s),
               "src": r["source"], "clues": shown, "nT": len(r["techniques"]), "allT": r["techniques"]}
        if role == "detective":
            p = m.predict_proba(X([r]))[0]
            inc["txt"] = DETECTIVE_TXT[s]
            inc["feat"] = sorted(f for f in feats(r) if f in ix)
            inc["pAll"] = [round(float(x), 3) for x in p]
        # respuesta ligeramente ofuscada (para que «Inspeccionar» no la regale a simple vista)
        inc["k"] = base64.b64encode((s[::-1] + NAME2ID[r["actor"]]).encode()).decode()
        incidents.append(inc)
        if role in ("futuro",):
            p = m.predict_proba(X([r]))[0]
            inc["ml"] = ids[int(p.argmax())]
            inc["mlP"] = round(float(p.max()), 2)
    # detective: pistas con su clave de rasgo para el modelo
    det_feats = sorted({f for i in incidents if i["role"] == "detective" for f in i["feat"]})
    W = {f: [round(float(m.coef_[g, ix[f]]), 3) for g in range(len(ids))] for f in det_feats}
    b0 = [round(float(x), 3) for x in m.intercept_]
    for i in incidents:
        if i["role"] != "detective":
            continue
        r = by8[i["id"]]
        dc = []
        for f in i["feat"]:
            t, v = f.split(":", 1)
            typ = {"T": "tec", "S": "sw", "D": "dom", "C": "cve"}[t]
            dc.append({"t": typ, "f": f, "l": label((typ, v)), **({"pub": 1} if typ == "sw" and swcls.get(v) == "herramienta" else {}),
                       "imp": round(float(np.abs(np.array(W[f])).max()), 3)})
        # se ofrecen las pistas que mueven algo, ordenadas por tipo y por peso
        dc.sort(key=lambda c: ("sw dom cve tec".split().index(c["t"]), -c["imp"]))
        i["det"] = [c for c in dc if c["imp"] >= 0.05][:14]
        del i["feat"]
        print("detective", i["id"], r["actor"], "->", ids[int(np.argmax(i["pAll"]))], max(i["pAll"]), len(i["det"]), "pistas")
    for i in incidents:
        if i["role"] == "futuro":
            print("futuro", i["id"], by8[i["id"]]["actor"], "-> máquina", i["ml"], i["mlP"])

    if missing:
        print("FALTAN TRADUCCIONES:", " ".join(sorted(missing)), file=sys.stderr)
    # técnicas compartidas por muchas fichas del tablero: para el interruptor «mostrar técnicas»
    rq2 = NUM
    numbers = {
        "random_full": rq2["rq2|tech+cve+domain+sw"]["random"][0], "temporal_full": rq2["rq2|tech+cve+domain+sw"]["temporal"],
        "majority_temporal": rq2["majority"]["temporal"],
        "rolling": {"mayoritaria": 0.25, "tecnicas": 0.33, "tecnicas_cve_dominios": 0.38, "software": 0.50, "todo": 0.55},
        "n_reports": 402, "n_actors": 19, "name_rule": 0.96, "llm_masked": 0.98,
        "aptmmf_random": NUM["aptmmf"]["aleatorio 8:1:1"]["top1"][0], "aptmmf_temporal": NUM["aptmmf"]["año <= 2023 / >= 2024"]["top1"][0],
        "mini": {"C": Cbest, "n_train": len(tr), "n_test": len(te), "acc_future": round(acc_future, 2),
                 "majority": round(maj_future, 2)},
    }
    data = {"groups": [{"id": g[0], "name": g[1], "code": g[2], "country": g[3], "aka": g[4], "goal": g[5]} for g in GROUPS],
            "incidents": incidents, "nodes": nodes,
            "tech": {t: TECH_ES.get(t) or TECH_EN[t] for i in incidents for t in i["allT"]}, "model": {"b": b0, "w": W}, "numbers": numbers}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("// Generado por tools/build_atribucion.py. No editar a mano.\nwindow.DATOS = "
                   + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print("escrito", OUT, f"{OUT.stat().st_size // 1024} KB,", len(incidents), "fichas,", len(nodes), "pistas compartidas")


if __name__ == "__main__":
    main()
