"""Versión 2 de la corrección del ensamble del 05 (correr en /workspace de la 4090, después de sesgo_junio.py).

Por variable prueba: suavizado espacial de la predicción (promedio parcial con las celdas vecinas)
y sesgo de junio suavizado en el espacio antes de restarlo, con distintos pesos. Igual que la versión 1:
ajuste con una semana de junio, prueba en la otra, en las dos direcciones. Escribe
salida_ensamble_pesos/submission_sesgo_v2.zip y sesgo_v2.json solo si supera a la versión 1
(sesgo por celda con beta 0,25) en las dos direcciones.

    python sesgo_junio_v2.py
"""
import itertools
import json
import re
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.ndimage import uniform_filter

import busqueda_modelos as bm

VARS = ("RH", "T", "U", "V")
DEN = np.array([25.360, 2.0652, 2.6776, 2.0876])
X, Y, times, static = bm.load(".")
ev = bm.EvalCut("junio", Y, times, static)
receta = json.loads(Path("salida_ensamble_pesos/pesos_ensamble.json").read_text())
carpeta = Path("temporada/trabajos")
P = np.zeros_like(ev.truth, dtype=np.float64)
for m in receta["miembros"]:
    archivos = [a for a in sorted(carpeta.glob(f"junio_{m['modelo']}_{m['base']}_{m['config']}_ninguno_s*.npy"))
                if re.search(r"_s\d+\.npy$", a.name)]
    P += np.asarray(m["pesos"])[None, None, None, :] * np.mean([np.load(a) for a in archivos], axis=0)
P[..., 0] = np.clip(P[..., 0], 0, 100)
T = ev.truth.astype(np.float64)
dias = pd.to_datetime(ev.days)
A = np.asarray(dias <= pd.Timestamp("2024-06-22"))
B = ~A
horas = ev.hv


def suavizar(campo, k):
    """Promedio espacial k x k (k = 1: sin cambio) de un arreglo (..., 70, 35)."""
    if k == 1:
        return campo
    size = (1,) * (campo.ndim - 2) + (k, k)
    return uniform_filter(campo, size=size, mode="nearest")


def rmse(pred, verdad):
    return float(np.sqrt(np.mean((pred - verdad) ** 2)))


def corregir(Pv, ajuste, lam, k, tipo, kb, beta, v):
    """Pv: predicción de la variable v (n, 70, 35). Devuelve la predicción corregida y el sesgo por hora usado."""
    Ps = (1 - lam) * Pv + lam * suavizar(Pv, k) if lam > 0 else Pv
    s = np.zeros((24, 70, 35))
    if beta > 0:
        R = Ps[ajuste] - T[ajuste][..., v]
        for h in np.unique(horas[ajuste]):
            sel = horas[ajuste] == h
            if tipo == "hora":
                s[h] = R[sel].mean()
            else:
                s[h] = suavizar(R[sel].mean(axis=0), kb)
        s *= beta
    return Ps - s[horas], s


opciones = [(0.0, 1, "celda", 1, 0.0)]
opciones += [(lam, k, tipo, kb, beta) for lam, k in [(0.0, 1), (0.25, 3), (0.5, 3), (0.25, 5), (0.5, 5)]
             for tipo, kb in [("hora", 1), ("celda", 1), ("celda", 3), ("celda", 5), ("celda", 9)]
             for beta in (0.25, 0.5, 0.75, 1.0)]
opciones += [(lam, k, "celda", 1, 0.0) for lam, k in [(0.25, 3), (0.5, 3), (0.25, 5), (0.5, 5)]]
filas = []
for v in range(4):
    base = {d: rmse(P[f][..., v], T[f][..., v]) for d, f in (("A->B", B), ("B->A", A))}
    for lam, k, tipo, kb, beta in opciones:
        fila = {"variable": VARS[v], "suavizado": lam, "k": k, "sesgo": tipo if beta > 0 else "no", "k_sesgo": kb, "beta": beta}
        for d, ajuste, prueba in (("A->B", A, B), ("B->A", B, A)):
            Pc, _ = corregir(P[..., v], ajuste, lam, k, tipo, kb, beta, v)
            fila[d] = (base[d] - rmse(Pc[prueba], T[prueba][..., v])) / DEN[v] / 4   # aporte al score
        fila["minima"] = min(fila["A->B"], fila["B->A"])
        filas.append(fila)
tabla = pd.DataFrame(filas)
v1 = tabla[(tabla.suavizado == 0) & (tabla.sesgo == "celda") & (tabla.k_sesgo == 1) & (tabla.beta == 0.25)].set_index("variable")
mejor = tabla.sort_values("minima", ascending=False).groupby("variable", sort=False).head(1).set_index("variable").loc[list(VARS)]
pd.set_option("display.width", 200)
print("Mejor opción por variable (aporte al score en la semana de prueba):")
print(mejor.round(4).to_string())
gan_v2 = {d: float(mejor[d].sum()) for d in ("A->B", "B->A")}
gan_v1 = {d: float(v1[d].sum()) for d in ("A->B", "B->A")}
print(f"\nVersión 1 (sesgo por celda, beta 0,25): A->B {gan_v1['A->B']:+.4f} · B->A {gan_v1['B->A']:+.4f}")
print(f"Versión 2 (mejor por variable):         A->B {gan_v2['A->B']:+.4f} · B->A {gan_v2['B->A']:+.4f}")
if min(gan_v2[d] - gan_v1[d] for d in gan_v1) <= 0.0005:
    print("\nLa versión 2 no supera con claridad a la versión 1 en las dos direcciones: no se escribe submission.")
else:
    # versión final: ajuste con toda la quincena; se guarda el sesgo por hora para las 24 horas (interpolado)
    S = np.zeros((24, 70, 35, 4), np.float32)
    receta_corr = []
    for v, var in enumerate(VARS):
        o = mejor.loc[var]
        tipo = o.sesgo if o.sesgo != "no" else "celda"
        _, s = corregir(P[..., v], A | B, o.suavizado, int(o.k), tipo, int(o.k_sesgo), o.beta, v)
        S[..., v] = s
        receta_corr.append({"variable": var, "suavizado": float(o.suavizado), "k": int(o.k)})
    for h in range(24):                                       # horas sin dato: interpolación lineal entre las de cada 3 h
        if h % 3:
            h0, h1 = h - h % 3, (h - h % 3 + 3) % 24
            w = (h % 3) / 3
            S[h] = (1 - w) * S[h0] + w * S[h1]
    np.save("salida_ensamble_pesos/sesgo_v2.npy", S)
    Path("salida_ensamble_pesos/sesgo_v2.json").write_text(json.dumps({"suavizado": receta_corr}, indent=2))
    sub = pd.read_csv(zipfile.ZipFile("salida_ensamble_pesos/submission_ensamble_pesos.zip").open("submission.csv"))
    partes = sub["id"].str.split("_", expand=True)
    t_id = partes[0].to_numpy()
    r, c = partes[1].astype(int).to_numpy(), partes[2].astype(int).to_numpy()
    tiempos = np.unique(t_id)
    ti = pd.Series(np.arange(len(tiempos)), index=tiempos)[t_id].to_numpy()
    h = np.array([int(t[-2:]) for t in tiempos])
    for v, var in enumerate(VARS):
        G = np.zeros((len(tiempos), 70, 35))
        G[ti, r, c] = sub[var].to_numpy()
        o = receta_corr[v]
        if o["suavizado"] > 0:
            G = (1 - o["suavizado"]) * G + o["suavizado"] * suavizar(G, o["k"])
        G = G - S[h][..., v]
        if var == "RH":
            G = np.clip(G, 0, 100)
        sub[var] = G[ti, r, c].round(3)
    sub.to_csv("salida_ensamble_pesos/submission_sesgo_v2.csv", index=False)
    with zipfile.ZipFile("salida_ensamble_pesos/submission_sesgo_v2.zip", "w", zipfile.ZIP_DEFLATED) as z:
        z.write("salida_ensamble_pesos/submission_sesgo_v2.csv", "submission.csv")
    print("\nLa versión 2 supera a la 1 en las dos direcciones. Escritas salida_ensamble_pesos/submission_sesgo_v2.zip, "
          "sesgo_v2.npy y sesgo_v2.json")
