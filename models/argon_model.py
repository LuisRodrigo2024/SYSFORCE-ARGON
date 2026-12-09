"""Modelo de Kaggle de Sysforce-Argon para el backend (ExternalEngine).

Carga models/ con el Predictor de sysforce_modelo.py: el mismo código y los mismos pesos que
generaron el submission.csv del envío final (ensamble de redes con capa física, pesos en config.json).

Algunas redes del ensamble usan las horas t-2 a t+2 del GFS. El backend entrega ventanas
[t-2, t-1, t]; con ellas se reconstruye la serie horaria por fecha y hora, y el Predictor arma
cada ventana t-2..t+2 buscando las horas por su marca de tiempo. Si una hora no está (por
ejemplo t+1 al final del horizonte del pronóstico), se repite t, igual que al generar la
submission.
"""
from pathlib import Path
import sys

import numpy as np

VERSION = "argon-ensamble-fisico-v1-sesgo"


def cargar(static: dict, carpeta: Path):
    carpeta = Path(carpeta)
    if str(carpeta) not in sys.path:
        sys.path.insert(0, str(carpeta))
    import sysforce_modelo as sm
    return {"predictor": sm.Predictor(carpeta, static, device="cpu"), "sm": sm}


def predecir(estado, Xw: np.ndarray, times: np.ndarray) -> np.ndarray:
    """Xw: (N,3,17,13,4) = [t-2, t-1, t] en el formato de test.npz; times: (N,) 'YYYYMMDDHH' UTC de t.
    Devuelve (N,70,35,4): RH %, T K, U y V m/s, fila 0 = sur."""
    predictor, sm = estado["predictor"], estado["sm"]
    Xw = np.asarray(Xw, np.float32)
    marcas_t = np.asarray(times).astype(str)
    if not predictor.uses_future:
        return predictor(Xw, marcas_t)
    t = sm.to_times(marcas_t)
    hora = np.timedelta64(1, "h")
    # serie horaria: cada ventana aporta sus tres horas; la hora t de cada ventana manda sobre las demás
    frames = {}
    for i in range(len(Xw)):
        for j, lag in enumerate((2, 1)):
            # una hora que faltaba llega rellenada con la hora t (regla del starter): no se toma como dato
            if not np.array_equal(Xw[i, j], Xw[i, 2]):
                frames.setdefault(t[i] - lag * hora, Xw[i, j])
    for i in range(len(Xw)):
        frames[t[i]] = Xw[i, 2]
    orden = sorted(frames)
    serie = np.stack([frames[k] for k in orden])
    Y = predictor.predict(serie, np.array([k.strftime("%Y%m%d%H") for k in orden]))
    fila = {k: n for n, k in enumerate(orden)}
    return Y[[fila[k] for k in t]]
