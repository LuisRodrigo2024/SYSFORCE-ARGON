"""Más semillas para el ensamble del 05 y submission combinada (correr en /workspace de la 4090).

Entrena las semillas 4 a 7 de cada uno de los 7 miembros, uno por GPU y en paralelo, con todas las
horas etiquetadas. El ensamble final queda con 14 miembros (las semillas 0-3 del 05 y las 4-7 nuevas),
todos con el mismo peso, y se le resta la corrección de sesgo: sesgo_v3.npy si existe, si no sesgo_junio.npy.

    python mas_semillas.py

Escribe salida_ensamble_pesos/submission_final_56.zip, models_final_56/ (modelo completo para el producto)
y semillas_extra.zip (solo los 7 miembros nuevos, para agregarlos al repositorio).
"""
import json
import os
import shutil
import subprocess
import sys
import time
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd

ORIG = Path("models_ensamble_pesos")
EXTRA = Path("models_semillas_extra")
FINAL = Path("models_final_56")
SEMILLAS_EXTRA = [4, 5, 6, 7]


def miembros():
    cfg = json.loads((ORIG / "config.json").read_text())
    out = []
    for carpeta in cfg["miembros"]:
        c = json.loads((ORIG / carpeta / "config.json").read_text())
        meta = c.get("meta", c)
        out.append((carpeta, meta.get("modelo") or c.get("modelo"), meta.get("parametros") or c.get("parametros")))
    return out


if len(sys.argv) > 2 and sys.argv[1] == "entrenar":
    import torch
    import busqueda_modelos as bm
    import sysforce_modelo as sm
    k = int(sys.argv[2])
    _, modelo, p = miembros()[k]
    DATA = bm.load(".")
    bm.final_training([(modelo, p)], {}, SEMILLAS_EXTRA, DATA, ".", EXTRA / f"m{k}", str(EXTRA / f"m{k}_sub.csv"),
                      {"todas": sm.FEATURES}, "cuda" if torch.cuda.is_available() else "cpu", 4, f"extra_{k}")
    sys.exit(0)

import torch
import busqueda_modelos as bm
import sysforce_modelo as sm

EXTRA.mkdir(exist_ok=True)
gpus = max(1, torch.cuda.device_count())
lista = miembros()
inicio = time.time()
procesos = []
for k in range(len(lista)):
    if (EXTRA / f"m{k}" / "config.json").exists():
        continue
    env = dict(os.environ, CUDA_VISIBLE_DEVICES=str(k % gpus), OMP_NUM_THREADS="4", MKL_NUM_THREADS="4")
    log = open(EXTRA / f"m{k}.log", "w")
    procesos.append((k, subprocess.Popen([sys.executable, __file__, "entrenar", str(k)], stdout=log, stderr=subprocess.STDOUT, env=env), log))
for k, pr, log in procesos:
    pr.wait()
    log.close()
    print(f"miembro {k + 1}: código {pr.returncode} · {(time.time() - inicio) / 60:.1f} min", flush=True)
fallidos = [k for k in range(len(lista)) if not (EXTRA / f"m{k}" / "config.json").exists()]
if fallidos:
    for k in fallidos:
        print(Path(EXTRA / f"m{k}.log").read_text()[-2000:])
    sys.exit(f"Fallaron los miembros {fallidos}: no se escribe submission.")

# modelo combinado: 14 miembros con el mismo peso
if FINAL.exists():
    shutil.rmtree(FINAL)
FINAL.mkdir()
carpetas = []
for k, (carpeta, modelo, _) in enumerate(lista):
    shutil.copytree(ORIG / carpeta, FINAL / carpeta)
    carpetas.append(carpeta)
for k, (carpeta, modelo, _) in enumerate(lista):
    origen = next((EXTRA / f"m{k}").glob("miembro_1_*"))
    nueva = f"miembro_{len(lista) + k + 1}_{modelo}"
    shutil.copytree(origen, FINAL / nueva)
    carpetas.append(nueva)
cfg = json.loads((ORIG / "config.json").read_text())
cfg["elegido"] = "argon-ensamble-fisico-v2-56"
cfg["miembros"] = carpetas
cfg["pesos_miembros"] = [[1.0, 1.0, 1.0, 1.0]] * len(carpetas)
cfg["miembros_origen"] = cfg.get("miembros_origen", []) * 2
archivo_sesgo = Path("salida_ensamble_pesos/sesgo_v3.npy")
if not archivo_sesgo.exists():
    archivo_sesgo = Path("salida_ensamble_pesos/sesgo_junio.npy")
S = np.load(archivo_sesgo).astype(np.float32)
for h in range(24):                                       # horas intermedias, solo para el producto
    if h % 3 and not np.abs(S[h]).max():
        h0, h1 = h - h % 3, (h - h % 3 + 3) % 24
        S[h] = (1 - (h % 3) / 3) * S[h0] + ((h % 3) / 3) * S[h1]
np.save(FINAL / "sesgo.npy", S)
cfg["correccion_sesgo"] = {"archivo": "sesgo.npy", "origen": archivo_sesgo.name}
(FINAL / "config.json").write_text(json.dumps(cfg, indent=2, ensure_ascii=False))
shutil.copy("sysforce_modelo.py", FINAL / "sysforce_modelo.py")

# submission: predicción del ensamble de 14, recorte de RH, resta del sesgo y nuevo recorte
X, Y, times, static = bm.load(".")
with np.load(bm.find(".", "test.npz")) as te:
    Xte, tte = te["X"].astype(np.float32), te["times"].astype(str)
pred = sm.Predictor(FINAL, static, device="cuda" if torch.cuda.is_available() else "cpu")
Pte = pred.predict(Xte, tte)
Pte[..., 0] = np.clip(Pte[..., 0], 0, 100)
if pred.__dict__.get("bias") is None:                     # el módulo de la 4090 no aplica el sesgo: se resta aquí
    Pte = Pte - S[sm.utc_hours(tte)]
    Pte[..., 0] = np.clip(Pte[..., 0], 0, 100)
sample = pd.read_csv(bm.find(".", "sample_submission.csv"))
pos = {t: i for i, t in enumerate(tte)}
partes = sample["id"].str.split("_", expand=True)
ti, r, c = partes[0].map(pos).astype(int).to_numpy(), partes[1].astype(int).to_numpy(), partes[2].astype(int).to_numpy()
sub = pd.DataFrame({"id": sample["id"]})
for k, v in enumerate(sm.VARIABLES):
    sub[v] = Pte[ti, r, c, k].round(3)
assert len(sub) == len(sample) and np.isfinite(sub[list(sm.VARIABLES)].to_numpy()).all()
ruta = Path("salida_ensamble_pesos/submission_final_56.csv")
sub.to_csv(ruta, index=False)
with zipfile.ZipFile(ruta.with_suffix(".zip"), "w", zipfile.ZIP_DEFLATED) as z:
    z.write(ruta, "submission.csv")
ant = pd.read_csv(zipfile.ZipFile("salida_ensamble_pesos/submission_sesgo.zip").open("submission.csv"))
print("Diferencia media con submission_sesgo:", {v: round(float((sub[v] - ant[v]).abs().mean()), 4) for v in sm.VARIABLES})
with zipfile.ZipFile("semillas_extra.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for q in FINAL.rglob("*"):
        if q.is_file() and (q.parent.name in carpetas[len(lista):] or q.name in ("config.json", "sesgo.npy")) and q.parent.name != "":
            z.write(q)
print(f"Listo en {(time.time() - inicio) / 60:.1f} min · sesgo: {archivo_sesgo.name} · subir a Kaggle: {ruta.with_suffix('.zip')} · "
      f"para el repositorio: semillas_extra.zip")
