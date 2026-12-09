"""Versión 3 de la corrección de sesgo (correr en /workspace de la 4090, después de sesgo_junio.py).

Separa el sesgo en dos niveles: el promedio de toda la zona por hora (estimado con todas las celdas,
estable) y lo propio de cada celda (ruidoso). Cada nivel tiene su peso, por variable. Igual que antes:
ajuste con una semana de junio, prueba en la otra, en las dos direcciones. Escribe
salida_ensamble_pesos/sesgo_v3.npy solo si supera a la versión 1 (celda, 0,25) en las dos.

    python sesgo_junio_v3.py
"""
import json
import re
from pathlib import Path

import numpy as np
import pandas as pd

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
R = P - T
dias = pd.to_datetime(ev.days)
A = np.asarray(dias <= pd.Timestamp("2024-06-22"))
B = ~A
horas = ev.hv
print("Sesgo medio por variable, semana 16-22:", {v: round(float(x), 3) for v, x in zip(VARS, R[A].mean(axis=(0, 1, 2)))})
print("Sesgo medio por variable, semana 23-30:", {v: round(float(x), 3) for v, x in zip(VARS, R[B].mean(axis=(0, 1, 2)))})


def niveles(filas, v):
    """Sesgo por hora: promedio de la zona (24,) y desvío de cada celda respecto de ese promedio (24, 70, 35)."""
    zona, celda = np.zeros(24), np.zeros((24, 70, 35))
    for h in np.unique(horas[filas]):
        r = R[filas & (horas == h)][..., v].mean(axis=0)
        zona[h], celda[h] = r.mean(), r - r.mean()
    return zona, celda


def rmse(pred, verdad):
    return float(np.sqrt(np.mean((pred - verdad) ** 2)))


filas_t = []
for v in range(4):
    for d, ajuste, prueba in (("A->B", A, B), ("B->A", B, A)):
        zona, celda = niveles(ajuste, v)
        base = rmse(P[prueba][..., v], T[prueba][..., v])
        for bz in (0.0, 0.25, 0.5, 0.75, 1.0):
            for bc in (0.0, 0.1, 0.25, 0.4):
                corr = P[prueba][..., v] - bz * zona[horas[prueba]][:, None, None] - bc * celda[horas[prueba]]
                if v == 0:
                    corr = np.clip(corr, 0, 100)
                filas_t.append({"variable": VARS[v], "dir": d, "beta_zona": bz, "beta_celda": bc,
                                "aporte": (base - rmse(corr, T[prueba][..., v])) / DEN[v] / 4})
tabla = pd.DataFrame(filas_t).pivot_table(index=["variable", "beta_zona", "beta_celda"], columns="dir", values="aporte").reset_index()
tabla["minima"] = tabla[["A->B", "B->A"]].min(axis=1)
v1 = tabla[(tabla.beta_zona == 0.25) & (tabla.beta_celda == 0.25)].set_index("variable").loc[list(VARS)]
mejor = tabla.sort_values("minima", ascending=False).groupby("variable", sort=False).head(1).set_index("variable").loc[list(VARS)]
pd.set_option("display.width", 200)
print("\nMejor peso por variable (aporte al score en la semana de prueba):")
print(mejor.round(4).to_string())
g1 = {d: float(v1[d].sum()) for d in ("A->B", "B->A")}
g3 = {d: float(mejor[d].sum()) for d in ("A->B", "B->A")}
print(f"\nVersión 1 (zona 0,25 y celda 0,25): A->B {g1['A->B']:+.4f} · B->A {g1['B->A']:+.4f}")
print(f"Versión 3 (mejor por variable):     A->B {g3['A->B']:+.4f} · B->A {g3['B->A']:+.4f}")
if min(g3[d] - g1[d] for d in g1) <= 0.0005:
    print("\nLa versión 3 no supera con claridad a la versión 1 en las dos direcciones: se mantiene sesgo_junio.npy.")
else:
    S = np.zeros((24, 70, 35, 4), np.float32)
    for v, var in enumerate(VARS):
        zona, celda = niveles(A | B, v)
        S[..., v] = mejor.loc[var, "beta_zona"] * zona[:, None, None] + mejor.loc[var, "beta_celda"] * celda
    for h in range(24):
        if h % 3:
            h0, h1 = h - h % 3, (h - h % 3 + 3) % 24
            S[h] = (1 - (h % 3) / 3) * S[h0] + ((h % 3) / 3) * S[h1]
    np.save("salida_ensamble_pesos/sesgo_v3.npy", S)
    print("\nLa versión 3 supera a la 1 en las dos direcciones. Escrita salida_ensamble_pesos/sesgo_v3.npy "
          "(la usa mas_semillas.py para la submission combinada).")
