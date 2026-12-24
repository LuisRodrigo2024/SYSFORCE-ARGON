"""Versiones más anchas de los 7 miembros del ensamble (correr en /workspace de la 4090, después de mas_semillas.py).

Fase 1 (~7 min): cada miembro con más ancho (CNN 128 -> 192, U-Net 64 -> 96) se entrena hasta el 14 de junio
y predice del 16 al 30, uno por GPU. Se compara en junio: ensamble actual, ancho y la mezcla de los dos.
Fase 2 (~8 min, solo si lo ancho o la mezcla gana por 0,001 o más): entrenamiento final de los anchos,
corrección de sesgo calculada con ese ensamble (celda y hora, 0,25) y submission_capacidad.zip.

    python capacidad.py
"""
import json
import os
import re
import shutil
import subprocess
import sys
import time
import zipfile
from pathlib import Path

import numpy as np
import pandas as pd

ORIG = Path("models_ensamble_pesos")
F56 = Path("models_final_56")
OUT = Path("capacidad")
ANCHO = {"cnn_fisica": 192, "unet_fisica": 96, "cnn": 192, "unet": 96}
SEMILLAS = [0, 1, 2, 3]
BETA = 0.25


def miembros():
    cfg = json.loads((ORIG / "config.json").read_text())
    out = []
    for carpeta, origen in zip(cfg["miembros"], cfg.get("miembros_origen", [{}] * len(cfg["miembros"]))):
        c = json.loads((ORIG / carpeta / "config.json").read_text())
        meta = c.get("meta", c)
        out.append((carpeta, meta.get("modelo") or c.get("modelo"), meta.get("parametros") or c.get("parametros"), origen))
    return out


if len(sys.argv) > 2 and sys.argv[1] in ("evaluar", "final"):
    import torch
    import busqueda_modelos as bm
    import sysforce_modelo as sm
    k = int(sys.argv[2])
    _, modelo, p, _ = miembros()[k]
    p = dict(p, ancho=ANCHO[modelo])
    X, Y, times, static = DATA = bm.load(".")
    dev = "cuda" if torch.cuda.is_available() else "cpu"
    if sys.argv[1] == "evaluar":
        ev = bm.EvalCut("junio", Y, times, static)
        datos = bm.CnnData(ev, X, Y, times, static, dev, recent_days=p.get("clim_reciente_dias"))
        ps = [bm.fit_predict(modelo, p, s, ev, datos, {"todas": sm.FEATURES}, dev, 4)[0] for s in SEMILLAS]
        np.save(OUT / f"junio_m{k}.npy", np.mean(ps, axis=0).astype(np.float32))
    else:
        bm.final_training([(modelo, p)], {}, SEMILLAS, DATA, ".", OUT / f"final_m{k}", str(OUT / f"final_m{k}_sub.csv"),
                          {"todas": sm.FEATURES}, dev, 4, f"ancho_{k}")
    sys.exit(0)

import torch
import busqueda_modelos as bm
import sysforce_modelo as sm

OUT.mkdir(exist_ok=True)
gpus = max(1, torch.cuda.device_count())
lista = miembros()
inicio = time.time()


def lanzar(modo, hecho):
    procesos = []
    for k in range(len(lista)):
        if hecho(k):
            continue
        env = dict(os.environ, CUDA_VISIBLE_DEVICES=str(k % gpus), OMP_NUM_THREADS="4", MKL_NUM_THREADS="4")
        log = open(OUT / f"{modo}_m{k}.log", "w")
        procesos.append((k, subprocess.Popen([sys.executable, __file__, modo, str(k)], stdout=log, stderr=subprocess.STDOUT, env=env), log))
    for k, pr, log in procesos:
        pr.wait()
        log.close()
        print(f"{modo} miembro {k + 1}: código {pr.returncode} · {(time.time() - inicio) / 60:.1f} min", flush=True)
    fallidos = [k for k in range(len(lista)) if not hecho(k)]
    if fallidos:
        for k in fallidos:
            print((OUT / f"{modo}_m{k}.log").read_text()[-2000:])
        sys.exit(f"Fallaron los miembros {fallidos} en '{modo}'.")


# fase 1: junio
lanzar("evaluar", lambda k: (OUT / f"junio_m{k}.npy").exists())
X, Y, times, static = bm.load(".")
ev = bm.EvalCut("junio", Y, times, static)
carpeta = Path("temporada/trabajos")
actual, ancho = [], []
for k, (_, modelo, _, origen) in enumerate(lista):
    archivos = [a for a in sorted(carpeta.glob(f"junio_{modelo}_{origen['base']}_{origen['config']}_ninguno_s*.npy"))
                if re.search(r"_s\d+\.npy$", a.name)]
    actual.append(np.mean([np.load(a) for a in archivos], axis=0))
    ancho.append(np.load(OUT / f"junio_m{k}.npy"))


def ens(preds):
    p = np.mean(preds, axis=0)
    p[..., 0] = np.clip(p[..., 0], 0, 100)
    return p


OPC = {"actual": ens(actual), "ancho": ens(ancho), "mezcla": ens(actual + ancho)}
puntajes = {k: bm.metrics(ev, v)["score"] for k, v in OPC.items()}
for k, (_, modelo, _, origen) in enumerate(lista):
    print(f"  miembro {k + 1} {modelo:12s} junio actual {bm.metrics(ev, actual[k])['score']:.4f} · ancho {bm.metrics(ev, ancho[k])['score']:.4f}")
print("Ensambles en junio:", {k: round(v, 4) for k, v in puntajes.items()})
elegido = max(puntajes, key=puntajes.get)
if elegido == "actual" or puntajes[elegido] - puntajes["actual"] < 0.001:
    sys.exit("Más ancho no mejora junio en 0,001 o más: no conviene. Subir submission_final_56.zip.")
print(f"Gana '{elegido}' en junio por {puntajes[elegido] - puntajes['actual']:+.4f}: entrenamiento final de los anchos")

# fase 2: modelos finales anchos
lanzar("final", lambda k: (OUT / f"final_m{k}" / "config.json").exists())
FINAL = Path("models_capacidad")
if FINAL.exists():
    shutil.rmtree(FINAL)
FINAL.mkdir()
carpetas, pesos = [], []
if elegido == "mezcla":                      # el actual con sus 8 semillas (si existe models_final_56) y los anchos, mitad y mitad
    base = F56 if F56.exists() else ORIG
    cb = json.loads((base / "config.json").read_text())["miembros"]
    for cpt in cb:
        shutil.copytree(base / cpt, FINAL / cpt)
        carpetas.append(cpt)
        pesos.append([1.0] * 4)
    w_ancho = len(cb) / len(lista)
else:
    w_ancho = 1.0
for k, (_, modelo, _, _) in enumerate(lista):
    origen = next((OUT / f"final_m{k}").glob("miembro_1_*"))
    nueva = f"miembro_{len(carpetas) + 1}_{modelo}_ancho"
    shutil.copytree(origen, FINAL / nueva)
    carpetas.append(nueva)
    pesos.append([w_ancho] * 4)
# sesgo: error medio por celda y hora del ensamble elegido en junio, por 0,25
R = OPC[elegido] - ev.truth
S = np.zeros((24, 70, 35, 4), np.float32)
for h in np.unique(ev.hv):
    S[h] = BETA * R[ev.hv == h].mean(axis=0)
for h in range(24):
    if h % 3:
        h0, h1 = h - h % 3, (h - h % 3 + 3) % 24
        S[h] = (1 - (h % 3) / 3) * S[h0] + ((h % 3) / 3) * S[h1]
np.save(FINAL / "sesgo.npy", S)
cfg = {"elegido": f"argon-ensamble-fisico-capacidad-{elegido}", "miembros": carpetas, "pesos_miembros": pesos,
       "correccion_sesgo": {"archivo": "sesgo.npy", "beta": BETA}}
(FINAL / "config.json").write_text(json.dumps(cfg, indent=2, ensure_ascii=False))
shutil.copy("sysforce_modelo.py", FINAL / "sysforce_modelo.py")
with np.load(bm.find(".", "test.npz")) as te:
    Xte, tte = te["X"].astype(np.float32), te["times"].astype(str)
pred = sm.Predictor(FINAL, static, device="cuda" if torch.cuda.is_available() else "cpu")
Pte = pred.predict(Xte, tte)
Pte[..., 0] = np.clip(Pte[..., 0], 0, 100)
if pred.__dict__.get("bias") is None:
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
ruta = Path("salida_ensamble_pesos/submission_capacidad.csv")
sub.to_csv(ruta, index=False)
with zipfile.ZipFile(ruta.with_suffix(".zip"), "w", zipfile.ZIP_DEFLATED) as z:
    z.write(ruta, "submission.csv")

print(f"Listo en {(time.time() - inicio) / 60:.1f} min · '{elegido}' junio {puntajes[elegido]:.4f} (actual {puntajes['actual']:.4f}) · "
      f"subir a Kaggle: {ruta.with_suffix('.zip')} · modelo: {FINAL}/")
