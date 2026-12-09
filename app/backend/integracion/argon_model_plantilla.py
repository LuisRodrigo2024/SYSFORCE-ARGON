"""Plantilla para Brian → copiar como models/argon_model.py y completar con TU código.

El backend la usa automáticamente cuando ARGON_ENGINE=torch y este archivo existe en models/.
Debe reproducir EXACTAMENTE lo que hace tu notebook al generar submission.csv.
Comprobar con:  python app/backend/scripts/verificar_paridad.py --submission submission.csv
"""
from pathlib import Path

import numpy as np
import torch

VERSION = "argon-cnn-v1"          # cámbialo en cada modelo nuevo que envíes a Kaggle


def cargar(static: dict, carpeta: Path):
    """static: dem (70,35), gfs_lats, gfs_lons, wrf_lats, wrf_lons (de static.npz).
    carpeta: models/ — lee aquí tus pesos y estadísticas."""
    st = np.load(carpeta / "modelo_stats.npz")
    # model = TuRed(...)   ← la MISMA clase del notebook (GRID, DEM, variables derivadas…)
    # model.load_state_dict(torch.load(carpeta / "modelo.pt", map_location="cpu")); model.eval()
    model = None
    return {"model": model, "stats": st, "static": static}


def predecir(estado, Xw: np.ndarray, times: np.ndarray) -> np.ndarray:
    """Xw: (N,3,17,13,4) = [t-2,t-1,t], RH %, T K, U, V m/s, fila 0 = norte.
    times: (N,) 'YYYYMMDDHH' UTC de la hora t.
    Devuelve (N,70,35,4) en las mismas unidades, fila 0 = sur (igual que en Kaggle)."""
    raise NotImplementedError("Pega aquí el mismo preprocesamiento + predicción del notebook")
