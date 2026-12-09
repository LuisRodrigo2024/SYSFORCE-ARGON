"""¿El sesgo del ensamble crece con la temporada? (correr en /workspace de la 4090)

Con las predicciones fuera de muestra de los cortes de abril, mayo y junio (modelos entrenados antes de
cada corte), se calcula el sesgo de cada corte. Prueba limpia: con abril y mayo se predice el sesgo de
junio (tendencia lineal) y se compara contra repetir el de mayo. Si la tendencia corrige junio mejor,
se extrapola abril -> mayo -> junio a julio y se escribe salida_ensamble_pesos/submission_tendencia.zip.

    python sesgo_tendencia.py
"""
import json
import re
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd

import busqueda_modelos as bm

VARS = ("RH", "T", "U", "V")
DEN = np.array([25.360, 2.0652, 2.6776, 2.0876])
X, Y, times, static = bm.load(".")
receta = json.loads(Path("salida_ensamble_pesos/pesos_ensamble.json").read_text())
carpeta = Path("temporada/trabajos")
CORTES = ("abril", "mayo", "junio")
EV, P, R, FECHA = {}, {}, {}, {}
for c in CORTES:
    ev = bm.EvalCut(c, Y, times, static)
    pred = np.zeros_like(ev.truth, dtype=np.float64)
    for m in receta["miembros"]:
        archivos = [a for a in sorted(carpeta.glob(f"{c}_{m['modelo']}_{m['base']}_{m['config']}_ninguno_s*.npy"))
                    if re.search(r"_s\d+\.npy$", a.name)]
        assert archivos, f"Faltan predicciones de {c} {m['base']} {m['config']}"
        pred += np.asarray(m["pesos"])[None, None, None, :] * np.mean([np.load(a) for a in archivos], axis=0)
    pred[..., 0] = np.clip(pred[..., 0], 0, 100)
    EV[c], P[c], R[c] = ev, pred, pred - ev.truth
    d = pd.to_datetime(ev.days)
    FECHA[c] = d.min() + (d.max() - d.min()) / 2


def sesgo(c, tipo):
    """Sesgo del corte c por hora UTC: (24, 70, 35, 4)."""
    s = np.zeros((24, 70, 35, 4))
    hv = EV[c].hv
    for h in np.unique(hv):
        if tipo == "variable":
            s[h] = R[c].mean(axis=(0, 1, 2))
        elif tipo == "hora":
            s[h] = R[c][hv == h].mean(axis=(0, 1, 2))
        else:
            s[h] = R[c][hv == h].mean(axis=0)
    return s


def score(pred, c):
    rmse = np.sqrt(np.mean((pred - EV[c].truth) ** 2, axis=(0, 1, 2)))
    return 1 - np.mean(rmse / DEN), (rmse / DEN) / 4


dias = lambda a, b: (FECHA[b] - FECHA[a]).days
print("Centro de cada corte:", {c: f"{FECHA[c]:%d %b}" for c in CORTES})
print("Sesgo medio por variable (predicción - WRF):")
for c in CORTES:
    print(f"  {c:6s}", {v: round(float(x), 3) for v, x in zip(VARS, R[c].mean(axis=(0, 1, 2)))})
base_jun, base_v = score(P["junio"], "junio")
filas = []
for tipo in ("variable", "hora", "celda"):
    s_abr, s_may = sesgo("abril", tipo), sesgo("mayo", tipo)
    candidatos = {"repetir mayo": s_may,
                  "promedio abril-mayo": (s_abr + s_may) / 2,
                  "tendencia abril-mayo": s_may + (s_may - s_abr) * dias("mayo", "junio") / dias("abril", "mayo")}
    for nombre, s in candidatos.items():
        for beta in (0.25, 0.5, 0.75, 1.0):
            corr = P["junio"] - beta * s[EV["junio"].hv]
            corr[..., 0] = np.clip(corr[..., 0], 0, 100)
            sc, sv = score(corr, "junio")
            filas.append({"tipo": tipo, "sesgo": nombre, "beta": beta, "ganancia_junio": sc - base_jun,
                          **{f"g_{v}": float(base_v[k] - sv[k]) for k, v in enumerate(VARS)}})
tabla = pd.DataFrame(filas).sort_values("ganancia_junio", ascending=False)
pd.set_option("display.width", 200)
print(f"\nScore de junio sin corrección: {base_jun:.4f}. Ganancia en junio usando solo abril y mayo:")
print(tabla.head(15).round(4).to_string(index=False))
mejor_tend = tabla[tabla.sesgo == "tendencia abril-mayo"].iloc[0]
mejor_rep = tabla[tabla.sesgo == "repetir mayo"].iloc[0]
print(f"\nMejor tendencia: {mejor_tend.tipo} beta {mejor_tend.beta} -> {mejor_tend.ganancia_junio:+.4f} · "
      f"mejor 'repetir mayo': {mejor_rep.tipo} beta {mejor_rep.beta} -> {mejor_rep.ganancia_junio:+.4f}")
if mejor_tend.ganancia_junio <= max(mejor_rep.ganancia_junio, 0) + 0.001:
    print("La tendencia no predice junio mejor que repetir el sesgo anterior: el sesgo no se acumula de forma lineal. "
          "No se escribe submission; la corrección actual (submission_sesgo) sigue siendo la indicada.")
else:
    tipo, beta = mejor_tend.tipo, float(mejor_tend.beta)
    s_may, s_jun = sesgo("mayo", tipo), sesgo("junio", tipo)
    centro_julio = pd.Timestamp("2024-07-18")
    s_jul = s_jun + (s_jun - s_may) * (centro_julio - FECHA["junio"]).days / dias("mayo", "junio")
    S = (beta * s_jul).astype(np.float32)
    for h in range(24):
        if h % 3:
            h0, h1 = h - h % 3, (h - h % 3 + 3) % 24
            w = (h % 3) / 3
            S[h] = (1 - w) * S[h0] + w * S[h1]
    np.save("salida_ensamble_pesos/sesgo_tendencia.npy", S)
    sub = pd.read_csv(zipfile.ZipFile("salida_ensamble_pesos/submission_ensamble_pesos.zip").open("submission.csv"))
    partes = sub["id"].str.split("_", expand=True)
    h = partes[0].str[-2:].astype(int).to_numpy()
    r, c = partes[1].astype(int).to_numpy(), partes[2].astype(int).to_numpy()
    for k, v in enumerate(VARS):
        sub[v] = (sub[v] - S[h, r, c, k]).round(3)
    sub["RH"] = sub["RH"].clip(0, 100)
    sub.to_csv("salida_ensamble_pesos/submission_tendencia.csv", index=False)
    with zipfile.ZipFile("salida_ensamble_pesos/submission_tendencia.zip", "w", zipfile.ZIP_DEFLATED) as z:
        z.write("salida_ensamble_pesos/submission_tendencia.csv", "submission.csv")
    print(f"La tendencia predice junio mejor que repetir el sesgo: se extrapola a julio ({tipo}, beta {beta}). "
          "Escritas salida_ensamble_pesos/submission_tendencia.zip y sesgo_tendencia.npy")
