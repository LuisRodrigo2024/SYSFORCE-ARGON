"""Motor ARGON en Hugging Face Spaces: el modelo de Kaggle de Sysforce-Argon como servicio.

Al arrancar descarga los pesos de models/ del repositorio del equipo (commit fijo) y lee static.npz
desde el secreto STATIC_NPZ_B64 (static.npz en base64; la data de la competencia no se publica).

    GET  /          estado del motor
    POST /predecir  cuerpo: .npz con Xw (N,3,17,13,4) float32 y times (N,) 'YYYYMMDDHH' UTC
                    respuesta: .npz con Y (N,70,35,4) float32 (RH %, T K, U y V m/s; fila 0 = sur)
"""
import base64
import importlib.util
import io
import json
import os
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from fastapi import FastAPI, HTTPException, Request, Response

REPO = os.environ.get("MODELO_URL", "https://raw.githubusercontent.com/LuisRodrigo2024/sysforce-argon/"
                                    "ea342c42694823ca90dd5658f65338c4a023f5fe/models")
CARPETA = Path("/tmp/models")
ESTADO = {"listo": False, "error": None}
app = FastAPI(title="ARGON · motor de downscaling")


def bajar(rel):
    destino = CARPETA / rel
    destino.parent.mkdir(parents=True, exist_ok=True)
    if not destino.exists():
        with urllib.request.urlopen(f"{REPO}/{rel}", timeout=300) as r:
            destino.write_bytes(r.read())
    return rel


def preparar():
    inicio = time.time()
    CARPETA.mkdir(parents=True, exist_ok=True)
    for rel in ("config.json", "sesgo.npy", "sysforce_modelo.py", "argon_model.py", "VERSION"):
        bajar(rel)
    cfg = json.loads((CARPETA / "config.json").read_text())
    archivos = []
    for m in cfg["miembros"]:
        bajar(f"{m}/config.json")
        mc = json.loads((CARPETA / m / "config.json").read_text())
        semillas = (mc.get("meta") or mc).get("semillas") or [0, 1, 2, 3]
        archivos += [f"{m}/preprocesamiento.pt"] + [f"{m}/modelo_semilla{s}.pt" for s in semillas]
    with ThreadPoolExecutor(8) as ex:
        list(ex.map(bajar, archivos))
    datos = base64.b64decode(os.environ["STATIC_NPZ_B64"])
    with np.load(io.BytesIO(datos)) as z:
        static = {k: z[k] for k in ("dem", "gfs_lats", "gfs_lons", "wrf_lats", "wrf_lons")}
    spec = importlib.util.spec_from_file_location("argon_model", CARPETA / "argon_model.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    ESTADO.update(mod=mod, estado=mod.cargar(static, CARPETA), version=mod.VERSION, miembros=len(cfg["miembros"]),
                  listo=True, segundos_carga=round(time.time() - inicio, 1))


@app.on_event("startup")
def al_iniciar():
    try:
        preparar()
    except Exception as exc:      # el estado lo muestra GET /
        ESTADO["error"] = f"{type(exc).__name__}: {exc}"


@app.get("/")
def estado():
    return {k: v for k, v in ESTADO.items() if k not in ("mod", "estado")}


@app.post("/predecir")
async def predecir(request: Request):
    if not ESTADO["listo"]:
        raise HTTPException(503, f"Motor no listo: {ESTADO['error'] or 'cargando'}")
    with np.load(io.BytesIO(await request.body())) as z:
        Xw, times = z["Xw"].astype(np.float32), z["times"].astype(str)
    if Xw.ndim != 5 or Xw.shape[1:] != (3, 17, 13, 4) or len(Xw) != len(times):
        raise HTTPException(422, f"Se esperaba Xw (N,3,17,13,4) y times (N,); llegó {Xw.shape} y {times.shape}")
    Y = ESTADO["mod"].predecir(ESTADO["estado"], Xw, times).astype(np.float32)
    buf = io.BytesIO()
    np.savez_compressed(buf, Y=Y)
    return Response(buf.getvalue(), media_type="application/octet-stream")


# Portada mínima de Gradio (el SDK gratuito de Spaces); la API sigue en / y /predecir
import gradio as gr

with gr.Blocks(title="ARGON · motor") as demo:
    gr.Markdown("# ARGON · motor de downscaling (Sysforce-Argon)\n"
                "Servicio del modelo de Kaggle. Estado en `GET /`; predicción en `POST /predecir` "
                "(cuerpo .npz con Xw y times; respuesta .npz con Y).")
    gr.JSON(value=estado, label="Estado del motor")

app = gr.mount_gradio_app(app, demo, path="/ui")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=7860)
