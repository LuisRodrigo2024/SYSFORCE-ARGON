"""La prueba de paridad detecta coincidencia y diferencia; el motor externo respeta su contrato."""
import csv
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from conftest import fake_gfs  # noqa: E402


def _fake_test_and_submission(tmp_path, engine, perturb=0.0):
    X, t = fake_gfs(12)
    np.savez(tmp_path / "test.npz", X=X, times=t)
    from verificar_paridad import starter_windows
    W = starter_windows(X, t)
    hours = t[::3]
    idx = [list(t).index(h) for h in hours]
    Y = engine.predict(W[idx], hours)
    with open(tmp_path / "submission.csv", "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["id", "RH", "T", "U", "V"])
        for k, h in enumerate(hours):
            for i in range(0, 70, 7):
                for j in range(0, 35, 5):
                    w.writerow([f"{h}_{i:02d}_{j:02d}", *np.round(Y[k, i, j] + perturb, 3)])


def test_paridad_ok_y_falla(tmp_path):
    from argon_api.engines import MockEngine
    from verificar_paridad import verificar
    eng = MockEngine()
    _fake_test_and_submission(tmp_path, eng)
    assert verificar(tmp_path / "test.npz", tmp_path / "submission.csv", engine=eng)["ok"]
    _fake_test_and_submission(tmp_path, eng, perturb=0.5)
    assert not verificar(tmp_path / "test.npz", tmp_path / "submission.csv", engine=eng)["ok"]


def test_motor_externo(tmp_path, monkeypatch):
    from argon_api import geometry
    from argon_api.engines import ExternalEngine
    (tmp_path / "argon_model.py").write_text(
        "import numpy as np\nVERSION='brian-v9'\n"
        "def cargar(static, carpeta):\n    return {'dem': static['dem']}\n"
        "def predecir(estado, Xw, times):\n    return np.full((len(Xw),70,35,4), 1.0, np.float32)\n")
    (tmp_path / "modelo.pt").write_bytes(b"pesos")
    fake_geo = geometry._synthetic().__class__(**{**geometry._synthetic().__dict__, "is_official": True})
    eng = ExternalEngine(tmp_path / "argon_model.py", geo=fake_geo)
    X, t = fake_gfs(4)
    from argon_api.pipeline import windows_by_timestamp
    W, _, tk = windows_by_timestamp(X, t)
    assert eng.predict(W, tk).shape == (len(W), 70, 35, 4)
    assert eng.version == "brian-v9" and len(eng.weights_sha256) == 64
