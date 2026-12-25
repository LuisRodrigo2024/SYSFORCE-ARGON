"""Corre una actualización del pronóstico sin levantar la API.

    cd backend
    python scripts/correr_pronostico.py            # Open-Meteo real → modelo → BD
    python scripts/correr_pronostico.py --demo     # sin red: GFS sintético (solo para probar)
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from argon_api.core.config import settings          # noqa: E402
from argon_api.db.seed import init_db               # noqa: E402
from argon_api.demo_data import fake_gfs            # noqa: E402
from argon_api.services.pipeline_service import run_forecast  # noqa: E402


def _demo_fetch(hours: int):
    start = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0) - timedelta(
        hours=settings.past_hours
    )
    return fake_gfs(hours + settings.past_hours, start=start)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--demo", action="store_true", help="usar GFS sintético en lugar de Open-Meteo")
    args = ap.parse_args()
    init_db()
    print(json.dumps(run_forecast(fetch=_demo_fetch) if args.demo else run_forecast(), ensure_ascii=False, indent=2))
