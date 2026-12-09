"""Prueba de paridad: ¿el backend predice LO MISMO que el notebook que generó el envío a Kaggle?

Toma data/test.npz (la misma entrada del envío), arma las ventanas igual que el starter,
corre el motor configurado (ARGON_ENGINE=torch) y compara con el submission.csv del equipo.
Si coincide, el producto usa exactamente el modelo de Kaggle (regla 7d de las bases).

    cd app/backend
    ARGON_ENGINE=torch python scripts/verificar_paridad.py --submission ../../submission.csv
"""
from __future__ import annotations

import argparse
import csv
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from argon_api.config import REPO_DIR  # noqa: E402

VARS = ["RH", "T", "U", "V"]


def starter_windows(X: np.ndarray, times: np.ndarray) -> np.ndarray:
    """Igual que windows() del starter: busca t-2 y t-1 por hora; si falta, repite la hora t."""
    from datetime import datetime, timedelta
    ts = [datetime.strptime(str(t), "%Y%m%d%H") for t in times]
    pos = {t: i for i, t in enumerate(ts)}
    out = np.empty((len(X), 3) + X.shape[1:], np.float32)
    for i, t in enumerate(ts):
        for j, lag in enumerate((2, 1, 0)):
            idx = pos.get(t - timedelta(hours=lag))
            out[i, j] = X[idx] if idx is not None else X[i]
    return out


def verificar(test_npz: Path, submission: Path, engine=None, tolerance: float = 0.01) -> dict:
    from argon_api.engines import get_engine
    engine = engine or get_engine()
    te = np.load(test_npz)
    X, times = te["X"], te["times"].astype(str)
    with open(submission, newline="") as fh:
        rows = list(csv.DictReader(fh))
    hours = sorted({r["id"].split("_")[0] for r in rows})
    pos = {t: i for i, t in enumerate(times)}
    missing = [h for h in hours if h not in pos]
    if missing:
        raise SystemExit(f"Horas del submission que no están en test.npz: {missing[:5]}…")
    W = starter_windows(X, times)
    idx = [pos[h] for h in hours]
    # Se predicen todas las horas de test.npz, como en el notebook: los modelos que usan t+1 y t+2
    # reconstruyen la serie horaria a partir de las ventanas (en producción el backend también entrega todas)
    Y = engine.predict(W, times)[idx]
    hpos = {h: k for k, h in enumerate(hours)}
    diffs = {v: [] for v in VARS}
    for r in rows:
        h, i, j = r["id"].split("_")
        pred = Y[hpos[h], int(i), int(j)]
        for c, v in enumerate(VARS):
            diffs[v].append(abs(float(r[v]) - float(pred[c])))
    report = {v: {"max": float(np.max(d)), "media": float(np.mean(d))} for v, d in diffs.items()}
    report["ok"] = all(report[v]["max"] <= tolerance for v in VARS)
    report["filas"], report["horas"], report["motor"] = len(rows), len(hours), engine.version
    return report


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--test", default=str(REPO_DIR / "data" / "test.npz"))
    ap.add_argument("--submission", required=True)
    ap.add_argument("--tolerancia", type=float, default=0.01, help="diferencia máxima aceptada (el CSV redondea a 3 decimales)")
    a = ap.parse_args()
    rep = verificar(Path(a.test), Path(a.submission), tolerance=a.tolerancia)
    for v in VARS:
        print(f"{v}: diferencia máx {rep[v]['max']:.5f} · media {rep[v]['media']:.5f}")
    print(f"{rep['filas']} filas · {rep['horas']} horas · motor {rep['motor']}")
    print("PARIDAD OK: el backend reproduce el envío de Kaggle." if rep["ok"]
          else "NO COINCIDE: el backend no reproduce el envío. Revisar arquitectura, normalización o pesos.")
    sys.exit(0 if rep["ok"] else 1)
