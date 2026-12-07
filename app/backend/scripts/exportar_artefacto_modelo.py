"""Para Brian · Exporta lo que el backend necesita para correr el MISMO modelo de Kaggle.

Pega esta celda AL FINAL de train/submission_notebook.ipynb (después de entrenar),
o importa la función y llámala con las variables del notebook:

    from app.backend.scripts.exportar_artefacto_modelo import exportar
    exportar(model, mu_x, sd_x, clim_all, anom_sd, carpeta="../models",
             version="argon-cnn-v1", metricas=[{"name": "score_val_local", "value": best,
                                                 "dataset": "train 16–30 jun 2024", "source": "submission_notebook"}])

Genera en models/:
  modelo.pt           state_dict (solo pesos, sin optimizador)
  modelo_stats.npz    mu_x, sd_x, clim (24,70,35,4) y anom_sd, calculados SOLO con train
  metricas.json       métricas reales (opcional; la app no inventa ninguna)
  VERSION             nombre de versión inmutable que se guarda en corridas_pronostico

Si cambias la arquitectura respecto del starter, avisa a Evelyn para actualizar
`starter_net_class` en app/backend/argon_api/engines.py.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

import numpy as np


def exportar(model, mu_x, sd_x, clim_all, anom_sd, carpeta="../models", version="argon-cnn-v1", metricas=None):
    import torch
    out = Path(carpeta)
    out.mkdir(parents=True, exist_ok=True)
    torch.save(model.state_dict(), out / "modelo.pt")
    np.savez_compressed(out / "modelo_stats.npz", mu_x=np.asarray(mu_x, np.float32),
                        sd_x=np.asarray(sd_x, np.float32), clim=np.asarray(clim_all, np.float32),
                        anom_sd=np.asarray(anom_sd, np.float32))
    (out / "VERSION").write_text(version + "\n", encoding="utf-8")
    if metricas:
        (out / "metricas.json").write_text(json.dumps(metricas, ensure_ascii=False, indent=2), encoding="utf-8")
    sha = hashlib.sha256((out / "modelo.pt").read_bytes()).hexdigest()
    print(f"Listo: {out}/modelo.pt (sha256 {sha[:16]}…), modelo_stats.npz, VERSION={version}")
    return sha
