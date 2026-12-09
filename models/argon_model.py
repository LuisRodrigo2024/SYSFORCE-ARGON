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
import io
import os
import sys
import urllib.request

import numpy as np

VERSION = "argon-ensamble-fisico-v2-ancho"


# Si ARGON_MOTOR_URL está definida (por ejemplo https://usuario-argon-motor.hf.space), la predicción la hace
# el motor desplegado en Hugging Face Spaces con estos mismos archivos; el backend no necesita torch.
MOTOR = os.environ.get("ARGON_MOTOR_URL", "").rstrip("/")
BLOQUE = 48                              # horas por petición al motor


def _remoto(url, Xw, times):
    buf = io.BytesIO()
    np.savez_compressed(buf, Xw=np.asarray(Xw, np.float32), times=np.asarray(times).astype(str))
    req = urllib.request.Request(url + "/predecir", data=buf.getvalue(), method="POST",
                                 headers={"Content-Type": "application/octet-stream"})
    with urllib.request.urlopen(req, timeout=600) as r:
        return np.load(io.BytesIO(r.read()))["Y"]


def cargar(static: dict, carpeta: Path):
    if MOTOR:
        return {"remoto": MOTOR}
    carpeta = Path(carpeta)
    if str(carpeta) not in sys.path:
        sys.path.insert(0, str(carpeta))
    import sysforce_modelo as sm
    return {"predictor": sm.Predictor(carpeta, static, device="cpu"), "sm": sm}


def predecir(estado, Xw: np.ndarray, times: np.ndarray) -> np.ndarray:
    """Xw: (N,3,17,13,4) = [t-2, t-1, t] en el formato de test.npz; times: (N,) 'YYYYMMDDHH' UTC de t.
    Devuelve (N,70,35,4): RH %, T K, U y V m/s, fila 0 = sur."""
    if "remoto" in estado:
        # bloques de 48 horas con 2 ventanas extra al final: las U-Net ven t+1 y t+2 también en el borde del bloque
        partes = []
        for i in range(0, len(Xw), BLOQUE):
            fin = min(len(Xw), i + BLOQUE + 2)
            partes.append(_remoto(estado["remoto"], Xw[i:fin], np.asarray(times)[i:fin])[:min(BLOQUE, len(Xw) - i)])
        return np.concatenate(partes).astype(np.float32)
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
