"""Prueba de corrección de sesgo para el ensamble del 05 (correr en /workspace de la 4090, después del 04 y el 05).

Los modelos del corte de junio se entrenaron hasta mediados de junio y predijeron la segunda quincena.
Si su error medio por celda y hora es persistente, restarlo debería mejorar julio. Prueba sin trampa:
el sesgo se calcula con una semana y se evalúa en la otra (16-22 -> 23-30 y al revés).
Solo si gana en las dos direcciones escribe salida_ensamble_pesos/submission_sesgo.zip.

    python sesgo_junio.py
"""
import json
import re
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd

import busqueda_modelos as bm

DEN = np.array([25.360, 2.0652, 2.6776, 2.0876])
X, Y, times, static = bm.load(".")
ev = bm.EvalCut("junio", Y, times, static)
receta = json.loads(Path("salida_ensamble_pesos/pesos_ensamble.json").read_text())
carpeta = Path("temporada/trabajos")

# predicción de junio del ensamble: promedio de semillas de cada miembro, con los pesos de la receta
P = np.zeros_like(ev.truth, dtype=np.float64)
for m in receta["miembros"]:
    archivos = sorted(carpeta.glob(f"junio_{m['modelo']}_{m['base']}_{m['config']}_ninguno_s*.npy"))
    archivos = [a for a in archivos if re.search(r"_s\d+\.npy$", a.name)]
    assert archivos, f"Faltan predicciones de {m['base']} {m['config']}"
    pred = np.mean([np.load(a) for a in archivos], axis=0)
    P += np.asarray(m["pesos"])[None, None, None, :] * pred
P[..., 0] = np.clip(P[..., 0], 0, 100)
T = ev.truth.astype(np.float64)
R = P - T                                                     # error del ensamble (predicción - WRF)
dias = pd.to_datetime(ev.days)
A = dias <= pd.Timestamp("2024-06-22")
B = ~A
horas = ev.hv


def score(pred, filas):
    rmse = np.sqrt(np.mean((pred[filas] - T[filas]) ** 2, axis=(0, 1, 2)))
    return float(1 - np.mean(rmse / DEN))


def sesgo(filas, tipo):
    """Error medio en las filas de ajuste: por variable, por variable y hora, o por variable, hora y celda."""
    s = np.zeros((24, 70, 35, 4))
    for h in np.unique(horas[filas]):
        sel = filas & (horas == h)
        if tipo == "variable":
            s[h] = R[filas].mean(axis=(0, 1, 2))
        elif tipo == "hora":
            s[h] = R[sel].mean(axis=(0, 1, 2))
        else:
            s[h] = R[sel].mean(axis=0)
    return s


filas_tabla = []
for tipo in ("variable", "hora", "celda"):
    for beta in (0.25, 0.5, 0.75, 1.0):
        fila = {"tipo": tipo, "beta": beta}
        for nombre, ajuste, prueba in (("A->B", A, B), ("B->A", B, A)):
            s = sesgo(ajuste, tipo)
            corregido = P - beta * s[horas]
            corregido[..., 0] = np.clip(corregido[..., 0], 0, 100)
            fila[f"ganancia_{nombre}"] = score(corregido, prueba) - score(P, prueba)
        fila["ganancia_minima"] = min(fila["ganancia_A->B"], fila["ganancia_B->A"])
        filas_tabla.append(fila)
tabla = pd.DataFrame(filas_tabla).sort_values("ganancia_minima", ascending=False)
pd.set_option("display.width", 200)
print(f"Score de junio del ensamble sin corrección: {score(P, A | B):.4f} (semana 16-22: {score(P, A):.4f} · 23-30: {score(P, B):.4f})")
print("Sesgo medio por variable en junio (predicción - WRF):", {k: round(float(v), 3) for k, v in zip(("RH", "T", "U", "V"), R.mean(axis=(0, 1, 2)))})
print(tabla.round(4).to_string(index=False))
mejor = tabla.iloc[0]
if mejor.ganancia_minima <= 0.001:
    print("\nNo gana con claridad en las dos direcciones: no conviene corregir. No se escribe submission.")
else:
    s = sesgo(A | B, mejor.tipo) * mejor.beta
    np.save("salida_ensamble_pesos/sesgo_junio.npy", s.astype(np.float32))
    sub = pd.read_csv(zipfile.ZipFile("salida_ensamble_pesos/submission_ensamble_pesos.zip").open("submission.csv"))
    partes = sub["id"].str.split("_", expand=True)
    h = partes[0].str[-2:].astype(int).to_numpy()
    r, c = partes[1].astype(int).to_numpy(), partes[2].astype(int).to_numpy()
    for k, v in enumerate(("RH", "T", "U", "V")):
        sub[v] = (sub[v] - s[h, r, c, k]).round(3)
    sub["RH"] = sub["RH"].clip(0, 100)
    sub.to_csv("salida_ensamble_pesos/submission_sesgo.csv", index=False)
    with zipfile.ZipFile("salida_ensamble_pesos/submission_sesgo.zip", "w", zipfile.ZIP_DEFLATED) as z:
        z.write("salida_ensamble_pesos/submission_sesgo.csv", "submission.csv")
    print(f"\nGana en las dos semanas: corrección '{mejor.tipo}' con beta {mejor.beta} "
          f"(ganancia mínima {mejor.ganancia_minima:+.4f}). Escrita salida_ensamble_pesos/submission_sesgo.zip")
